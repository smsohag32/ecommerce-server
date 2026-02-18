const fs = require("fs");
const HeroContent = require("../models/HeroContent");
const getFilePath = require("../utils/getFilePath");

/* ================= DEFAULT STRUCTURES ================= */
const HERO_DEFAULTS = {
   primaryBtn: {
      text: "",
      link: "",
   },
   secondaryBtn: {
      text: "",
      link: "",
   },
};

/* ================= HELPERS ================= */
/**
 * Normalize JSON safely (string / object)
 * @param {*} value
 * @param {*} fallback
 */
const normalizeJSON = (value, fallback) => {
   if (value === null || value === undefined || value === "") return fallback;
   if (typeof value === "object") return value;

   if (typeof value === "string") {
      try {
         const parsed = JSON.parse(value);
         return typeof parsed === "object" && parsed !== null ? parsed : fallback;
      } catch {
         return fallback;
      }
   }

   return fallback;
};

/* ================= GET ACTIVE HERO SLIDES (FRONTEND) ================= */
const getHeroContents = async (req, res) => {
   try {
      const slides = await HeroContent.findAll({
         where: { isActive: true },
         order: [["position", "ASC"]],
      });

      const data = slides.map((slide) => {
         const json = slide.toJSON();
         json.primaryBtn = normalizeJSON(json.primaryBtn, HERO_DEFAULTS.primaryBtn);
         json.secondaryBtn = normalizeJSON(json.secondaryBtn, HERO_DEFAULTS.secondaryBtn);
         return json;
      });

      res.status(200).json({
         data,
         count: data.length,
      });
   } catch (error) {
      console.error("Get hero contents error:", error);
      res.status(500).json({ message: "Failed to load hero content" });
   }
};

/* ================= GET ALL HERO SLIDES (ADMIN) ================= */
const getAllHeroContents = async (req, res) => {
   try {
      const slides = await HeroContent.findAll({
         order: [["position", "ASC"]],
      });

      const data = slides.map((slide) => {
         const json = slide.toJSON();
         json.primaryBtn = normalizeJSON(json.primaryBtn, HERO_DEFAULTS.primaryBtn);
         json.secondaryBtn = normalizeJSON(json.secondaryBtn, HERO_DEFAULTS.secondaryBtn);
         return json;
      });

      res.status(200).json({
         data,
         count: data.length,
      });
   } catch (error) {
      console.error("Get all hero contents error:", error);
      res.status(500).json({ message: "Failed to load hero slides" });
   }
};

/* ================= CREATE HERO SLIDE ================= */
const createHeroContent = async (req, res) => {
   try {
      const { badge, title, titleAccent, description, position, isActive, layout } = req.body;

      if (!badge || !title || !titleAccent) {
         return res.status(400).json({ message: "Badge, title, and titleAccent are required" });
      }

      if (!req.file) {
         return res.status(400).json({ message: "Hero image is required" });
      }

      const primaryBtn = normalizeJSON(req.body.primaryBtn, HERO_DEFAULTS.primaryBtn);
      const secondaryBtn = normalizeJSON(req.body.secondaryBtn, HERO_DEFAULTS.secondaryBtn);

      if (!primaryBtn.text || !primaryBtn.link) {
         return res.status(400).json({ message: "Primary button text and link are required" });
      }

      const slide = await HeroContent.create({
         badge,
         title,
         titleAccent,
         description: description || "",
         image: getFilePath(req.file),
         primaryBtn,
         secondaryBtn,
         layout: layout || "layout_1",
         position: position ?? 0,
         isActive: isActive ?? true,
      });

      res.status(201).json({
         message: "Hero slide created successfully",
         data: slide,
      });
   } catch (error) {
      console.error("Create hero content error:", error);
      res.status(500).json({ message: "Failed to create hero slide" });
   }
};

