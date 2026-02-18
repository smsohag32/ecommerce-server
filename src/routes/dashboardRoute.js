const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");

router.get("/stats", dashboardController.getDashboardStats);
router.get("/sales-chart", dashboardController.getSalesChartData);
router.get("/top-products", dashboardController.getTopSellingProducts);
router.get("/top-customers", dashboardController.getTopCustomers);

module.exports = router;
