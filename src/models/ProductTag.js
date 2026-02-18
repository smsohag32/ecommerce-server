const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Product = require("./Product");

const ProductTag = sequelize.define(
   "ProductTag",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },
      tag: {
         type: DataTypes.STRING,
         allowNull: false,
      },
   },
   { timestamps: true, tableName: "producttags" }
);

Product.hasMany(ProductTag, { foreignKey: "productId", onDelete: "CASCADE", as: "productTags" });
ProductTag.belongsTo(Product, { foreignKey: "productId", as: "products" });

module.exports = ProductTag;
