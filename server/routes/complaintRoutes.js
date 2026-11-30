/**
 * @file server/routes/complaintRoutes.js
 * @description Public complaint intake routes.
 */

const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middleware/authMiddleware');
const { createComplaint } = require('../controllers/crmController');

router.post('/', optionalAuth, createComplaint);

module.exports = router;
