const express = require("express");
const router = express.Router();
const userRoutes = require("./userRoute.js");
const roleRoute = require("./roleRoute.js");
const authRoute = require("./authRoute.js");
const categoryRoute = require("./categoryRoute.js");
const productRoute = require("./productRoute.js");
const orderRoute = require("./orderRoute.js");
const storeRoute = require("./storeRoute.js");
const dashboardRoute = require("./dashboardRoute.js");
const heroRoute = require("./heroRoute.js");
const userAuthRoute = require("./userAuthRoute.js");
const customerRoute = require("./customerRoute.js");
const reviewRoute = require("./reviewRoute.js");
const reportsRoute = require("./reports.js");
const marketingRoute = require("./marketingRoute.js");

router.use("/user", userRoutes);
router.use("/role", roleRoute);
router.use("/auth", authRoute);
router.use("/", categoryRoute);
router.use("/", productRoute);
router.use("/", orderRoute);
router.use("/store", storeRoute);
router.use("/dashboard", dashboardRoute);
router.use("/", heroRoute);
router.use("/user/auth", userAuthRoute);
router.use("/", customerRoute);
router.use("/reviews", reviewRoute);
router.use("/reports", reportsRoute);
router.use("/marketing", marketingRoute);
router.use("/sections", require("./sectionRoutes"));


module.exports = router;
