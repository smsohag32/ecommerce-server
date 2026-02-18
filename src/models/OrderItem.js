const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb.js");
const Order = require("./Order.js");
const Product = require("./Product.js");

const OrderItem = sequelize.define(
   "OrderItem",
   {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      orderId: {
         type: DataTypes.INTEGER,
         allowNull: false,
         references: { model: Order, key: "id" },
      },
      productId: {
         type: DataTypes.INTEGER,
         allowNull: false,
         references: { model: Product, key: "id" },
      },
      quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      price: { type: DataTypes.FLOAT, allowNull: false },
      buyingPrice: { type: DataTypes.FLOAT, defaultValue: 0 },
      size: { type: DataTypes.STRING },
      color: { type: DataTypes.STRING },
   },
   { timestamps: true, tableName: "orderitems" }
);

OrderItem.belongsTo(Order, { foreignKey: "orderId", as: "order" });
Order.hasMany(OrderItem, { foreignKey: "orderId", as: "items" });

OrderItem.belongsTo(Product, { foreignKey: "productId", as: "product" });
Product.hasMany(OrderItem, { foreignKey: "productId" });

module.exports = OrderItem;
