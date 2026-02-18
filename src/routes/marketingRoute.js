const express = require("express");
const router = express.Router();
const marketingController = require("../controllers/marketingController");
const { verifyToken } = require("../middlewares/verifyToken");
const { checkPermission } = require("../middleware/checkPermission");
const upload = require("../utils/upload");

// Public endpoint - get marketing content
router.get("/:type", marketingController.getMarketingContent);

// Admin endpoints - require authentication and marketing.edit permission
router.put(
    "/:type",
    verifyToken,
    checkPermission(["marketing.update"]),
    marketingController.updateMarketingContent
);

router.post(
    "/:type/upload-image",
    verifyToken,
    checkPermission(["marketing.update"]),
    upload("marketing").single("image"),
    marketingController.uploadMarketingImage
);

module.exports = router;
