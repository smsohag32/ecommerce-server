const {
   Order,
   OrderItem,
   Product,
   Address,
   User,
   ProductImage,
   ProductSize,
   Store,
} = require("../models");
const { Op, fn, col } = require("sequelize");
const { sequelize } = require("../config/connectDb");
const sendEmail = require("../utils/emailUtility");
const generateInvoiceHtml = require("../utils/invoiceTemplate");

// CREATE ORDER (Logged-in or Guest)
const createOrder = async (req, res) => {
   const t = await sequelize.transaction();
   try {
      const {
         userId,
         items,
         shippingAddress,
         billingAddress,
         paymentMethod,
         shippingCharge,
         paidAmount,
      } = req.body;

      // Validate items
      if (!items || items.length === 0) {
         await t.rollback();
         return res.status(400).json({ message: "Order must contain at least one item." });
      }

      // Create or find user
      let user = null;
      if (userId) {
         user = await User.findByPk(userId, { transaction: t });
         if (!user) {
            await t.rollback();
            return res.status(404).json({ message: "User not found." });
         }
      }

      // Create Addresses
      const shipping = await Address.create(
         {
            ...shippingAddress,
            type: "shipping",
            userId: user?.id || null,
         },
         { transaction: t }
      );

      let billing = null;
      if (billingAddress) {
         billing = await Address.create(
            {
               ...billingAddress,
               type: "billing",
               userId: user?.id || null,
            },
            { transaction: t }
         );
      } else {
         billing = shipping;
      }

      // Calculate totals and Reduce Stock
      let subtotal = 0;
      const orderItemsToCreate = [];

      for (const item of items) {
         const product = await Product.findByPk(item.productId, { transaction: t });
         if (!product) {
            continue;
         }

         // Check if sufficient stock exists (Optional but recommended)
         if (product.stock < item.quantity) {
            throw new Error(`Insufficient stock for product: ${product.title}`);
         }

         // Handle Size Reduction
         if (item.size) {
            const productSize = await ProductSize.findOne({
               where: { productId: item.productId, size: item.size },
               transaction: t,
            });

            if (productSize) {
               if (productSize.quantity < item.quantity) {
                  throw new Error(
                     `Insufficient stock for size ${item.size} of product ${product.title}`
                  );
               }
               await productSize.decrement("quantity", { by: item.quantity, transaction: t });
            }
         }

         // Overall product stock reduction
         await product.decrement("stock", { by: item.quantity, transaction: t });

         const price = product.price;
         subtotal += price * item.quantity;

         orderItemsToCreate.push({
            productId: product.id,
            quantity: item.quantity,
            price,
            buyingPrice: product.buyingPrice || 0,
            size: item.size,
            color: item.color,
         });
      }

      const shippingFee = shippingCharge || 0;
      const total = subtotal + shippingFee;
      const paid = paidAmount || 0;
      const due = total - paid;

      // Create order
      const order = await Order.create(
         {
            userId: user?.id || null,
            status: "pending",
            subtotal,
            shipping: shippingFee,
            total,
            paidAmount: paid,
            dueAmount: due,
            shippingAddressId: shipping.id,
            billingAddressId: billing.id,
            paymentMethod,
         },
         { transaction: t }
      );

      // Create OrderItems
      for (const itemData of orderItemsToCreate) {
         await OrderItem.create({ ...itemData, orderId: order.id }, { transaction: t });
      }

      await t.commit();

      const createdOrder = await Order.findByPk(order.id, {
         include: [
            { model: OrderItem, as: "items", include: [{ model: Product, as: "product" }] },
            { model: Address, as: "shippingAddress" },
            { model: Address, as: "billingAddress" },
            { model: User, as: "user" },
         ],
      });

      res.status(201).json({ message: "Order created successfully", order: createdOrder });

      // Send Email Notification if email is provided
      const store = await Store.findOne();
      const invoiceData = generateInvoiceHtml(createdOrder, store);

      if (shippingAddress.email) {
         try {
            await sendEmail({
               email: shippingAddress.email,
               subject: `Order Confirmation - #${createdOrder.orderNumber}`,
               html: invoiceData.html,
               attachments: invoiceData.attachments,
            });
         } catch (emailError) {
            console.error("Failed to send order confirmation email:", emailError);
         }
      }

      // Notify Admin
      try {
         await sendEmail({
            email: "info@zbazarbd.com",
            subject: `New Order Received - #${createdOrder.orderNumber}`,
            html: invoiceData.html,
            attachments: invoiceData.attachments,
         });
      } catch (adminEmailError) {
         console.error("Failed to send admin order notification:", adminEmailError);
      }
   } catch (error) {
      if (t) await t.rollback();
      console.error(error);
      res.status(500).json({ message: "Server error", error: error.message });
   }
};

