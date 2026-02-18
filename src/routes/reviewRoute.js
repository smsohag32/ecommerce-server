const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");
const { verifyToken, isAdmin } = require("../middlewares/verifyToken");

// Public: Get Reviews
router.get("/:productId", reviewController.getProductReviews);

// Protected: Add Review (User)
router.post("/", verifyToken, reviewController.addReview);

// Admin: Delete Review
router.delete("/:id", verifyToken, isAdmin, reviewController.deleteReview);

module.exports = router;
