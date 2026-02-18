const Section = require("../models/Section");

const createSection = async (req, res) => {
    try {
        const section = await Section.create(req.body);
        res.status(201).json({ success: true, data: section });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getAllSections = async (req, res) => {
    try {
        const sections = await Section.findAll({
            order: [["order", "ASC"]],
        });
        res.status(200).json({ success: true, data: sections });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getPublicSections = async (req, res) => {
    try {
        const sections = await Section.findAll({
            where: { isEnabled: true },
            order: [["order", "ASC"]],
        });
        res.status(200).json({ success: true, data: sections });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const getSectionById = async (req, res) => {
    try {
        const { id } = req.params;
        const section = await Section.findByPk(id);
        if (!section) {
            return res.status(404).json({ success: false, message: "Section not found" });
        }
        res.status(200).json({ success: true, data: section });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const updateSection = async (req, res) => {
    try {
        const { id } = req.params;
        const section = await Section.findByPk(id);
        if (!section) {
            return res.status(404).json({ success: false, message: "Section not found" });
        }
        await section.update(req.body);
        res.status(200).json({ success: true, data: section });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const deleteSection = async (req, res) => {
    try {
        const { id } = req.params;
        const section = await Section.findByPk(id);
        if (!section) {
            return res.status(404).json({ success: false, message: "Section not found" });
        }
        await section.destroy();
        res.status(200).json({ success: true, message: "Section deleted" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

const reorderSections = async (req, res) => {
    try {
        const { sections } = req.body; // Array of { id, order }
        for (const item of sections) {
            await Section.update({ order: item.order }, { where: { id: item.id } });
        }
        res.status(200).json({ success: true, message: "Sections reordered" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

module.exports = {
    createSection,
    getAllSections,
    getPublicSections,
    getSectionById,
    updateSection,
    deleteSection,
    reorderSections,
};
