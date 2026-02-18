// src/routes/reports.js
const express = require('express');
const router = express.Router();
const {
    getProfitsReport,
    getOrdersReport,
} = require('../controllers/reportsController');
const { verifyToken } = require('../middlewares/verifyToken');

// All reports routes require authentication
router.use(verifyToken);

// Profits Report
router.get('/profits', getProfitsReport);

// Orders Report
router.get('/orders', getOrdersReport);

module.exports = router;
