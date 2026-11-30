/**
 * @file server/controllers/crmController.js
 * @description Admin CRM, complaint, review, and email-log controllers.
 */

const mongoose = require('mongoose');
const User = require('../models/User');
const Order = require('../models/Order');
const Complaint = require('../models/Complaint');
const EmailLog = require('../models/EmailLog');
const Product = require('../models/Product');
const {
  sendManualEmail,
  sendPromotionalEmail,
  sendComplaintAcknowledgementEmail,
  sendComplaintStatusEmail,
} = require('../services/emailService');
const { runBirthdayAutomation } = require('../services/crmAutomationService');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toBoolean = (value) => value === true || value === 'true';
const daysBetween = (a, b) => (new Date(a).getTime() - new Date(b).getTime()) / 86400000;

function customerPipeline() {
  return [
    { $lookup: { from: 'orders', localField: '_id', foreignField: 'userId', as: 'orders' } },
    {
      $addFields: {
        orderCount: { $size: '$orders' },
        totalSpent: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: '$orders',
                  as: 'order',
                  cond: { $ne: ['$$order.status', 'Cancelled'] },
                },
              },
              as: 'order',
              in: '$$order.totalAmount',
            },
          },
        },
        lastOrderAt: { $max: '$orders.createdAt' },
        firstOrderAt: { $min: '$orders.createdAt' },
      },
    },
    {
      $addFields: {
        daysSinceLastOrder: {
          $cond: [
            { $eq: ['$lastOrderAt', null] },
            9999,
            { $divide: [{ $subtract: [new Date(), '$lastOrderAt'] }, 86400000] },
          ],
        },
        accountAgeDays: {
          $divide: [{ $subtract: [new Date(), '$createdAt'] }, 86400000],
        },
      },
    },
    {
      $addFields: {
        segment: {
          $switch: {
            branches: [
              {
                case: {
                  $and: [{ $eq: ['$orderCount', 0] }, { $lte: ['$accountAgeDays', 30] }],
                },
                then: 'New',
              },
              {
                case: {
                  $and: [
                    { $gt: ['$orderCount', 0] },
                    {
                      $or: [
                        { $gte: ['$totalSpent', 5000] },
                        { $gte: ['$orderCount', 5] },
                      ],
                    },
                  ],
                },
                then: 'VIP',
              },
              {
                case: {
                  $and: [
                    { $gt: ['$orderCount', 0] },
                    { $lte: ['$daysSinceLastOrder', 30] },
                  ],
                },
                then: 'Active',
              },
              {
                case: {
                  $and: [
                    { $gt: ['$orderCount', 0] },
                    { $lte: ['$daysSinceLastOrder', 90] },
                  ],
                },
                then: 'At Risk',
              },
            ],
            default: 'Inactive',
          },
        },
      },
    },
    { $project: { orders: 0, password: 0 } },
  ];
}

function calculateSegment(customer, orders, now = new Date()) {
  const orderCount = orders.length;
  const totalSpent = orders
    .filter((order) => order.status !== 'Cancelled')
    .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);
  const lastOrderAt = orders.reduce((latest, order) => {
    if (!latest) return order.createdAt;
    return new Date(order.createdAt) > new Date(latest) ? order.createdAt : latest;
  }, null);

  if (orderCount === 0) {
    return daysBetween(now, customer.createdAt) <= 30 ? 'New' : 'Inactive';
  }
  if (totalSpent >= 5000 || orderCount >= 5) return 'VIP';
  const days = daysBetween(now, lastOrderAt);
  if (days <= 30) return 'Active';
  if (days <= 90) return 'At Risk';
  return 'Inactive';
}

function buildCustomerMatch({ search = '', tag = '', marketingConsent }) {
  const match = { role: { $ne: 'admin' } };

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    match.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { whatsapp: regex },
    ];
  }

  if (tag.trim()) match.tags = tag.trim();
  if (marketingConsent !== undefined && marketingConsent !== '') {
    match.marketingConsent = toBoolean(marketingConsent);
  }

  return match;
}

