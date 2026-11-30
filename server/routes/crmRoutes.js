/**
 * @file server/routes/crmRoutes.js
 * @description Admin CRM, complaint, review, campaign, and email-log routes.
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');
const {
  getCrmStats,
  getCustomers,
  getCustomerDetail,
  updateCustomer,
  addCustomerNote,
  deleteCustomerNote,
  sendCustomerEmail,
  getEmailLogs,
  sendPromotionalCampaign,
  getComplaints,
  updateComplaint,
  getReviews,
  deleteReview,
  getAdmins,
  triggerBirthdayAutomation,
} = require('../controllers/crmController');

router.use(protect, adminOnly);

router.get('/stats', getCrmStats);
router.get('/customers', getCustomers);
router.get('/customers/:id', getCustomerDetail);
router.put('/customers/:id', updateCustomer);
router.post('/customers/:id/notes', addCustomerNote);
router.delete('/customers/:id/notes/:noteId', deleteCustomerNote);
router.post('/customers/:id/emails', sendCustomerEmail);

router.get('/email-logs', getEmailLogs);
router.post('/campaigns', sendPromotionalCampaign);
router.post('/automation/birthday', triggerBirthdayAutomation);

router.get('/admins', getAdmins);
router.get('/complaints', getComplaints);
router.put('/complaints/:id', updateComplaint);

router.get('/reviews', getReviews);
router.delete('/reviews/:productId/:reviewId', deleteReview);

module.exports = router;
