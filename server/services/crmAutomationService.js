/**
 * @file server/services/crmAutomationService.js
 * @description Scheduled CRM email automations.
 */

const User = require('../models/User');
const EmailLog = require('../models/EmailLog');
const { sendBirthdayEmail } = require('./emailService');

async function runBirthdayAutomation({ force = false } = {}) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const customers = await User.find({
    role: { $ne: 'admin' },
    marketingConsent: true,
    dateOfBirth: { $ne: null },
    $expr: {
      $and: [
        { $eq: [{ $month: '$dateOfBirth' }, now.getMonth() + 1] },
        { $eq: [{ $dayOfMonth: '$dateOfBirth' }, now.getDate()] },
      ],
    },
  })
    .select('name email')
    .lean();

  const summary = {
    date: startOfDay.toISOString().slice(0, 10),
    total: customers.length,
    sent: 0,
    failed: 0,
    skipped: 0,
    alreadySent: 0,
  };

  for (let i = 0; i < customers.length; i += 10) {
    const batch = customers.slice(i, i + 10);
    for (const customer of batch) {
      const existing = await EmailLog.findOne({
        userId: customer._id,
        template: 'birthday',
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      });

      if (existing && !force) {
        summary.alreadySent += 1;
        continue;
      }

      const result = await sendBirthdayEmail(customer);
      if (result.status === 'Sent') summary.sent += 1;
      else if (result.status === 'Skipped') summary.skipped += 1;
      else summary.failed += 1;
    }
  }

  return summary;
}

module.exports = { runBirthdayAutomation };
