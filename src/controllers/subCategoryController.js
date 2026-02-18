const responseDto = require("../handllers/responseDto.js");
const SubCategory = require("../models/SubCategory.js");
const Category = require("../models/Category.js");

// Create subcategory
const createSubCategory = async (req, res) => {
   try {
      const { name, slug, categoryId, status } = req.body;

      if (!name || !slug || !categoryId) {
         return res.status(400).json({ error: "Name, slug, and categoryId are required." });
      }

      const categoryExists = await Category.findByPk(categoryId);
      if (!categoryExists) {
         return res.status(404).json({ error: "Parent category not found." });
      }

      const exists = await SubCategory.findOne({ where: { slug } });
      if (exists) {
         return res.status(409).json({ error: "SubCategory already exists." });
      }

      const subcategory = await SubCategory.create({
         name,
         slug,
         categoryId,
         status,
      });

      res.status(201).json(subcategory);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Get paginated subcategories
const getAllSubCategories = async (req, res) => {
   try {
      const limit = parseInt(req.query.limit) || 10;
      const currentPage = parseInt(req.query.currentPage) || 1;
      const offset = (currentPage - 1) * limit;

      const { count, rows } = await SubCategory.findAndCountAll({
         limit,
         offset,
         order: [["createdAt", "DESC"]],
         include: [{ model: Category }],
      });

      const totalPages = Math.ceil(count / limit);

      res.status(200).json(
         responseDto(200, "SubCategories retrieved successfully", {
            currentPage,
            totalPages,
            totalSubCategories: count,
            data: rows,
         })
      );
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Get single subcategory
const getSubCategoryById = async (req, res) => {
   try {
      const sub = await SubCategory.findByPk(req.params.id, {
         include: [{ model: Category }],
      });

      if (!sub) {
         return res.status(404).json({ error: "SubCategory not found." });
      }

      res.status(200).json(sub);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Update subcategory
const updateSubCategory = async (req, res) => {
   try {
      const { name, slug, categoryId, status } = req.body;

      const sub = await SubCategory.findByPk(req.params.id);

      if (!sub) {
         return res.status(404).json({ error: "SubCategory not found." });
      }

      if (name) sub.name = name;
      if (slug) sub.slug = slug;
      if (categoryId) sub.categoryId = categoryId;
      if (status === "active" || status === "inactive") {
         sub.status = status;
      }
      await sub.save();

      res.status(200).json(sub);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Delete subcategory
const deleteSubCategory = async (req, res) => {
   try {
      const sub = await SubCategory.findByPk(req.params.id);

      if (!sub) {
         return res.status(404).json({ error: "SubCategory not found." });
      }

      await sub.destroy();

      res.status(200).json({ message: "SubCategory deleted successfully." });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Update status
const updateSubCategoryStatus = async (req, res) => {
   try {
      const { status } = req.body;

      if (typeof status !== "boolean") {
         return res.status(400).json({ error: "Status must be boolean." });
      }

      const sub = await SubCategory.findByPk(req.params.id);

      if (!sub) {
         return res.status(404).json({ error: "SubCategory not found." });
      }

      sub.status = status;
      await sub.save();

      res.status(200).json({
         message: "Status updated successfully.",
         subCategory: sub,
      });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Dropdown list
const getSubCategoriesForDropdown = async (req, res) => {
   try {
      const subs = await SubCategory.findAll({
         attributes: ["id", "name", "slug", "categoryId", "status"],
      });

      if (!subs.length) {
         return res.status(404).json({ error: "No subcategories found." });
      }

      res.status(200).json(
         responseDto(200, "SubCategories retrieved successfully", {
            data: subs,
         })
      );
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

/**
 * Get all subcategories by categoryId
 */
const getSubCategoriesByCategory = async (req, res) => {
   try {
      const { categoryId } = req.params;

      if (!categoryId) {
         return res.status(400).json({ error: "Category ID is required." });
      }

      // Validate Category exists
      const categoryExists = await Category.findByPk(categoryId);
      if (!categoryExists) {
         return res.status(404).json({ error: "Category not found." });
      }

      const limit = parseInt(req.query.limit) || 20;
      const currentPage = parseInt(req.query.currentPage) || 1;
      const offset = (currentPage - 1) * limit;

      const { count, rows } = await SubCategory.findAndCountAll({
         where: { categoryId },
         limit,
         offset,
         order: [["createdAt", "DESC"]],
      });

      const totalPages = Math.ceil(count / limit);

      res.status(200).json(
         responseDto(200, "Subcategories retrieved successfully", {
            categoryId,
            currentPage,
            totalPages,
            totalSubCategories: count,
            data: rows,
         })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

module.exports = {
   createSubCategory,
   getAllSubCategories,
   getSubCategoryById,
   updateSubCategory,
   getSubCategoriesByCategory,
   deleteSubCategory,
   updateSubCategoryStatus,
   getSubCategoriesForDropdown,
};
