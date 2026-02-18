const { Review, Product, User } = require("../models");
const responseDto = require("../handllers/responseDto");
const { sequelize } = require("../config/connectDb");

/**
 * Add a Review
 */
const addReview = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { productId, rating, comment } = req.body;
        const userId = req.user.id; // User ID from auth middleware

        // Check if user already reviewed this product
        const existingReview = await Review.findOne({
            where: { userId, productId },
            transaction: t,
        });

        if (existingReview) {
            await t.rollback();
            return res.status(400).json(responseDto(false, "You have already reviewed this product"));
        }

        // Create Review
        const review = await Review.create(
            { userId, productId, rating, comment },
            { transaction: t }
        );

        // Update Product Average Rating
        const reviews = await Review.findAll({
            where: { productId },
            attributes: ["rating"],
            transaction: t,
        });

        const totalRating = reviews.reduce((acc, curr) => acc + curr.rating, 0);
        const averageRating = totalRating / reviews.length;

        await Product.update(
            { rating: averageRating },
            { where: { id: productId }, transaction: t }
        );

        // Increment Review Count
        await Product.increment("reviewCount", { where: { id: productId }, transaction: t });

        await t.commit();
        res.status(201).json(responseDto(true, "Review added successfully", review));
    } catch (error) {
        if (t) await t.rollback();
        console.error("Add Review Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", error.message));
    }
};

/**
 * Get Reviews for a Product
 */
const getProductReviews = async (req, res) => {
    try {
        const { productId } = req.params;

        const reviews = await Review.findAll({
            where: { productId },
            include: [
                {
                    model: User,
                    attributes: ["id", "name", "image"],
                },
            ],
            order: [["createdAt", "DESC"]],
        });

        res.status(200).json(responseDto(true, "Reviews retrieved successfully", reviews));
    } catch (error) {
        console.error("Get Reviews Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", error.message));
    }
};

/**
 * Delete a Review (Admin only)
 */
const deleteReview = async (req, res) => {
    const t = await sequelize.transaction();
    try {
        const { id } = req.params;

        const review = await Review.findByPk(id, { transaction: t });
        if (!review) {
            await t.rollback();
            return res.status(404).json(responseDto(false, "Review not found"));
        }

        const productId = review.productId;

        await review.destroy({ transaction: t });

        // Recalculate Average Rating
        const reviews = await Review.findAll({
            where: { productId },
            attributes: ["rating"],
            transaction: t,
        });

        let averageRating = 0;
        if (reviews.length > 0) {
            const totalRating = reviews.reduce((acc, curr) => acc + curr.rating, 0);
            averageRating = totalRating / reviews.length;
        }

        await Product.update(
            { rating: averageRating },
            { where: { id: productId }, transaction: t }
        );

        // Decrement Review Count
        await Product.decrement("reviewCount", { where: { id: productId }, transaction: t });

        await t.commit();
        res.status(200).json(responseDto(true, "Review deleted successfully"));
    } catch (error) {
        if (t) await t.rollback();
        console.error("Delete Review Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", error.message));
    }
};

module.exports = {
    addReview,
    getProductReviews,
    deleteReview,
};
