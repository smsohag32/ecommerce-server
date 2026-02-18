const responseDto = require("../handllers/responseDto.js");
const Category = require("../models/Category.js");
const { Product } = require("../models/index.js");
const SubCategory = require("../models/SubCategory.js");
const getFilePath = require("../utils/getFilePath.js");
const fs = require("fs");
const { fn, col } = require("sequelize");

// Create Category
const createCategory = async (req, res) => {
   try {
      // 1. Validate that content exists
      if (!req.body.content) {
         return res.status(400).json({ error: "Content is required." });
      }

      // 2. Parse JSON content
      let content;
      try {
         content = JSON.parse(req.body.content);
      } catch (err) {
         return res.status(400).json({ error: "Invalid JSON in content." });
      }

      const { name, slug, status } = content;

      // 3. Validate required fields
      if (!name || !slug) {
         return res.status(400).json({ error: "Name and slug are required." });
      }

      // 4. Check if category already exists
      const existing = await Category.findOne({ where: { slug } });
      if (existing) {
         return res.status(409).json({ error: "Category already exists." });
      }

      let image = getFilePath(req.file);
      console.log(image);
      const category = await Category.create({
         name,
         slug,
         status,
         image,
      });

      // 7. Respond with created category
      res.status(201).json({ message: "Category created successfully.", category });
   } catch (error) {
      console.error("Create Category Error:", error);
      res.status(500).json({ error: "Internal server error." });
   }
};

const getAllCategories = async (req, res) => {
   try {
      const limit = parseInt(req.query.limit) || 10;
      const currentPage = parseInt(req.query.page || 0);
      const offset = currentPage * limit;

      // Fetch categories with subcategories and product count
      const categories = await Category.findAll({
         attributes: [
            "id",
            "name",
            "slug",
            "status",
            "image",
            [fn("COUNT", col("products.id")), "productCount"], // COUNT products
         ],
         include: [
            {
               model: Product,
               as: "products",
               attributes: [], // we only want count
            },
            {
               model: SubCategory,
               attributes: ["id", "name", "slug", "status"],
            },
         ],
         group: ["Category.id", "SubCategories.id"], // needed for COUNT + include
         order: [["createdAt", "DESC"]],
         limit,
         offset,
         subQuery: false, // important for correct LIMIT + GROUP BY
      });

      // Format response
      const formattedCategories = categories.map((category) => ({
         id: category.id.toString(),
         name: category.name,
         slug: category.slug,
         status: category.status,
         image: category.image,
         productCount: parseInt(category.getDataValue("productCount")) || 0,
         subcategories:
            category.SubCategories?.map((sub) => ({
               id: `${category.id}-${sub.id}`,
               name: sub.name,
               slug: sub.slug,
               status: sub.status,
            })) || [],
      }));

      // Total count of categories
      const totalCategories = await Category.count();

      const totalPages = Math.ceil(totalCategories / limit);

      res.status(200).json(
         responseDto(200, "Categories retrieved successfully", {
            currentPage,
            totalPages,
            totalCategories,
            data: formattedCategories,
         })
      );
   } catch (error) {
      console.error("Get Categories Error:", error);
      res.status(500).json({ error: error.message });
   }
};

// Get single category
const getCategoryById = async (req, res) => {
   try {
      const category = await Category.findByPk(req.params.id);

      if (!category) return res.status(404).json({ error: "Category not found." });

      res.status(200).json(category);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

const updateCategory = async (req, res) => {
   try {
      const { id } = req.params;

      // Find the category
      const category = await Category.findByPk(id);
      if (!category) {
         return res.status(404).json({ error: "Category not found." });
      }

      // Parse content JSON if sent via FormData
      let content = {};
      if (req.body.content) {
         try {
            content = JSON.parse(req.body.content);
         } catch (err) {
            return res.status(400).json({ error: "Invalid JSON in content." });
         }
      }

      const { name, slug, status } = content;

      // 1. Update name
      if (name) category.name = name;

      // 2. Update slug (check uniqueness)
      if (slug && slug !== category.slug) {
         const existing = await Category.findOne({ where: { slug } });
         if (existing) {
            return res.status(409).json({ error: "Slug already exists." });
         }
         category.slug = slug;
      }

      if (status !== undefined) {
         if (status === "active" || status === "inactive") {
            category.status = status;
         } else {
            return res.status(400).json({ error: "Invalid status value." });
         }
      }

      // 4. Handle image upload
      if (req.file) {
         const newImagePath = getFilePath(req.file);

         // Delete old image if exists
         if (category.image && fs.existsSync(category.image.replace(/^\//, ""))) {
            fs.unlinkSync(category.image.replace(/^\//, ""));
         }

         category.image = newImagePath;
      }

      // 5. Save changes
      await category.save();

      res.status(200).json({ message: "Category updated successfully.", category });
   } catch (error) {
      console.error("Update Category Error:", error);

      // Handle Sequelize unique constraint errors
      if (error.name === "SequelizeUniqueConstraintError") {
         return res.status(409).json({ error: "Slug already exists." });
      }

      res.status(500).json({ error: "Internal server error." });
   }
};

// Delete category
const deleteCategory = async (req, res) => {
   try {
      const category = await Category.findByPk(req.params.id);

      if (!category) return res.status(404).json({ error: "Category not found." });

      await category.destroy();

      res.status(200).json({ message: "Category deleted successfully." });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Update status only
const updateCategoryStatus = async (req, res) => {
   try {
      const { id } = req.params;
      const { status } = req.body;

      if (typeof status !== "boolean") {
         return res.status(400).json({ error: "Status must be boolean." });
      }

      const category = await Category.findByPk(id);

      if (!category) return res.status(404).json({ error: "Category not found." });

      category.status = status;
      await category.save();

      res.status(200).json({
         message: "Status updated successfully.",
         category,
      });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Dropdown list
const getCategoriesForDropdown = async (req, res) => {
   try {
      const categories = await Category.findAll({
         attributes: ["id", "name", "slug", "status"],
         include: [
            {
               model: SubCategory,
               attributes: ["id", "name", "slug", "status"],
            },
         ],
      });

      if (!categories.length) {
         return res.status(404).json({ error: "No categories found." });
      }

      res.status(200).json(
         responseDto(200, "Categories retrieved successfully", {
            data: categories,
         })
      );
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

module.exports = {
   createCategory,
   getAllCategories,
   getCategoryById,
   updateCategory,
   deleteCategory,
   updateCategoryStatus,
   getCategoriesForDropdown,
};
