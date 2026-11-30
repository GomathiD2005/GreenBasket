/**
 * @file server/models/EmailLog.js
 * @description Audit log for transactional and CRM email delivery.
 */

const mongoose = require('mongoose');

const EMAIL_CATEGORIES = [
  'Welcome',
  'Password Reset',
  'Order Confirmation',
  'Payment Confirmation',
  'Order Status',
  'Complaint',
  'Promotional',
  'Birthday',
  'Manual',
  'Other',
];

const emailLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    recipientEmail: {
      type: String,
      required: [true, 'Recipient email is required'],
      lowercase: true,
      trim: true,
    },
    recipientName: {
      type: String,
      default: '',
      trim: true,
    },
    subject: {
      type: String,
      required: [true, 'Email subject is required'],
      trim: true,
    },
    template: {
      type: String,
      default: 'manual',
      trim: true,
    },
    category: {
      type: String,
      enum: EMAIL_CATEGORIES,
      default: 'Other',
    },
    status: {
      type: String,
      enum: ['Sent', 'Failed', 'Skipped'],
      default: 'Skipped',
    },
    provider: {
      type: String,
      enum: ['SMTP', 'Resend', 'None'],
      default: 'None',
    },
    messageId: {
      type: String,
      default: '',
    },
    error: {
      type: String,
      default: '',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

emailLogSchema.index({ userId: 1 });
emailLogSchema.index({ recipientEmail: 1 });
emailLogSchema.index({ status: 1 });
emailLogSchema.index({ category: 1 });
emailLogSchema.index({ createdAt: -1 });

const EmailLog = mongoose.model('EmailLog', emailLogSchema);

module.exports = EmailLog;
module.exports.EMAIL_CATEGORIES = EMAIL_CATEGORIES;
