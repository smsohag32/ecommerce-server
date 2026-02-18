const express = require("express");
const router = express.Router();
const { getStore, upsertStore } = require("../controllers/storeController.js");

// Get store info
router.get("/", getStore);

// Upsert store info
router.post("/upsert", upsertStore);

module.exports = router;
