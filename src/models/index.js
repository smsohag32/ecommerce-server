const { sequelize } = require("../config/connectDb");

const User = require("./User.js");
const Role = require("./Role.js");
const Order = require("./Order.js");
const Address = require("./Address.js");
const OrderItem = require("./OrderItem.js");
const Category = require("./Category.js");
const SubCategory = require("./SubCategory.js");

const Product = require("./Product.js");
const ProductImage = require("./ProductImage.js");
const ProductColor = require("./ProductColor.js");
const ProductSize = require("./ProductSize.js");
const ProductTag = require("./ProductTag.js");
const Review = require("./Review.js");
const Store = require("./Store.js");
const HeroContent = require("./HeroContent.js");
const MarketingContent = require("./MarketingContent.js");
const Section = require("./Section.js");

const db = {
   sequelize,
   User,
   Role,
   Category,
   SubCategory,
   Product,
   ProductImage,
   ProductColor,
   ProductSize,
   ProductTag,
   Review,
   Order,
   Address,
   OrderItem,
   Store,
   HeroContent,
   MarketingContent,
   Section,
   init: async () => {
      try {
         // ⚠️ DISABLED: sync({ alter: true }) causes "Too many keys" error
         // It creates duplicate indexes every time the server restarts
         // Use migrations instead for schema changes
         await sequelize.sync();

         console.log("✅ Database connection established");
         console.log("ℹ️  Using migrations for schema management");
      } catch (error) {
         console.error("❌ Database initialization failed:", error.message);
      }
   },
};

module.exports = db;
