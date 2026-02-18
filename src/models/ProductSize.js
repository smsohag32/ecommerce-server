const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Product = require("./Product");

const ProductSize = sequelize.define(
   "ProductSize",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },
      size: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      quantity: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
         allowNull: false,
      },
   },
   { timestamps: true, tableName: "productsizes" }
);

Product.hasMany(ProductSize, { foreignKey: "productId", onDelete: "CASCADE", as: "productSizes" });
ProductSize.belongsTo(Product, { foreignKey: "productId", as: "products" });

module.exports = ProductSize;
