const { Op, Sequelize } = require("sequelize");
const {
   Product,
   ProductImage,
   ProductColor,
   ProductSize,
   ProductTag,
   Category,
   SubCategory,
   Order,
   OrderItem,
} = require("../models");
const getFilePath = require("../utils/getFilePath");

/* ======================================================
   CREATE PRODUCT
====================================================== */
exports.createProduct = async (req, res) => {
   try {
      if (!req.body.content) {
         return res.status(400).json({ error: "Product content is required" });
      }

      let content;
      try {
         content = JSON.parse(req.body.content);
      } catch {
         return res.status(400).json({ error: "Invalid JSON content" });
      }

      const {
         title,
         description,
         price,
         brand,
         originalPrice = 0,
         stock = 0,
         categoryId,
         sku,
         subCategoryId,
         colors = [],
         sizes = [],
         tags = [],
         slug,
         buyingPrice = 0,
         status = 'active',
      } = content;

      if (!title || !price || !categoryId) {
         return res.status(400).json({
            error: "title, price and categoryId are required",
         });
      }

      const category = await Category.findByPk(categoryId);
      if (!category) return res.status(404).json({ error: "Category not found" });

      let normalizedSubCategoryId = null;

      if (subCategoryId !== undefined && subCategoryId !== null && subCategoryId !== "") {
         const sub = await SubCategory.findByPk(subCategoryId);
         if (!sub) {
            console.warn(`SubCategory with ID ${subCategoryId} not found during product creation. Setting to null.`);
            normalizedSubCategoryId = null;
         } else {
            normalizedSubCategoryId = subCategoryId;
         }
      }
      const product = await Product.create({
         title,
         description,
         price,
         originalPrice,
         stock,
         sku,
         brand,
         slug,
         categoryId,
         buyingPrice,
         status,
         subCategoryId: normalizedSubCategoryId,
      });

      /* ---------- COLORS ---------- */
      if (colors.length) {
         await ProductColor.bulkCreate(
            colors.map((c) => ({ productId: product.id, color: c?.color, hex: c?.hex }))
         );
      }

      let totalStock = 0;
      /* ---------- SIZES ---------- */
      if (sizes.length) {
         const productSizes = sizes.map((s) => ({
            productId: product.id,
            size: s.size,
            quantity: s.quantity ?? 0,
         }));

         await ProductSize.bulkCreate(productSizes);

         // Calculate total stock
         totalStock = productSizes.reduce((sum, s) => sum + s.quantity, 0);
         product.stock = totalStock;
         await product.save();
      } else {
         product.stock = stock;
         await product.save();
      }

      /* ---------- TAGS ---------- */
      if (tags.length) {
         await ProductTag.bulkCreate(tags.map((t) => ({ productId: product.id, tag: t })));
      }

      /* ---------- IMAGES ---------- */
      if (req.files?.length) {
         await ProductImage.bulkCreate(
            req.files.map((file, idx) => ({
               productId: product.id,
               url: getFilePath(file),
               order: idx,
            }))
         );
      }

      const createdProduct = await Product.findByPk(product.id, {
         include: [
            { model: Category, as: "category" },
            { model: SubCategory, as: "subCategory" },
            { model: ProductImage, as: "productImages", separate: true, order: [['order', 'ASC']] },
            { model: ProductColor, as: "productColors" },
            { model: ProductSize, as: "productSizes" },
            { model: ProductTag, as: "productTags" },
         ],
      });

      res.status(201).json({
         message: "Product created successfully",
         data: createdProduct,
      });
   } catch (error) {
      console.error("Create Product Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   GET PRODUCTS
====================================================== */
exports.getProducts = async (req, res) => {
   try {
      const {
         category,
         search,
         minPrice,
         maxPrice,
         brands,
         sizes,
         inStockOnly,
         sort,
         status,
         page = "0",
         limit = "10",
      } = req.query;

      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = pageNum * limitNum;

      const { Op } = require("sequelize");
      const where = {};
      const include = [
         { model: Category, as: "category", attributes: ["id", "name", "slug"] },
         { model: SubCategory, as: "subCategory", attributes: ["id", "name", "slug"] },
         { model: ProductImage, as: "productImages", attributes: ["id", "url", "order"], separate: true, order: [["order", "ASC"]] },
         {
            model: ProductColor,
            as: "productColors",
            attributes: ["id", "color", "hex"],
         },
         { model: ProductSize, as: "productSizes", attributes: ["id", "size", "quantity"] },
         { model: ProductTag, as: "productTags", attributes: ["id", "tag"] },
      ];

      // 1. Category
      if (category) {
         const cat = await Category.findOne({ where: { slug: category } });
         if (cat) where.categoryId = cat.id;
      }

      if (search) {
         const searchLower = search.toLowerCase();
         where[Op.or] = [
            Sequelize.where(
               Sequelize.fn("LOWER", Sequelize.col("Product.title")),
               "LIKE",
               `%${searchLower}%`
            ),
            Sequelize.where(
               Sequelize.fn("LOWER", Sequelize.col("Product.brand")),
               "LIKE",
               `%${searchLower}%`
            ),
         ];
         // // Tag search – separate join (required: false)
         // include.push({
         //    model: ProductTag,
         //    where: Sequelize.where(
         //       Sequelize.fn("LOWER", Sequelize.col("productTags.tag")),
         //       "LIKE",
         //       `%${searchLower}%`
         //    ),
         //    required: false,
         //    attributes: [],
         // });
      }

      // 3. Price
      if (minPrice || maxPrice) {
         where.price = {};
         if (minPrice) where.price[Op.gte] = Number(minPrice);
         if (maxPrice) where.price[Op.lte] = Number(maxPrice);
      }

      // 4. Brands
      if (brands) {
         const brandArray = brands.split(",").map((b) => b.trim());
         where.brand = { [Op.in]: brandArray };
      }

      // 5. Sizes
      if (sizes) {
         const sizeArray = sizes.split(",").map((s) => s.trim().toUpperCase());
         include.push({
            model: ProductSize,
            where: { size: { [Op.in]: sizeArray } },
            required: true,
            attributes: [],
         });
      }

      // 6. In stock
      if (inStockOnly === "true") {
         where.stock = { [Op.gt]: 0 };
      }

      // 6.5 Status filter
      if (status && (status === 'active' || status === 'inactive')) {
         where.status = status;
      }

      // 7. Sort
      let order = [["order", "ASC"], ["createdAt", "DESC"]];
      switch (sort) {
         case "price-asc":
            order = [["price", "ASC"]];
            break;
         case "price-desc":
            order = [["price", "DESC"]];
            break;
         case "rating":
            order = [["rating", "DESC"]];
            break;
         case "popular":
            order = [["reviewCount", "DESC"]];
            break;
         default:
            order = [["order", "ASC"], ["createdAt", "DESC"]];
      }

      // Final query
      const { rows, count } = await Product.findAndCountAll({
         where,
         include,
         limit: limitNum,
         offset,
         order,
         distinct: true,
      });

      const formattedProducts = rows.map((product) => ({
         id: product.id,
         name: product.title,
         brand: product.brand || "Generic",
         price: product.price,
         originalPrice: product.originalPrice,
         inStock: product.stock > 0,
         stock: product?.stock,
         rating: product.rating || 0,
         sku: product.sku,
         slug: product.slug,
         status: product.status,
         reviewCount: product.reviewCount || 0,
         viewCount: product.viewCount || 0,
         createdAt: product.createdAt,
         buyingPrice: product.buyingPrice,
         totalProfit: product.totalProfit,
         category: product.category?.slug,
         subCategory: product.subCategory?.slug,
         sizes:
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) || [],
         colors: product.productColors || [],
         tags: product.productTags?.map((t) => t.tag) || [],
         images: product.productImages?.map((img) => ({
            id: img.id,
            url: img.url,
            order: img.order,
         })) || [],
      }));

      res.status(200).json({
         data: formattedProducts,
         pagination: {
            total: count,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(count / limitNum),
         },
      });
   } catch (error) {
      console.error("Get Products Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   GET PUBLIC PRODUCTS (Active Only)
====================================================== */
exports.getPublicProducts = async (req, res) => {
   try {
      const {
         category,
         search,
         minPrice,
         maxPrice,
         brands,
         sizes,
         inStockOnly,
         sort,
         page = "0",
         limit = "10",
      } = req.query;

      const pageNum = parseInt(page);
      const limitNum = parseInt(limit);
      const offset = pageNum * limitNum;

      const { Op } = require("sequelize");
      const where = { status: 'active' }; // Only active products for public
      const include = [
         { model: Category, as: "category", attributes: ["id", "name", "slug"] },
         { model: SubCategory, as: "subCategory", attributes: ["id", "name", "slug"] },
         { model: ProductImage, as: "productImages", attributes: ["id", "url", "order"], separate: true, order: [["order", "ASC"]] },
         {
            model: ProductColor,
            as: "productColors",
            attributes: ["id", "color", "hex"],
         },
         { model: ProductSize, as: "productSizes", attributes: ["id", "size", "quantity"] },
         { model: ProductTag, as: "productTags", attributes: ["id", "tag"] },
      ];

      // 1. Category
      if (category) {
         const cat = await Category.findOne({ where: { slug: category } });
         if (cat) where.categoryId = cat.id;
      }

      if (search) {
         const searchLower = search.toLowerCase();
         where[Op.or] = [
            Sequelize.where(
               Sequelize.fn("LOWER", Sequelize.col("Product.title")),
               "LIKE",
               `%${searchLower}%`
            ),
            Sequelize.where(
               Sequelize.fn("LOWER", Sequelize.col("Product.brand")),
               "LIKE",
               `%${searchLower}%`
            ),
         ];
      }

      // 3. Price
      if (minPrice || maxPrice) {
         where.price = {};
         if (minPrice) where.price[Op.gte] = Number(minPrice);
         if (maxPrice) where.price[Op.lte] = Number(maxPrice);
      }

      // 4. Brands
      if (brands) {
         const brandArray = brands.split(",").map((b) => b.trim());
         where.brand = { [Op.in]: brandArray };
      }

      // 5. Sizes
      if (sizes) {
         const sizeArray = sizes.split(",").map((s) => s.trim().toUpperCase());
         include.push({
            model: ProductSize,
            where: { size: { [Op.in]: sizeArray } },
            required: true,
            attributes: [],
         });
      }

      // 6. In stock
      if (inStockOnly === "true") {
         where.stock = { [Op.gt]: 0 };
      }

      // 7. Sort
      let order = [["order", "ASC"], ["createdAt", "DESC"]];
      switch (sort) {
         case "price-asc":
            order = [["price", "ASC"]];
            break;
         case "price-desc":
            order = [["price", "DESC"]];
            break;
         case "rating":
            order = [["rating", "DESC"]];
            break;
         case "popular":
            order = [["reviewCount", "DESC"]];
            break;
         default:
            order = [["order", "ASC"], ["createdAt", "DESC"]];
      }

      // Final query
      const { rows, count } = await Product.findAndCountAll({
         where,
         include,
         limit: limitNum,
         offset,
         order,
         distinct: true,
      });

      const formattedProducts = rows.map((product) => ({
         id: product.id,
         name: product.title,
         brand: product.brand || "Generic",
         price: product.price,
         originalPrice: product.originalPrice,
         inStock: product.stock > 0,
         stock: product?.stock,
         rating: product.rating || 0,
         sku: product.sku,
         slug: product.slug,
         reviewCount: product.reviewCount || 0,
         viewCount: product.viewCount || 0,
         createdAt: product.createdAt,
         category: product.category?.slug,
         subCategory: product.subCategory?.slug,
         sizes:
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) || [],
         colors: product.productColors || [],
         tags: product.productTags?.map((t) => t.tag) || [],
         images: product.productImages?.map((img) => ({
            id: img.id,
            url: img.url,
            order: img.order,
         })) || [],
      }));

      res.status(200).json({
         data: formattedProducts,
         pagination: {
            total: count,
            page: pageNum,
            limit: limitNum,
            totalPages: Math.ceil(count / limitNum),
         },
      });
   } catch (error) {
      console.error("Get Public Products Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};


/* ======================================================
   GET SINGLE PRODUCT
====================================================== */
exports.getProductById = async (req, res) => {
   try {
      const product = await Product.findByPk(req.params.id, {
         include: [
            { model: Category, as: "category" },
            { model: SubCategory, as: "subCategory" },
            { model: ProductImage, as: "productImages", separate: true, order: [["order", "ASC"]] },
            { model: ProductColor, as: "productColors" },
            { model: ProductSize, as: "productSizes" },
            { model: ProductTag, as: "productTags" },
         ],
      });

      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      // Increment View Count
      await product.increment("viewCount");

      const formattedProduct = {
         id: product.id,
         name: product.title,
         brand: product.brand || "Generic",
         price: product.price,
         originalPrice: product.originalPrice,
         inStock: product.stock > 0,
         stock: product?.stock,
         slug: product.slug,
         status: product.status,
         rating: product.rating || 0,
         description: product.description,
         reviewCount: product.reviewCount || 0,
         viewCount: product.viewCount || 0,
         createdAt: product.createdAt,
         sku: product.sku,
         buyingPrice: product.buyingPrice,
         totalProfit: product.totalProfit,
         categoryId: product.categoryId || product.category?.id,
         subCategoryId: product.subCategoryId || product.subCategory?.id,
         category: product.category ? {
            id: product.category.id,
            name: product.category.name,
            slug: product.category.slug
         } : null,
         subCategory: product.subCategory ? {
            id: product.subCategory.id,
            name: product.subCategory.name,
            slug: product.subCategory.slug
         } : null,
         sizes:
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) || [],
         colors: product.productColors || [],
         tags: product.productTags?.map((t) => t.tag) || [],
         images:
            product.productImages?.map((img) => ({
               id: img.id,
               url: img.url,
               order: img.order,
            })) || [],
      };

      res.status(200).json(formattedProduct);
   } catch (error) {
      console.error("Get Product Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

// get product by product code
exports.getProductByProductCode = async (req, res) => {
   try {
      const { productCode } = req.params;

      if (!productCode) {
         return res.status(400).json({ error: "Product code is required" });
      }

      const product = await Product.findOne({
         where: { productCode },
         include: [
            { model: Category, as: "category" },
            { model: SubCategory, as: "subCategory" },
            { model: ProductImage, as: "productImages" },
            { model: ProductColor, as: "productColors" },
            { model: ProductSize, as: "productSizes" },
            { model: ProductTag, as: "productTags" },
         ],
      });

      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      // Increment View Count
      await product.increment("viewCount");

      const formattedProduct = {
         id: product.id,
         productCode: product.productCode,
         name: product.title,
         slug: product.slug,
         brand: product.brand || "Generic",
         description: product.description,
         price: product.price,
         originalPrice: product.originalPrice,
         inStock: product.stock > 0,
         stock: product?.stock,
         rating: product.rating || 0,
         sku: product.sku,
         reviewCount: product.reviewCount || 0,
         viewCount: product.viewCount || 0,
         createdAt: product.createdAt,
         buyingPrice: product.buyingPrice,
         category: product.category?.name,
         subCategory: product.subCategory?.slug,
         sizes:
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) || [],
         colors: product.productColors || [],
         tags: product.productTags?.map((t) => t.tag) || [],
         images: product.productImages?.map((img) => ({
            id: img.id,
            url: img.url,
            order: img.order,
         })) || [],
      };

      res.status(200).json(formattedProduct);
   } catch (error) {
      console.error("Get Product by Code Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};
// get product by product slug
exports.getProductByProductSlug = async (req, res) => {
   try {
      const { slug } = req.params;

      if (!slug) {
         return res.status(400).json({ error: "Product code is required" });
      }

      const product = await Product.findOne({
         where: { slug },
         include: [
            { model: Category, as: "category" },
            { model: SubCategory, as: "subCategory" },
            { model: ProductImage, as: "productImages" },
            { model: ProductColor, as: "productColors" },
            { model: ProductSize, as: "productSizes" },
            { model: ProductTag, as: "productTags" },
         ],
      });

      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      // Increment View Count
      await product.increment("viewCount");

      const formattedProduct = {
         id: product.id,
         productCode: product.productCode,
         name: product.title,
         slug: product.slug,
         brand: product.brand || "Generic",
         description: product.description,
         price: product.price,
         originalPrice: product.originalPrice,
         sku: product.sku,
         inStock: product.stock > 0,
         stock: product?.stock,
         rating: product.rating || 0,
         reviewCount: product.reviewCount || 0,
         viewCount: product.viewCount || 0,
         createdAt: product.createdAt,
         buyingPrice: product.buyingPrice,
         category: product.category?.name,
         subCategory: product.subCategory?.slug,
         sizes:
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) || [],
         colors: product.productColors || [],
         tags: product.productTags?.map((t) => t.tag) || [],
         images: product.productImages?.map((img) => ({
            id: img.id,
            url: img.url,
            order: img.order,
         })) || [],
      };

      res.status(200).json(formattedProduct);
   } catch (error) {
      console.error("Get Product by Code Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   UPDATE PRODUCT
====================================================== */
exports.updateProduct = async (req, res) => {
   try {
      const product = await Product.findByPk(req.params.id);
      if (!product) return res.status(404).json({ error: "Product not found" });

      let content = {};
      if (req.body.content) {
         content = JSON.parse(req.body.content);
      }

      const {
         title,
         description,
         price,
         originalPrice,
         stock,
         brand,
         categoryId,
         subCategoryId,
         colors,
         sizes,
         sku,
         slug,
         tags,
         existingImages,
         buyingPrice,
         status,
      } = content;

      const updateData = {};
      if (title) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (price !== undefined) updateData.price = price;
      if (originalPrice !== undefined) updateData.originalPrice = originalPrice;
      if (stock !== undefined) updateData.stock = stock;
      if (sku !== undefined) updateData.sku = sku;
      if (slug !== undefined) updateData.slug = slug;
      if (categoryId) updateData.categoryId = categoryId;
      if (brand !== undefined) updateData.brand = brand;
      if (status) updateData.status = status;

      // Handle optional SubCategory
      if (subCategoryId !== undefined) {
         if (subCategoryId === "" || subCategoryId === null || subCategoryId === "null") {
            updateData.subCategoryId = null;
         } else {
            const sub = await SubCategory.findByPk(subCategoryId);
            if (!sub) {
               console.warn(`SubCategory with ID ${subCategoryId} not found during update. Setting to null.`);
               updateData.subCategoryId = null;
            } else {
               updateData.subCategoryId = subCategoryId;
            }
         }
      }

      if (buyingPrice !== undefined) updateData.buyingPrice = buyingPrice;
      if (status) updateData.status = status;

      await product.update(updateData);

      /* ---------- REPLACE COLORS ---------- */
      if (colors) {
         await ProductColor.destroy({ where: { productId: product.id } });
         await ProductColor.bulkCreate(
            colors.map((c) => ({ productId: product.id, color: c?.color, hex: c?.hex }))
         );
      }

      /* ---------- REPLACE SIZES ---------- */
      if (sizes) {
         // Remove old sizes
         await ProductSize.destroy({ where: { productId: product.id } });

         let totalStock = 0;

         if (sizes.length) {
            // sizes is array of objects: [{ size: "S", quantity: 10 }]
            const productSizes = sizes.map((s) => ({
               productId: product.id,
               size: s.size,
               quantity: s.quantity ?? 0,
            }));

            await ProductSize.bulkCreate(productSizes);

            // Update total stock
            totalStock = productSizes.reduce((sum, s) => sum + s.quantity, 0);
         } else {
            totalStock = stock ?? 0;
         }

         product.stock = totalStock;
         await product.save();
      }

      /* ---------- REPLACE TAGS ---------- */
      if (tags) {
         await ProductTag.destroy({ where: { productId: product.id } });
         await ProductTag.bulkCreate(tags.map((t) => ({ productId: product.id, tag: t })));
      }

      /* ---------- HANDLE IMAGES ---------- */
      if (Array.isArray(existingImages)) {
         const existingUrls = existingImages.map((img) =>
            typeof img === "string" ? img : img.url
         );
         // Keep only images that are in existingUrls list
         await ProductImage.destroy({
            where: {
               productId: product.id,
               url: { [Op.notIn]: existingUrls },
            },
         });
      }

      if (req.files?.length) {
         // Get the highest current order
         const lastImage = await ProductImage.findOne({
            where: { productId: product.id },
            order: [["order", "DESC"]],
         });
         let startOrder = lastImage ? lastImage.order + 1 : 0;

         await ProductImage.bulkCreate(
            req.files.map((file, idx) => ({
               productId: product.id,
               url: getFilePath(file),
               order: startOrder + idx,
            }))
         );
      }

      const updatedProduct = await Product.findByPk(product.id, {
         include: [
            { model: Category, as: "category" },
            { model: SubCategory, as: "subCategory" },
            { model: ProductImage, as: "productImages", separate: true, order: [['order', 'ASC']] },
            { model: ProductColor, as: "productColors" },
            { model: ProductSize, as: "productSizes" },
            { model: ProductTag, as: "productTags" },
         ],
      });

      res.status(200).json({
         message: "Product updated successfully",
         data: updatedProduct,
      });
   } catch (error) {
      console.error("Update Product Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   REORDER IMAGES
====================================================== */
exports.reorderProductImages = async (req, res) => {
   try {
      const { images } = req.body; // Array of { id: number, order: number }
      const { id: productId } = req.params;

      if (!Array.isArray(images)) {
         return res.status(400).json({ error: "Invalid images data" });
      }

      // Update each image order
      await Promise.all(
         images.map((img) =>
            ProductImage.update(
               { order: img.order },
               { where: { id: img.id, productId } }
            )
         )
      );

      res.status(200).json({ message: "Images reordered successfully" });
   } catch (error) {
      console.error("Reorder Images Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   DELETE PRODUCT
====================================================== */
exports.deleteProduct = async (req, res) => {
   try {
      const { id } = req.params;
      const product = await Product.findByPk(id);
      if (!product) return res.status(404).json({ error: "Product not found" });

      // FORCE DELETE: Remove from orders first
      await OrderItem.destroy({ where: { productId: id } });

      await product.destroy();
      res.status(200).json({ message: "Product deleted successfully" });
   } catch (error) {
      console.error("Delete Product Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   UPDATE STOCK / STATUS
====================================================== */
exports.updateProductStock = async (req, res) => {
   try {
      const { stock, sizes } = req.body;
      // sizes = [{ size: "S", quantity: 10 }, { size: "M", quantity: 5 }]

      const product = await Product.findByPk(req.params.id, {
         include: [{ model: ProductSize, as: "productSizes" }],
      });

      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      let totalStock = 0;

      // Case 1: Updating stock with sizes
      if (sizes && Array.isArray(sizes) && sizes.length > 0) {
         // Remove old sizes
         await ProductSize.destroy({ where: { productId: product.id } });

         // Add new sizes
         const newSizes = sizes.map((s) => ({
            productId: product.id,
            size: s.size,
            quantity: s.quantity ?? 0,
         }));

         await ProductSize.bulkCreate(newSizes);

         // Calculate total stock
         totalStock = newSizes.reduce((sum, s) => sum + s.quantity, 0);
      }
      // Case 2: Updating simple stock (no sizes)
      else if (stock !== undefined) {
         totalStock = Number(stock);
      }
      // Case 3: Neither stock nor sizes provided
      else {
         return res.status(400).json({ error: "Please provide stock or sizes to update" });
      }

      // Update product's total stock
      product.stock = totalStock;
      await product.save();

      res.status(200).json({
         message: "Stock updated successfully",
         stock: product.stock,
         sizes:
            sizes ||
            product.productSizes?.map((s) => ({
               size: s.size,
               quantity: s.quantity,
            })) ||
            [],
      });
   } catch (error) {
      console.error("Update Stock Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   UPDATE PRODUCT STATUS
====================================================== */
exports.updateProductStatus = async (req, res) => {
   try {
      const { status } = req.body;

      if (!status || (status !== 'active' && status !== 'inactive')) {
         return res.status(400).json({ error: "Valid status is required (active or inactive)" });
      }

      const product = await Product.findByPk(req.params.id);

      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      product.status = status;
      await product.save();

      res.status(200).json({
         message: "Product status updated successfully",
         status: product.status,
      });
   } catch (error) {
      console.error("Update Status Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   GET RELATED PRODUCTS (Same Category - Latest 8)
====================================================== */
exports.getRelatedProducts = async (req, res) => {
   try {
      const productId = req.params.id;

      // Get current product
      const product = await Product.findByPk(productId);
      if (!product) {
         return res.status(404).json({ error: "Product not found" });
      }

      const relatedProducts = await Product.findAll({
         where: {
            categoryId: product.categoryId,
            id: { [Op.ne]: productId }, // exclude current product
         },
         include: [
            { model: ProductImage, as: "productImages", attributes: ["url"] },
            { model: ProductColor, as: "productColors", attributes: ["id", "color", "hex"] },
            { model: ProductSize, as: "productSizes", attributes: ["id", "size", "quantity"] },
            { model: ProductTag, as: "productTags", attributes: ["id", "tag"] },
         ],
         order: [["createdAt", "DESC"]],
         limit: 8,
      });

      const formattedProducts = relatedProducts.map((p) => ({
         id: p.id,
         name: p.title,
         brand: p.brand || "Generic",
         price: p.price,
         slug: p.slug,
         originalPrice: p.originalPrice,
         inStock: p.stock > 0,
         stock: p.stock,
         productCode: p.productCode,
         sku: p.sku,
         buyingPrice: p.buyingPrice,
         rating: p.rating || 0,
         reviewCount: p.reviewCount || 0,
         images: p.productImages?.map((img) => img.url) || [],
         colors: p.productColors || [],
         sizes: p.productSizes?.map((s) => s.size) || [],
         tags: p.productTags?.map((t) => t.tag) || [],
      }));

      res.status(200).json({
         data: formattedProducts,
      });
   } catch (error) {
      console.error("Get Related Products Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   GET INVENTORY STATS
====================================================== */
exports.getInventoryStats = async (req, res) => {
   try {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      // 1. Inventory Stats (Current snapshot)
      const productStats = await Product.findAll({
         attributes: [
            [Sequelize.fn("SUM", Sequelize.literal("stock * buyingPrice")), "inventoryValue"],
            [Sequelize.fn("COUNT", Sequelize.col("id")), "totalProducts"],
            [
               Sequelize.fn("SUM", Sequelize.literal("CASE WHEN stock <= 10 THEN 1 ELSE 0 END")),
               "lowStockCount",
            ],
         ],
         raw: true,
      });

      // 2. Lifetime Sales Stats (Delivered only)
      const lifetimeStats = await Order.findAll({
         attributes: [
            [Sequelize.fn("SUM", Sequelize.col("profit")), "totalProfit"],
            [Sequelize.fn("SUM", Sequelize.col("total")), "totalRevenue"],
            [Sequelize.fn("SUM", Sequelize.col("shipping")), "totalShipping"],
         ],
         where: { status: "delivered" },
         raw: true,
      });

      // 3. Today's Sales Stats (Delivered today)
      const todayStats = await Order.findAll({
         attributes: [
            [Sequelize.fn("SUM", Sequelize.col("profit")), "todayProfit"],
            [Sequelize.fn("SUM", Sequelize.col("total")), "todayRevenue"],
            [Sequelize.fn("SUM", Sequelize.col("shipping")), "todayShipping"],
         ],
         where: {
            status: "delivered",
            updatedAt: { [Op.gte]: startOfDay },
         },
         raw: true,
      });

      const pData = productStats[0] || {};
      const lData = lifetimeStats[0] || {};
      const tData = todayStats[0] || {};

      const totalInventoryValue = parseFloat(pData.inventoryValue || 0);

      const totalProfit = parseFloat(lData.totalProfit || 0);
      const totalRevenue = parseFloat(lData.totalRevenue || 0);
      // Cost of Goods Sold + Shipping (calculated as Revenue - Profit)
      const totalSoldCost = totalRevenue - totalProfit;

      const todayProfit = parseFloat(tData.todayProfit || 0);
      const todayRevenue = parseFloat(tData.todayRevenue || 0);
      const todaySoldCost = todayRevenue - todayProfit;

      res.status(200).json({
         totalProducts: parseInt(pData.totalProducts || 0),
         lowStockCount: parseInt(pData.lowStockCount || 0),

         // Inventory Value (Asset)
         totalInventoryValue,

         // Lifetime Sales Stats
         totalProfit,
         totalRevenue,
         totalSoldCost,

         // Today's Stats
         todayProfit,
         todayRevenue,
         todaySoldCost
      });
   } catch (error) {
      console.error("Get Inventory Stats Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};

/* ======================================================
   REORDER PRODUCTS
====================================================== */
exports.reorderProducts = async (req, res) => {
   try {
      const { products } = req.body;

      if (!products || !Array.isArray(products) || products.length === 0) {
         return res.status(400).json({ error: "Products array is required" });
      }

      // Validate each product has id and order
      for (const item of products) {
         if (!item.id || item.order === undefined) {
            return res.status(400).json({
               error: "Each product must have an id and order field"
            });
         }
      }

      // Update each product's order
      await Promise.all(
         products.map((item) =>
            Product.update({ order: item.order }, { where: { id: item.id } })
         )
      );

      res.status(200).json({
         status: true,
         message: "Products reordered successfully",
      });
   } catch (error) {
      console.error("Reorder Products Error:", error);
      res.status(500).json({ error: "Internal server error" });
   }
};