const getAllOrders = async (req, res) => {
   try {
      let { page = 0, limit = 10, query = "", status } = req.query;

      page = parseInt(page);
      limit = parseInt(limit);
      const offset = page * limit;

      // Build where clause for orders
      const where = {};
      if (status) {
         where.status = status;
      }

      if (req.query.startDate && req.query.endDate) {
         where.createdAt = {
            [Op.between]: [new Date(req.query.startDate), new Date(req.query.endDate)],
         };
      }

      // Include clause with optional query
      const include = [
         {
            model: OrderItem,
            as: "items",
            include: [
               {
                  model: Product,
                  as: "product",
                  where: query ? { name: { [Op.like]: `%${query}%` } } : undefined,
                  required: query ? true : false,
                  include: [{ model: ProductImage, as: "productImages", attributes: ["url"] }],
               },
            ],
         },
         { model: Address, as: "shippingAddress" },
         { model: Address, as: "billingAddress" },
         {
            model: User,
            as: "user",
            where: query ? { name: { [Op.like]: `%${query}%` } } : undefined,
            required: query ? true : false,
         },
      ];

      const { count, rows: orders } = await Order.findAndCountAll({
         where,
         include,
         order: [["createdAt", "DESC"]],
         limit,
         offset,
         distinct: true,
      });

      const totalPages = Math.ceil(count / limit);

      const statsRaw = await Order.findAll({
         attributes: ["status", [fn("COUNT", col("id")), "count"]],
         group: ["status"],
      });

      const stats = statsRaw.reduce(
         (acc, item) => {
            acc[item.status] = parseInt(item.get("count"), 10);
            return acc;
         },
         {
            pending: 0,
            processing: 0,
            shipped: 0,
            delivered: 0,
            cancelled: 0,
         }
      );

      res.json({
         page,
         totalPages,
         total: count,
         data: orders,
         stats,
      });
   } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error", error: error.message });
   }
};

const getUserOrders = async (req, res) => {
   try {
      const { userId } = req.params;
      const orders = await Order.findAll({
         where: { userId },
         include: [
            {
               model: OrderItem,
               as: "items",
               include: [
                  {
                     model: Product,
                     as: "product",
                     include: [{ model: ProductImage, as: "productImages", attributes: ["url"] }],
                  },
               ],
            },
            { model: Address, as: "shippingAddress" },
            { model: Address, as: "billingAddress" },
         ],
         order: [["createdAt", "DESC"]],
      });
      res.json(orders);
   } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
   }
};

// GET SINGLE ORDER
const getOrderById = async (req, res) => {
   try {
      const { orderId } = req.params;
      const order = await Order.findOne({
         where: { orderNumber: orderId },
         include: [
            {
               model: OrderItem,
               as: "items",
               include: [
                  {
                     model: Product,
                     as: "product",
                     include: [{ model: ProductImage, as: "productImages", attributes: ["url"] }],
                  },
               ],
            },
            { model: Address, as: "shippingAddress" },
            { model: Address, as: "billingAddress" },
            { model: User, as: "user" },
         ],
      });
      if (!order) return res.status(404).json({ message: "Order not found" });
      res.json(order);
   } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Server error" });
   }
};

