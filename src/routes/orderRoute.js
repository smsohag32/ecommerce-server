const express = require("express");
const orderRoute = express.Router();
const {
   createOrder,
   getAllOrders,
   getUserOrders,
   getOrderById,
   updateOrderStatus,
} = require("../controllers/orderController");

orderRoute.post("/order", createOrder);

orderRoute.get("/orders", getAllOrders);

// GET ORDERS FOR A SPECIFIC USER
orderRoute.get("/orders/user/:userId", getUserOrders);

// GET SINGLE ORDER BY ID
orderRoute.get("/orders/:orderId", getOrderById);

orderRoute.patch("/orders/:orderId/status", updateOrderStatus);

module.exports = orderRoute;
