const express = require("express");
const router = express.Router();
const upload = require("../utils/upload.js");
const {
   createCategory,
   getAllCategories,
   getCategoryById,
   updateCategory,
   deleteCategory,
   updateCategoryStatus,
   getCategoriesForDropdown,
} = require("../controllers/categoryController.js");

const {
   createSubCategory,
   getAllSubCategories,
   getSubCategoryById,
   updateSubCategory,
   deleteSubCategory,
   updateSubCategoryStatus,
   getSubCategoriesByCategory,
} = require("../controllers/subCategoryController.js");

// CATEGORY ROUTES
router.post("/category", upload("categories").single("image"), createCategory);

router.get("/categories", getAllCategories);
router.get("/category/dropdown", getCategoriesForDropdown);
router.get("/category/:id", getCategoryById);

router.put("/category/:id", upload("categories").single("image"), updateCategory);
router.delete("/category/:id", deleteCategory);
router.patch("/category/:id/status", updateCategoryStatus);

// SUBCATEGORY ROUTES
router.post("/subcategory", createSubCategory);
router.get("/subcategory", getAllSubCategories);
router.get("/subcategory/category/:categoryId", getSubCategoriesByCategory);
router.get("/subcategory/:id", getSubCategoryById);
router.put("/subcategory/:id", updateSubCategory);
router.delete("/subcategory/:id", deleteSubCategory);
router.patch("/subcategory/:id/status", updateSubCategoryStatus);

module.exports = router;
