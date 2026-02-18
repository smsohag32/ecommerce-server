const express = require("express");
const router = express.Router();
const upload = require("../utils/upload.js");

const productController = require("../controllers/productController");

/* ======================================================
   PRODUCT ROUTES
====================================================== */

// CREATE PRODUCT
// Use multer middleware to handle file uploads
router.post("/product", upload("products").array("images"), productController.createProduct);

// GET INVENTORY STATS
router.get("/products/inventory-stats", productController.getInventoryStats);

// GET PRODUCTS (with pagination)
router.get("/products", productController.getProducts);

// GET PUBLIC PRODUCTS (Active only - for frontend)
router.get("/products/public", productController.getPublicProducts);

router.get("/products/:id/related", productController.getRelatedProducts);

// GET SINGLE PRODUCT
router.get("/product/:id", productController.getProductById);
// GET SINGLE PRODUCT
router.get("/product/by-code/:productCode", productController.getProductByProductCode);
router.get("/product/by-slug/:slug", productController.getProductByProductSlug);

// UPDATE PRODUCT
router.put("/product/:id", upload("products").array("images"), productController.updateProduct);

// REORDER PRODUCT IMAGES
router.put("/product/:id/images/reorder", productController.reorderProductImages);

// DELETE PRODUCT
router.delete("/product/:id", productController.deleteProduct);

// UPDATE PRODUCT STOCK
router.patch("/product/:id/stock", productController.updateProductStock);

// UPDATE PRODUCT STATUS
router.patch("/product/:id/status", productController.updateProductStatus);

// REORDER PRODUCTS
router.put("/products/reorder", productController.reorderProducts);


module.exports = router;
