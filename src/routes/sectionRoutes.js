const express = require("express");
const router = express.Router();
const {
    createSection,
    getAllSections,
    getPublicSections,
    getSectionById,
    updateSection,
    deleteSection,
    reorderSections,
} = require("../controllers/sectionController");

// Public route
router.get("/public", getPublicSections);

// Admin routes (should be protected, adding middleware later if needed)
router.post("/", createSection);
router.get("/", getAllSections);
router.get("/:id", getSectionById);
router.put("/reorder", reorderSections);
router.put("/:id", updateSection);
router.delete("/:id", deleteSection);

module.exports = router;
