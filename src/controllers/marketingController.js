const responseDto = require("../handllers/responseDto");
const MarketingContent = require("../models/MarketingContent");

// Get marketing content by type (public endpoint)
const getMarketingContent = async (req, res) => {
    try {
        const { type } = req.params;

        if (!["popup", "header_banner"].includes(type)) {
            return res.status(400).json({ error: "Invalid type. Must be 'popup' or 'header_banner'" });
        }

        let content = await MarketingContent.findOne({ where: { type } });

        // If not found, create default
        if (!content) {
            content = await MarketingContent.create({
                type,
                enabled: false,
                title: type === "popup" ? "Welcome!" : "Special Offer",
                content: type === "popup" ? "Check out our latest products" : null,
                buttonText: "Shop Now",
                buttonLink: "/products",
                delaySeconds: type === "popup" ? 5 : 0,
            });
        }

        res.status(200).json(responseDto(200, "Marketing content retrieved", content));
    } catch (error) {
        console.error("Error fetching marketing content:", error);
        res.status(500).json({ error: error.message });
    }
};

// Update marketing content (admin only)
const updateMarketingContent = async (req, res) => {
    try {
        const { type } = req.params;
        const updateData = req.body;

        if (!["popup", "header_banner"].includes(type)) {
            return res.status(400).json({ error: "Invalid type. Must be 'popup' or 'header_banner'" });
        }

        let content = await MarketingContent.findOne({ where: { type } });

        if (!content) {
            // Create if doesn't exist
            content = await MarketingContent.create({ type, ...updateData });
        } else {
            // Update existing
            await content.update(updateData);
        }

        res.status(200).json(responseDto(200, "Marketing content updated successfully", content));
    } catch (error) {
        console.error("Error updating marketing content:", error);
        res.status(500).json({ error: error.message });
    }
};

// Upload marketing image (admin only)
const uploadMarketingImage = async (req, res) => {
    try {
        const { type } = req.params;

        if (!req.file) {
            return res.status(400).json({ error: "No image file provided" });
        }

        const imageUrl = `/uploads/marketing/${req.file.filename}`;

        let content = await MarketingContent.findOne({ where: { type } });

        if (!content) {
            content = await MarketingContent.create({ type, imageUrl });
        } else {
            await content.update({ imageUrl });
        }

        res.status(200).json(
            responseDto(200, "Image uploaded successfully", {
                imageUrl,
                content,
            })
        );
    } catch (error) {
        console.error("Error uploading image:", error);
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    getMarketingContent,
    updateMarketingContent,
    uploadMarketingImage,
};