/* ================= UPDATE HERO SLIDE ================= */
const updateHeroContent = async (req, res) => {
   try {
      const { id } = req.params;
      const slide = await HeroContent.findByPk(id);

      if (!slide) {
         return res.status(404).json({ message: "Hero slide not found" });
      }

      const { badge, title, titleAccent, description, position, isActive, layout } = req.body;

      if (badge !== undefined) slide.badge = badge;
      if (title !== undefined) slide.title = title;
      if (titleAccent !== undefined) slide.titleAccent = titleAccent;
      if (description !== undefined) slide.description = description;
      if (position !== undefined) slide.position = position;
      if (isActive !== undefined) slide.isActive = isActive;

      /* Image update */
      if (req.file) {
         if (slide.image && fs.existsSync(slide.image.replace(/^\//, ""))) {
            fs.unlinkSync(slide.image.replace(/^\//, ""));
         }
         slide.image = getFilePath(req.file);
      }

      if (layout !== undefined) {
         const allowedLayouts = ["layout_1", "layout_2", "layout_3"];
         if (!allowedLayouts.includes(layout)) {
            return res.status(400).json({ message: "Invalid layout type" });
         }
         slide.layout = layout;
      }

      /* Merge JSON buttons */
      if (req.body.primaryBtn !== undefined) {
         const primaryBtn = normalizeJSON(req.body.primaryBtn, HERO_DEFAULTS.primaryBtn);
         slide.primaryBtn = primaryBtn;
      }

      if (req.body.secondaryBtn !== undefined) {
         const secondaryBtn = normalizeJSON(req.body.secondaryBtn, HERO_DEFAULTS.secondaryBtn);
         slide.secondaryBtn = secondaryBtn;
      }

      await slide.save();

      res.status(200).json({
         message: "Hero slide updated successfully",
         data: slide,
      });
   } catch (error) {
      console.error("Update hero content error:", error);
      res.status(500).json({ message: "Failed to update hero slide" });
   }
};

/* ================= DELETE HERO SLIDE ================= */
const deleteHeroContent = async (req, res) => {
   try {
      const { id } = req.params;
      const slide = await HeroContent.findByPk(id);

      if (!slide) {
         return res.status(404).json({ message: "Hero slide not found" });
      }

      if (slide.image && fs.existsSync(slide.image.replace(/^\//, ""))) {
         fs.unlinkSync(slide.image.replace(/^\//, ""));
      }

      await slide.destroy();

      res.status(200).json({ message: "Hero slide deleted successfully" });
   } catch (error) {
      console.error("Delete hero content error:", error);
      res.status(500).json({ message: "Failed to delete hero slide" });
   }
};

/* ================= REORDER HERO SLIDES ================= */
const reorderHeroContents = async (req, res) => {
   try {
      const updates = req.body; // [{ id, position }]

      if (!Array.isArray(updates)) {
         return res.status(400).json({ message: "Invalid reorder payload" });
      }

      await Promise.all(
         updates.map(({ id, position }) => HeroContent.update({ position }, { where: { id } }))
      );

      res.status(200).json({ message: "Hero slides reordered successfully" });
   } catch (error) {
      console.error("Reorder hero contents error:", error);
      res.status(500).json({ message: "Failed to reorder hero slides" });
   }
};

/* ================= UPDATE ALL HERO SLIDES LAYOUT ================= */
const updateAllHeroLayouts = async (req, res) => {
   try {
      const { layout } = req.body;
      const allowedLayouts = ["layout_1", "layout_2", "layout_3"];

      if (!layout || !allowedLayouts.includes(layout)) {
         return res.status(400).json({ message: "Invalid or missing layout type" });
      }

      // Update all slides
      await HeroContent.update(
         { layout },
         { where: {} } // empty where => updates all records
      );

      res.status(200).json({
         message: `All hero slides updated to ${layout} successfully`,
      });
   } catch (error) {
      console.error("Update all hero layouts error:", error);
      res.status(500).json({ message: "Failed to update hero layouts" });
   }
};

module.exports = {
   getHeroContents,
   getAllHeroContents,
   updateAllHeroLayouts,
   createHeroContent,
   updateHeroContent,
   deleteHeroContent,
   reorderHeroContents,
};
