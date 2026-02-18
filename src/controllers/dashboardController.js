// src/controllers/dashboardController.js
const { Op, fn, col, literal } = require("sequelize");
const responseDto = require("../handllers/responseDto");
const { Order, OrderItem, Product, User, Address, ProductImage, Role } = require("../models");

/**
 * Get dashboard statistics
 */
const getDashboardStats = async (req, res) => {
   try {
      const customerRole = await Role.findOne({ where: { name: { [Op.or]: ["customer", "Customer"] } } });
      const customerRoleId = customerRole ? customerRole.id : null;

      const totalOrders = await Order.count();
      const totalProducts = await Product.count();
      const totalUsers = await User.count({ where: customerRoleId ? { role_id: customerRoleId } : {} });

      // Last 5 orders
      const recentOrders = await Order.findAll({
         limit: 5,
         order: [["createdAt", "DESC"]],
         include: [
            { model: User, attributes: ["name", "email"], as: "user" },
            { model: Address, as: "shippingAddress" },
         ],
      });

      // Revenue for this month
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);

      const monthlyStats = await Order.findAll({
         attributes: [
            [fn("SUM", col("subtotal")), "totalRevenue"],
            [fn("COUNT", col("id")), "orderCount"],
         ],
         where: { status: "delivered", createdAt: { [Op.gte]: startOfMonth, [Op.lt]: endOfMonth } },
         raw: true,
      });

      // Lifetime Net Profit (Delivered Orders)
      const lifetimeProfitStats = await Order.findAll({
         attributes: [
            [fn("SUM", col("profit")), "netProfit"],
            [fn("SUM", col("subtotal")), "totalRevenue"], // Lifetime Revenue for COGS calc
         ],
         where: { status: "delivered" },
         raw: true,
      });
      const totalNetProfit = parseFloat(lifetimeProfitStats[0]?.netProfit || 0);
      const totalLifetimeRevenue = parseFloat(lifetimeProfitStats[0]?.totalRevenue || 0);
      const totalSoldCost = totalLifetimeRevenue - totalNetProfit;

      // Inventory Value (Asset) - Added for Total Cost calc
      const productInventoryStats = await Product.findAll({
         attributes: [
            [fn("SUM", literal("stock * buyingPrice")), "inventoryValue"]
         ],
         raw: true,
      });
      const inventoryValue = parseFloat(productInventoryStats[0]?.inventoryValue || 0);

      // Total Overall Cost (Inventory + Sold COGS + Shipping)
      const totalOverallCost = inventoryValue + totalSoldCost;

      // Today's statistics
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);

      // Today's Sales (Orders Created Today)
      const todaysSales = await Order.count({
         where: { createdAt: { [Op.gte]: startOfToday, [Op.lte]: endOfToday } },
      });

      // Today's Revenue & Profit (Orders Delivered Today - Realized)
      const todaysRealizedStats = await Order.findAll({
         attributes: [
            [fn("SUM", col("subtotal")), "revenue"],
            [fn("SUM", col("profit")), "profit"],
         ],
         where: {
            status: "delivered",
            updatedAt: { [Op.gte]: startOfToday, [Op.lte]: endOfToday },
         },
         raw: true,
      });

      const todaysRevenue = todaysRealizedStats[0]?.revenue || 0;
      const todaysProfit = todaysRealizedStats[0]?.profit || 0;

      const stats = {
         totalRevenue: monthlyStats[0]?.totalRevenue || 0, // Monthly
         totalNetProfit,
         totalOverallCost, // New: Combined Cost
         totalOrders,
         totalProducts,
         totalUsers,
         recentOrders,
         monthlyOrderCount: monthlyStats[0]?.orderCount || 0,
         todaysSales,
         todaysRevenue,
         todaysProfit,
      };

      res.status(200).json(responseDto(true, "Dashboard statistics retrieved", stats));
   } catch (error) {
      console.error(error);
      res.status(500).json(responseDto(false, "Internal server error", null));
   }
};

/**
 * Sales Chart Data
 */
