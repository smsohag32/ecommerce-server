const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Product = require("./Product");

const ProductColor = sequelize.define(
   "ProductColor",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },
      color: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      hex: {
         type: DataTypes.STRING,
         allowNull: false,
      },
   },
   { timestamps: true, tableName: "productcolors" }
);

Product.hasMany(ProductColor, {
   foreignKey: "productId",
   onDelete: "CASCADE",
   as: "productColors",
});
ProductColor.belongsTo(Product, { foreignKey: "productId", as: "products" });

module.exports = ProductColor;
