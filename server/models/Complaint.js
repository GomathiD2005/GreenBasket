/**
 * @file server/models/Complaint.js
 * @description Customer complaint and support ticket model.
 */

const mongoose = require('mongoose');

const COMPLAINT_CATEGORIES = ['Order', 'Product', 'Delivery', 'Payment', 'Account', 'Other'];
const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const COMPLAINT_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    orderId: {
      type: String,
      trim: true,
      default: '',
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      default: 'Other',
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Open',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1 });
complaintSchema.index({ category: 1 });
complaintSchema.index({ createdAt: -1 });
complaintSchema.index({ email: 1 });
complaintSchema.index({ userId: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = Complaint;
module.exports.COMPLAINT_CATEGORIES = COMPLAINT_CATEGORIES;
module.exports.COMPLAINT_PRIORITIES = COMPLAINT_PRIORITIES;
module.exports.COMPLAINT_STATUSES = COMPLAINT_STATUSES;