const getSalesChartData = async (req, res) => {
   try {
      const { period = "yearly" } = req.query;
      let salesData = [];

      if (period === "yearly") {
         // Group by month
         salesData = await Order.findAll({
            attributes: [
               [fn("MONTH", col("createdAt")), "month"],
               [fn("SUM", col("paidAmount")), "sales"],
               [fn("COUNT", col("id")), "orders"],
            ],
            where: {
               createdAt: {
                  [Op.gte]: new Date(new Date().getFullYear(), 0, 1),
                  [Op.lt]: new Date(new Date().getFullYear() + 1, 0, 1),
               },
            },
            group: [literal("MONTH(createdAt)")],
            order: [[literal("MONTH(createdAt)"), "ASC"]],
            raw: true,
         });
      } else {
         // Last 7 days, group by day
         salesData = await Order.findAll({
            attributes: [
               [fn("DAY", col("createdAt")), "day"],
               [fn("SUM", col("paidAmount")), "sales"],
               [fn("COUNT", col("id")), "orders"],
            ],
            where: {
               createdAt: {
                  [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
               },
            },
            group: [literal("DAY(createdAt)")],
            order: [[literal("DAY(createdAt)"), "ASC"]],
            raw: true,
         });
      }

      res.status(200).json(responseDto(true, "Sales chart data retrieved", salesData));
   } catch (error) {
      console.error(error);
      res.status(500).json(responseDto(false, "Internal server error", null));
   }
};

const getTopSellingProducts = async (req, res) => {
   try {
      // Step 1: Aggregate top selling products
      const topProductsAgg = await OrderItem.findAll({
         attributes: [
            "productId",
            [fn("SUM", col("quantity")), "totalSales"],
            [fn("SUM", literal("OrderItem.quantity * OrderItem.price")), "revenue"],
         ],
         include: [
            {
               model: Order,
               as: "order",
               attributes: [],
               where: { status: "delivered" },
            },
         ],
         group: ["productId"],
         order: [[literal("totalSales"), "DESC"]],
         limit: 5,
         raw: true,
      });

      const productIds = topProductsAgg.map((p) => p.productId);

      // Step 2: Fetch product info including first image
      const products = await Product.findAll({
         where: { id: productIds },
         attributes: ["id", "title"],
         include: [
            {
               model: ProductImage,
               as: "productImages",
               attributes: ["url"],
               limit: 1, // only first image
            },
         ],
      });

      // Step 3: Merge totals with product info
      const formattedProducts = topProductsAgg.map((p) => {
         const product = products.find((prod) => prod.id === p.productId);
         return {
            id: p.productId,
            title: product?.title,
            image: product?.productImages?.[0]?.url || "",
            totalSales: p.totalSales,
            revenue: p.revenue,
         };
      });

      res.status(200).json(responseDto(true, "Top selling products retrieved", formattedProducts));
   } catch (error) {
      console.error("Top Products Error:", error);
      res.status(500).json(responseDto(false, "Internal server error", null));
   }
};

/**
 * Get Top Customers by Revenue
 */
const getTopCustomers = async (req, res) => {
   try {
      const { year, month, period, limit: limitQuery } = req.query;
      const limit = parseInt(limitQuery) || 10;

      const customerRole = await Role.findOne({
         where: { name: { [Op.or]: ["customer", "Customer"] } },
      });
      const customerRoleId = customerRole ? customerRole.id : null;

      let dateFilter = {};
      if (period !== "all") {
         const currentYear = year || new Date().getFullYear();
         const currentMonth = month || new Date().getMonth() + 1;
         const startDate = new Date(currentYear, currentMonth - 1, 1);
         const endDate = new Date(currentYear, currentMonth, 1);
         dateFilter = {
            createdAt: { [Op.gte]: startDate, [Op.lt]: endDate },
         };
      }

      // First, get the aggregate spending grouped by phone/userId
      const topCustomers = await Order.findAll({
         attributes: [
            [literal("COALESCE(user.phone, shippingAddress.phone)"), "customerPhone"],
            [fn("MAX", col("Order.userId")), "mergedUserId"],
            [fn("SUM", col("Order.paidAmount")), "totalSpent"],
            [fn("COUNT", col("Order.id")), "orderCount"],
         ],
         include: [
            {
               model: User,
               as: "user",
               attributes: [],
               required: false,
            },
            {
               model: Address,
               as: "shippingAddress",
               attributes: [],
               required: false,
            },
         ],
         where: {
            status: { [Op.in]: ["delivered", "shipped", "processing"] },
            ...dateFilter,
            [Op.or]: [
               { userId: null },
               customerRoleId ? { "$user.role_id$": customerRoleId } : { userId: null },
            ],
         },
         group: [literal("COALESCE(user.phone, shippingAddress.phone)"), col("Order.userId")],
         order: [[literal("totalSpent"), "DESC"]],
         limit,
         raw: true,
      });

      // Now hydrate the user details for the top ranked groups
      const formattedCustomers = await Promise.all(
         topCustomers.map(async (cust) => {
            let userInfo = null;

            if (cust.mergedUserId) {
               userInfo = await User.findByPk(cust.mergedUserId, {
                  attributes: ["id", "name", "email", "image", "phone"],
               });
            }

            if (!userInfo && cust.customerPhone) {
               // Try to find a shipping address with this phone to get a name
               const address = await Address.findOne({
                  where: { phone: cust.customerPhone },
                  order: [["createdAt", "DESC"]],
               });
               if (address) {
                  userInfo = {
                     id: `G-${address.id}`,
                     name: `${address.firstName} ${address.lastName}`,
                     email: address.email || "Guest Customer",
                     phone: address.phone,
                     image: null,
                  };
               }
            }

            return {
               ...cust,
               id: cust.mergedUserId ? `U-${cust.mergedUserId}` : `P-${cust.customerPhone}`,
               userId: cust.mergedUserId, // Keep original key name for frontend
               totalSpent: parseFloat(cust.totalSpent || 0),
               orderCount: parseInt(cust.orderCount || 0),
               user: userInfo,
            };
         })
      );

      res.status(200).json(responseDto(true, "Top customers retrieved", formattedCustomers));
   } catch (error) {
      console.error("Top Customers Error:", error);
      res.status(500).json(responseDto(false, "Internal server error", null));
   }
};

module.exports = {
   getDashboardStats,
   getSalesChartData,
   getTopSellingProducts,
   getTopCustomers,
};
