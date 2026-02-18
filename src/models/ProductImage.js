const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const Product = require("./Product");

const ProductImage = sequelize.define(
   "ProductImage",
   {
      id: {
         type: DataTypes.INTEGER,
         autoIncrement: true,
         primaryKey: true,
      },
      url: {
         type: DataTypes.STRING,
         allowNull: false,
      },
      order: {
         type: DataTypes.INTEGER,
         defaultValue: 0,
         allowNull: false,
      },
   },
   { timestamps: true, tableName: "productimages" }
);

Product.hasMany(ProductImage, {
   foreignKey: "productId",
   onDelete: "CASCADE",
   as: "productImages",
});

ProductImage.belongsTo(Product, { foreignKey: "productId", as: "products" });

module.exports = ProductImage;
