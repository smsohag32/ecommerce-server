const express = require("express");
const router = express.Router();
const { getAllCustomers, getSingleCustomer } = require("../controllers/customerController.js");

router.get("/get-all-customers", getAllCustomers);
router.get("/get-customer-details/:id", getSingleCustomer);

module.exports = router;
