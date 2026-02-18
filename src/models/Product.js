const { DataTypes, Op } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Category = require("./Category");
const SubCategory = require("./SubCategory");
const crypto = require("crypto");

const Product = sequelize.define(
   "Product",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
         allowNull: false,
      },
      productCode: {
         type: DataTypes.STRING,
         unique: true,
         allowNull: false,
      },
      slug: {
         type: DataTypes.STRING,
         allowNull: false,
         unique: true,
      },
      sku: {
         type: DataTypes.STRING,
         allowNull: false,
         unique: true,
      },

      title: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      brand: {
         type: DataTypes.STRING,
         allowNull: true,
         defaultValue: null,
      },
      description: {
         type: DataTypes.TEXT,
         allowNull: true,
      },
      price: {
         type: DataTypes.FLOAT,
         allowNull: false,
      },
      originalPrice: {
         type: DataTypes.FLOAT,
         defaultValue: 0,
      },
      stock: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
      },
      rating: {
         type: DataTypes.FLOAT,
         defaultValue: 0,
      },
      reviewCount: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
      },
      viewCount: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
      },
      buyingPrice: {
         type: DataTypes.FLOAT,
         defaultValue: 0,
      },
      totalProfit: {
         type: DataTypes.FLOAT,
         defaultValue: 0,
      },
      status: {
         type: DataTypes.ENUM('active', 'inactive'),
         defaultValue: 'active',
         allowNull: false,
      },
      order: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
         allowNull: false,
         comment: 'Display order for product list sorting',
      },
   },
   {
      timestamps: true,
      tableName: "products",

      hooks: {
         beforeValidate: async (product) => {
            // Auto-generate productCode if not set
            if (!product.productCode) {
               product.productCode = `PRD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
            }

            if (!product.sku) {
               // SKU pattern: PRD-{random4}-{first3title}
               const titlePart = product.title
                  ? product.title.trim().substring(0, 3).toUpperCase()
                  : "XXX";
               const randomPart = crypto.randomBytes(2).toString("hex").toUpperCase();
               product.sku = `${product.productCode}-${titlePart}-${randomPart}`;
            }

            if (product.slug) {
               let originalSlug = product.slug.trim().toLowerCase().replace(/\s+/g, "-");
               let slug = originalSlug;
               let counter = 1;

               // Check for existing slug in DB, excluding the current record we are updating
               while (
                  await Product.findOne({
                     where: {
                        slug,
                        id: { [Op.ne]: product.id || -1 }
                     },
                     attributes: ["id"],
                     raw: true,
                  })
               ) {
                  // Append a short random string
                  const randomStr = crypto.randomBytes(2).toString("hex");
                  slug = `${originalSlug}-${randomStr}`;
                  counter++;
                  if (counter > 5) break; // safety break
               }

               product.slug = slug;
            }
         },
      },
   }
);

// RELATIONS
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });

Product.belongsTo(SubCategory, { foreignKey: "subCategoryId", as: "subCategory" });
SubCategory.hasMany(Product, { foreignKey: "subCategoryId", as: "products" });

module.exports = Product;