async function getCrmStats(req, res) {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOf30Days = new Date(Date.now() - 30 * 86400000);
    const currentMonth = now.getMonth() + 1;

    const [totalCustomers, newThisMonth, marketingOptIn, segmentRows, birthdayThisMonth, openComplaints, emailsSent, emailsFailed, recentComplaints, reviewStats] =
      await Promise.all([
        User.countDocuments({ role: { $ne: 'admin' } }),
        User.countDocuments({ role: { $ne: 'admin' }, createdAt: { $gte: startOfMonth } }),
        User.countDocuments({ role: { $ne: 'admin' }, marketingConsent: true }),
        User.aggregate([
          { $match: { role: { $ne: 'admin' } } },
          ...customerPipeline(),
          { $group: { _id: '$segment', count: { $sum: 1 } } },
        ]),
        User.countDocuments({
          role: { $ne: 'admin' },
          dateOfBirth: { $ne: null },
          $expr: { $eq: [{ $month: '$dateOfBirth' }, currentMonth] },
        }),
        Complaint.countDocuments({ status: { $in: ['Open', 'In Progress'] } }),
        EmailLog.countDocuments({ status: 'Sent', createdAt: { $gte: startOf30Days } }),
        EmailLog.countDocuments({ status: 'Failed', createdAt: { $gte: startOf30Days } }),
        Complaint.find({ status: { $in: ['Open', 'In Progress'] } })
          .sort({ createdAt: -1 })
          .limit(5)
          .select('complaintId name email subject category priority status createdAt')
          .lean(),
        Product.aggregate([
          { $unwind: '$reviews' },
          {
            $group: {
              _id: null,
              totalReviews: { $sum: 1 },
              averageRating: { $avg: '$reviews.rating' },
            },
          },
        ]),
      ]);

    const segments = { New: 0, Active: 0, VIP: 0, 'At Risk': 0, Inactive: 0 };
    segmentRows.forEach((row) => {
      segments[row._id] = row.count;
    });

    res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        newThisMonth,
        marketingOptIn,
        segments,
        birthdayThisMonth,
        openComplaints,
        emailsSent,
        emailsFailed,
        recentComplaints,
        totalReviews: reviewStats[0]?.totalReviews || 0,
        averageRating: Number((reviewStats[0]?.averageRating || 0).toFixed(2)),
      },
    });
  } catch (error) {
    console.error('[getCrmStats] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch CRM stats.' });
  }
}

async function getCustomers(req, res) {
  try {
    const {
      search = '',
      segment = '',
      tag = '',
      marketingConsent = '',
      sort = 'newest',
      page = 1,
      limit = 20,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;
    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name: { name: 1 },
      spend: { totalSpent: -1 },
      orders: { orderCount: -1 },
      lastOrder: { lastOrderAt: -1 },
    };

    const pipeline = [
      { $match: buildCustomerMatch({ search, tag, marketingConsent }) },
      ...customerPipeline(),
      ...(segment ? [{ $match: { segment } }] : []),
      { $sort: sortMap[sort] || sortMap.newest },
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limitNum }],
          meta: [{ $count: 'total' }],
        },
      },
    ];

    const [result] = await User.aggregate(pipeline);
    const customers = result?.data || [];
    const totalCount = result?.meta?.[0]?.total || 0;

    res.status(200).json({
      success: true,
      customers,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error('[getCustomers] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch customers.' });
  }
}

