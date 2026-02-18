const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/connectDb.js");
const User = require("./User.js");
const Address = require("./Address.js");

const Order = sequelize.define(
   "Order",
   {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      userId: { type: DataTypes.INTEGER, allowNull: true, references: { model: User, key: "id" } },
      orderNumber: { type: DataTypes.STRING },
      status: {
         type: DataTypes.ENUM(
            "pending",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "returned"
         ),
         defaultValue: "pending",
      },
      subtotal: { type: DataTypes.FLOAT, allowNull: false },
      shipping: { type: DataTypes.FLOAT, defaultValue: 0 },
      tax: { type: DataTypes.FLOAT, defaultValue: 0 },
      total: { type: DataTypes.FLOAT, allowNull: false },
      profit: { type: DataTypes.FLOAT, defaultValue: 0 },
      paymentMethod: { type: DataTypes.STRING, allowNull: false },
      paidAmount: { type: DataTypes.FLOAT, defaultValue: 0 },
      dueAmount: { type: DataTypes.FLOAT, defaultValue: 0 },
      trackingNumber: { type: DataTypes.STRING },
      estimatedDelivery: { type: DataTypes.DATE },
   },
   { timestamps: true, tableName: "orders" }
);

Order.beforeCreate((order) => {
   const date = new Date();
   const dateString = `${date.getFullYear()}${(date.getMonth() + 1)
      .toString()
      .padStart(2, "0")}${date.getDate().toString().padStart(2, "0")}`;
   const randomSuffix = Math.floor(1000 + Math.random() * 9000);
   order.orderNumber = `ORD-${dateString}-${randomSuffix}`;
   const randomTracking = Math.random().toString(36).substring(2, 12).toUpperCase();
   order.trackingNumber = `TRK-${randomTracking}`;
});

Order.belongsTo(User, { foreignKey: "userId", as: "user" });
User.hasMany(Order, { foreignKey: "userId" });

Order.belongsTo(Address, { as: "shippingAddress", foreignKey: "shippingAddressId" });
Order.belongsTo(Address, { as: "billingAddress", foreignKey: "billingAddressId" });

module.exports = Order;