// UPDATE ORDER STATUS
const updateOrderStatus = async (req, res) => {
   const t = await sequelize.transaction();
   let isCommitted = false;
   try {
      const { orderId } = req.params;
      const { status: newStatus } = req.body;

      const order = await Order.findByPk(orderId, {
         include: [
            { model: OrderItem, as: "items", include: [{ model: Product, as: "product" }] },
            { model: Address, as: "shippingAddress" },
            { model: Address, as: "billingAddress" },
            { model: User, as: "user" },
         ],
         transaction: t,
      });

      if (!order) {
         await t.rollback();
         return res.status(404).json({ message: "Order not found" });
      }

      const oldStatus = order.status;

      // Define status categories
      const isActive = (s) => ["pending", "processing", "shipped", "delivered"].includes(s);
      const isRestorationStatus = (s) => ["cancelled", "returned"].includes(s);

      // STOCK RESTORATION: Active -> Cancelled/Returned (Restore Stock)
      if (isActive(oldStatus) && isRestorationStatus(newStatus)) {
         for (const item of order.items) {
            // Restore Product stock
            const product = await Product.findByPk(item.productId, { transaction: t });
            if (product) {
               await product.increment("stock", { by: item.quantity, transaction: t });
            }

            // Restore ProductSize quantity
            if (item.size) {
               const productSize = await ProductSize.findOne({
                  where: { productId: item.productId, size: item.size },
                  transaction: t,
               });
               if (productSize) {
                  await productSize.increment("quantity", { by: item.quantity, transaction: t });
               }
            }
         }
      }
      // STOCK REDUCTION: Cancelled/Returned -> Active (Deduct Stock)
      else if (isRestorationStatus(oldStatus) && isActive(newStatus)) {
         for (const item of order.items) {
            const product = await Product.findByPk(item.productId, { transaction: t });
            if (!product) continue;

            if (product.stock < item.quantity) {
               throw new Error(`Insufficient stock for product: ${product.title}`);
            }

            if (item.size) {
               const productSize = await ProductSize.findOne({
                  where: { productId: item.productId, size: item.size },
                  transaction: t,
               });
               if (productSize) {
                  if (productSize.quantity < item.quantity) {
                     throw new Error(
                        `Insufficient stock for size ${item.size} of product ${product.title}`
                     );
                  }
                  await productSize.decrement("quantity", { by: item.quantity, transaction: t });
               }
            }
            await product.decrement("stock", { by: item.quantity, transaction: t });
         }
      }

      // PAYMENT UPDATE & PROFIT CALCULATION: Status -> Delivered (Mark as Paid & Calculate Profit)
      if (newStatus === "delivered") {
         order.paidAmount = order.total;
         order.dueAmount = 0;

         // Calculate Profit
         // Profit = Subtotal - (Sum of each item's buyingPrice * quantity)
         const totalCOGS = order.items.reduce((sum, item) => sum + (item.buyingPrice || 0) * item.quantity, 0);
         order.profit = order.subtotal - totalCOGS;

         // Update Per-Product Total Profit
         for (const item of order.items) {
            const product = await Product.findByPk(item.productId, { transaction: t });
            if (product) {
               const itemProfit = (item.price - (item.buyingPrice || 0)) * item.quantity;
               await product.increment("totalProfit", { by: itemProfit, transaction: t });
            }
         }
      }

      // HANDLE CANCELLATION / RETURN: Reset Financials & Revert Profit if needed
      if (isRestorationStatus(newStatus)) {
         order.paidAmount = 0;
         order.dueAmount = 0;
         order.profit = 0;

         // If previous status was 'delivered', we must revert the Total Profit added to Products
         if (oldStatus === "delivered") {
            for (const item of order.items) {
               const product = await Product.findByPk(item.productId, { transaction: t });
               if (product) {
                  const itemProfit = (item.price - (item.buyingPrice || 0)) * item.quantity;
                  // Decrement the profit that was previously added
                  await product.decrement("totalProfit", { by: itemProfit, transaction: t });
               }
            }
         }
      }

      order.status = newStatus;
      await order.save({ transaction: t });

      await t.commit();
      isCommitted = true;

      // Send Email Notifications (Async - Non-blocking)
      const store = await Store.findOne();
      const invoiceData = generateInvoiceHtml(order, store);

      // Notify Customer
      const customerEmail = order.shippingAddress?.email || order.user?.email;
      if (customerEmail) {
         sendEmail({
            email: customerEmail,
            subject: `Order Status Updated: ${newStatus.toUpperCase()} - #${order.orderNumber}`,
            html: invoiceData.html,
            attachments: invoiceData.attachments,
         }).catch((emailError) => {
            console.error("Failed to send customer status update email:", emailError);
         });
      }

      // Notify Admin
      sendEmail({
         email: "info@zbazarbd.com",
         subject: `Order #${order.orderNumber} Status Updated to ${newStatus.toUpperCase()}`,
         html: invoiceData.html,
         attachments: invoiceData.attachments,
      }).catch((adminEmailError) => {
         console.error("Failed to send admin status update notification:", adminEmailError);
      });

      res.json({ message: "Order status updated", order });
   } catch (error) {
      if (t && !isCommitted) await t.rollback();
      console.error(error);
      res.status(500).json({ message: "Server error", error: error.message });
   }
};

module.exports = { createOrder, getAllOrders, getUserOrders, getOrderById, updateOrderStatus };