async function getCustomerDetail(req, res) {
  try {
    const customer = await User.findById(req.params.id).select('-password').lean();

    if (!customer || customer.role === 'admin') {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const [orders, complaints, emailLogs] = await Promise.all([
      Order.find({ userId: customer._id }).sort({ createdAt: -1 }).lean(),
      Complaint.find({
        $or: [{ userId: customer._id }, { email: customer.email }],
      })
        .sort({ createdAt: -1 })
        .lean(),
      EmailLog.find({
        $or: [{ userId: customer._id }, { recipientEmail: customer.email }],
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
    ]);

    const activeOrders = orders.filter((order) => order.status !== 'Cancelled');
    const totalSpent = activeOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount || 0),
      0
    );
    const lastOrderAt = orders[0]?.createdAt || null;

    const activity = [
      {
        type: 'account',
        title: 'Account created',
        description: customer.email,
        date: customer.createdAt,
      },
      ...orders.map((order) => ({
        type: 'order',
        title: `Order ${order.orderId} placed`,
        description: `₹${Number(order.totalAmount || 0).toLocaleString('en-IN')} · ${order.status}`,
        date: order.createdAt,
      })),
      ...complaints.map((complaint) => ({
        type: 'complaint',
        title: `Complaint ${complaint.complaintId}`,
        description: `${complaint.subject} · ${complaint.status}`,
        date: complaint.createdAt,
      })),
      ...emailLogs.map((log) => ({
        type: 'email',
        title: `${log.status} email: ${log.subject}`,
        description: `${log.category} via ${log.provider}`,
        date: log.createdAt,
      })),
    ]
      .filter((item) => item.date)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 80);

    res.status(200).json({
      success: true,
      data: {
        customer: {
          ...customer,
          segment: calculateSegment(customer, orders),
        },
        stats: {
          orderCount: orders.length,
          activeOrderCount: activeOrders.length,
          totalSpent,
          averageOrderValue: activeOrders.length
            ? Math.round(totalSpent / activeOrders.length)
            : 0,
          lastOrderAt,
          complaintCount: complaints.length,
          openComplaintCount: complaints.filter((c) =>
            ['Open', 'In Progress'].includes(c.status)
          ).length,
          emailsSent: emailLogs.filter((log) => log.status === 'Sent').length,
          segment: calculateSegment(customer, orders),
        },
        orders,
        complaints,
        emailLogs,
        activity,
      },
    });
  } catch (error) {
    console.error('[getCustomerDetail] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch customer details.' });
  }
}

async function updateCustomer(req, res) {
  try {
    const updates = {};
    const allowed = ['name', 'phone', 'whatsapp', 'address', 'gender', 'marketingConsent'];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (req.body.dateOfBirth !== undefined) {
      updates.dateOfBirth = req.body.dateOfBirth ? new Date(req.body.dateOfBirth) : null;
    }

    if (req.body.tags !== undefined) {
      if (!Array.isArray(req.body.tags)) {
        return res.status(400).json({ success: false, message: 'Tags must be an array.' });
      }
      updates.tags = [...new Set(req.body.tags.map((tag) => String(tag).trim()).filter(Boolean))];
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    const customer = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!customer || customer.role === 'admin') {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Customer updated successfully.',
      data: customer,
    });
  } catch (error) {
    console.error('[updateCustomer] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update customer.' });
  }
}

async function addCustomerNote(req, res) {
  try {
    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ success: false, message: 'Note text is required.' });
    }

    const note = {
      text,
      createdBy: req.user._id,
      createdAt: new Date(),
    };

    const customer = await User.findByIdAndUpdate(
      req.params.id,
      { $push: { crmNotes: note } },
      { new: true, runValidators: true }
    ).select('-password');

    if (!customer || customer.role === 'admin') {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    res.status(201).json({
      success: true,
      message: 'Note added.',
      data: customer.crmNotes[customer.crmNotes.length - 1],
    });
  } catch (error) {
    console.error('[addCustomerNote] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to add note.' });
  }
}

async function deleteCustomerNote(req, res) {
  try {
    const customer = await User.findByIdAndUpdate(
      req.params.id,
      { $pull: { crmNotes: { _id: req.params.noteId } } },
      { new: true }
    ).select('-password');

    if (!customer || customer.role === 'admin') {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    res.status(200).json({ success: true, message: 'Note deleted.' });
  } catch (error) {
    console.error('[deleteCustomerNote] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete note.' });
  }
}

async function sendCustomerEmail(req, res) {
  try {
    const { subject, message } = req.body;
    if (!subject?.trim() || !message?.trim()) {
      return res
        .status(400)
        .json({ success: false, message: 'Subject and message are required.' });
    }

    const customer = await User.findById(req.params.id).select('-password');
    if (!customer || customer.role === 'admin') {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }

    const result = await sendManualEmail({
      to: customer.email,
      toName: customer.name,
      userId: customer._id,
      subject: subject.trim(),
      message: message.trim(),
    });

    res.status(200).json({
      success: result.success,
      message: result.success
        ? 'Email sent.'
        : `Email ${result.status.toLowerCase()}: ${result.error}`,
      data: result,
    });
  } catch (error) {
    console.error('[sendCustomerEmail] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to send email.' });
  }
}

async function getEmailLogs(req, res) {
  try {
    const {
      search = '',
      status = '',
      category = '',
      userId = '',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (userId) query.userId = userId;
    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { recipientEmail: regex },
        { recipientName: regex },
        { subject: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [logs, totalCount] = await Promise.all([
      EmailLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('userId', 'name email')
        .lean(),
      EmailLog.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      logs,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error('[getEmailLogs] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch email logs.' });
  }
}

async function sendPromotionalCampaign(req, res) {
  try {
    const {
      segment = '',
      tag = '',
      subject,
      message,
      marketingOnly = true,
    } = req.body;

    if (!subject?.trim() || !message?.trim()) {
      return res
        .status(400)
        .json({ success: false, message: 'Subject and message are required.' });
    }

    const match = { role: { $ne: 'admin' } };
    if (toBoolean(marketingOnly)) match.marketingConsent = true;
    if (tag.trim()) match.tags = tag.trim();

    const pipeline = [
      { $match: match },
      ...customerPipeline(),
      ...(segment ? [{ $match: { segment } }] : []),
      { $project: { _id: 1, name: 1, email: 1 } },
      { $limit: 500 },
    ];

    const recipients = await User.aggregate(pipeline);
    const results = [];

    for (let i = 0; i < recipients.length; i += 10) {
      const batch = recipients.slice(i, i + 10);
      const batchResults = await Promise.all(
        batch.map((recipient) =>
          sendPromotionalEmail(recipient, subject.trim(), message.trim())
        )
      );
      results.push(...batchResults);
    }

    const summary = results.reduce(
      (acc, result) => {
        acc.total += 1;
        if (result.status === 'Sent') acc.sent += 1;
        else if (result.status === 'Skipped') acc.skipped += 1;
        else acc.failed += 1;
        return acc;
      },
      { total: 0, sent: 0, skipped: 0, failed: 0 }
    );

    res.status(200).json({
      success: true,
      message: 'Campaign processed.',
      data: summary,
    });
  } catch (error) {
    console.error('[sendPromotionalCampaign] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to send campaign.' });
  }
}

async function createComplaint(req, res) {
  try {
    const {
      name,
      email,
      phone,
      orderId,
      subject,
      message,
      category,
    } = req.body;

    const customer = req.user || null;
    const complaint = await Complaint.create({
      complaintId: `CMP-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      userId: customer?._id || null,
      name: (name || customer?.name || '').trim(),
      email: (email || customer?.email || '').trim().toLowerCase(),
      phone: (phone || customer?.phone || '').trim(),
      orderId: String(orderId || '').trim(),
      subject: String(subject || '').trim(),
      message: String(message || '').trim(),
      category: category || 'Other',
    });

    sendComplaintAcknowledgementEmail(complaint).catch((error) => {
      console.error('[createComplaint] Acknowledgement email failed:', error.message);
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      data: complaint,
    });
  } catch (error) {
    console.error('[createComplaint] Error:', error.message);
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: Object.values(error.errors)
          .map((item) => item.message)
          .join('. '),
      });
    }
    res.status(500).json({ success: false, message: 'Failed to submit complaint.' });
  }
}

async function getComplaints(req, res) {
  try {
    const {
      search = '',
      status = '',
      priority = '',
      category = '',
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { complaintId: regex },
        { name: regex },
        { email: regex },
        { subject: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [complaints, totalCount] = await Promise.all([
      Complaint.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('userId', 'name email')
        .populate('assignedTo', 'name email')
        .lean(),
      Complaint.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      complaints,
      totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
    });
  } catch (error) {
    console.error('[getComplaints] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
}

async function updateComplaint(req, res) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const previousStatus = complaint.status;
    const { status, priority, assignedTo, resolutionNotes } = req.body;

    if (status !== undefined) complaint.status = status;
    if (priority !== undefined) complaint.priority = priority;
    if (assignedTo !== undefined) complaint.assignedTo = assignedTo || null;
    if (resolutionNotes !== undefined) complaint.resolutionNotes = resolutionNotes;

    if (['Resolved', 'Closed'].includes(complaint.status) && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
    }
    if (!['Resolved', 'Closed'].includes(complaint.status)) {
      complaint.resolvedAt = null;
    }

    await complaint.save();

    if (complaint.status !== previousStatus || resolutionNotes !== undefined) {
      sendComplaintStatusEmail(
        complaint,
        complaint.status,
        resolutionNotes || complaint.resolutionNotes
      ).catch((error) => {
        console.error('[updateComplaint] Status email failed:', error.message);
      });
    }

    res.status(200).json({
      success: true,
      message: 'Complaint updated.',
      data: complaint,
    });
  } catch (error) {
    console.error('[updateComplaint] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update complaint.' });
  }
}

async function getReviews(req, res) {
  try {
    const {
      search = '',
      rating = '',
      productId = '',
      page = 1,
      limit = 20,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;
    const match = {};

    if (rating) match['reviews.rating'] = Number(rating);
    if (productId) match._id = new mongoose.Types.ObjectId(productId);
    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      match.$or = [
        { name: regex },
        { 'reviews.userName': regex },
        { 'reviews.comment': regex },
      ];
    }

    const [result] = await Product.aggregate([
      { $unwind: '$reviews' },
      { $match: match },
      {
        $project: {
          productId: '$_id',
          productName: '$name',
          productImage: '$image',
          productCategory: '$category',
          review: '$reviews',
        },
      },
      { $sort: { 'review.createdAt': -1 } },
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limitNum }],
          meta: [{ $count: 'total' }],
        },
      },
    ]);

    res.status(200).json({
      success: true,
      reviews: result?.data || [],
      totalCount: result?.meta?.[0]?.total || 0,
      page: pageNum,
      totalPages: Math.ceil((result?.meta?.[0]?.total || 0) / limitNum),
    });
  } catch (error) {
    console.error('[getReviews] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch reviews.' });
  }
}

async function deleteReview(req, res) {
  try {
    const { productId, reviewId } = req.params;
    const product = await Product.findByIdAndUpdate(
      productId,
      { $pull: { reviews: { _id: reviewId } } },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.status(200).json({ success: true, message: 'Review deleted.' });
  } catch (error) {
    console.error('[deleteReview] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete review.' });
  }
}

async function getAdmins(req, res) {
  try {
    const admins = await User.find({ role: 'admin' })
      .select('name email')
      .sort({ name: 1 })
      .lean();

    res.status(200).json({ success: true, admins });
  } catch (error) {
    console.error('[getAdmins] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to fetch admins.' });
  }
}

async function triggerBirthdayAutomation(req, res) {
  try {
    const summary = await runBirthdayAutomation({ force: toBoolean(req.body?.force) });
    res.status(200).json({
      success: true,
      message: 'Birthday automation processed.',
      data: summary,
    });
  } catch (error) {
    console.error('[triggerBirthdayAutomation] Error:', error.message);
    res.status(500).json({ success: false, message: 'Failed to run birthday automation.' });
  }
}

module.exports = {
  getCrmStats,
  getCustomers,
  getCustomerDetail,
  updateCustomer,
  addCustomerNote,
  deleteCustomerNote,
  sendCustomerEmail,
  getEmailLogs,
  sendPromotionalCampaign,
  createComplaint,
  getComplaints,
  updateComplaint,
  getReviews,
  deleteReview,
  getAdmins,
  triggerBirthdayAutomation,
};
