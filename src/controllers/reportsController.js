// src/controllers/reportsController.js
const { Op, fn, col, literal } = require("sequelize");
const responseDto = require("../handllers/responseDto");
const { Order, OrderItem, Product, User, ProductImage, Category } = require("../models");

/**
 * Get Profits Report
 * Provides profit data with period-based aggregation
 */
const getProfitsReport = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            page = 1,
            limit = 5000,
            groupBy = 'day'
        } = req.query;

        const offset = (page - 1) * limit;

        let dateFilter = {};
        if (startDate && endDate) {
            const s = startDate.split('-').map(Number);
            const e = endDate.split('-').map(Number);
            const start = new Date(s[0], s[1] - 1, s[2], 0, 0, 0, 0);
            const end = new Date(e[0], e[1] - 1, e[2], 23, 59, 59, 999);
            dateFilter = {
                createdAt: { [Op.gte]: start, [Op.lte]: end }
            };
        }

        let dateFormat;
        switch (groupBy) {
            case 'month':
                dateFormat = "%Y-%m";
                break;
            case 'week':
                dateFormat = "%Y-%u";
                break;
            default:
                dateFormat = "%Y-%m-%d";
        }

        const totalOrdersInDb = await Order.count();
        console.log(`[DEBUG] Absolute total orders in DB: ${totalOrdersInDb}`);

        console.log("[DEBUG] Profits Request - Filters:", { startDate, endDate, groupBy, page, limit });
        const profitData = await Order.findAll({
            attributes: [
                [fn('DATE_FORMAT', col('createdAt'), dateFormat), 'period'],
                [fn('COUNT', col('id')), 'totalOrders'],
                [fn('SUM', col('profit')), 'netProfit'],
                [fn('SUM', col('subtotal')), 'grossRevenue'],
                [fn('AVG', col('profit')), 'averageProfit']
            ],
            where: {
                status: 'delivered',
                ...dateFilter
            },
            group: [fn('DATE_FORMAT', col('createdAt'), dateFormat)],
            order: [[literal('period'), 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset),
            raw: true
        });

        console.log(`[DEBUG] Profits Data Found: ${profitData.length} records`);

        const totalCount = await Order.count({
            where: {
                status: 'delivered',
                ...dateFilter
            }
        });

        const summary = await Order.findAll({
            attributes: [
                [fn('COUNT', col('id')), 'totalOrders'],
                [fn('SUM', col('profit')), 'totalProfit'],
                [fn('SUM', col('subtotal')), 'totalRevenue'],
                [fn('AVG', col('profit')), 'averageProfitPerOrder']
            ],
            where: {
                status: 'delivered',
                ...dateFilter
            },
            raw: true
        });

        res.status(200).json(responseDto(true, "Profits report retrieved", {
            data: profitData,
            summary: summary[0],
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                totalRecords: totalCount,
                totalPages: Math.ceil(totalCount / limit)
            }
        }));
    } catch (error) {
        console.error("CRITICAL Profits Report Error:", error.message);
        console.error("Stack:", error.stack);
        res.status(500).json(responseDto(false, `Server error: ${error.message}`, null));
    }
};

/**
 * Get Orders Report
 * Detailed order information with filtering
 */
const getOrdersReport = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            status,
            page = 1,
            limit = 50
        } = req.query;

        const offset = (page - 1) * limit;

        // Build filters
        let whereClause = {};

        if (startDate && endDate) {
            const s = startDate.split('-').map(Number);
            const e = endDate.split('-').map(Number);
            const start = new Date(s[0], s[1] - 1, s[2], 0, 0, 0, 0);
            const end = new Date(e[0], e[1] - 1, e[2], 23, 59, 59, 999);

            whereClause.createdAt = {
                [Op.gte]: start,
                [Op.lte]: end
            };
        }

        if (status && status !== 'all') {
            whereClause.status = status;
        }

        const totalOrdersInDb = await Order.count();
        console.log(`[DEBUG] Absolute total orders in DB: ${totalOrdersInDb}`);
        console.log("[DEBUG] Orders Report Request - Filters:", { startDate, endDate, status, page, limit });

        // Get orders with user details
        const orders = await Order.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email', 'phone'],
                    required: false // Ensure guest orders are included
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        console.log(`[DEBUG] Orders Data Found: ${orders.rows.length} records, Total Filtered: ${orders.count}`);

        // Get status breakdown
        let breakdownWhere = {};
        if (startDate && endDate) {
            const s = startDate.split('-').map(Number);
            const e = endDate.split('-').map(Number);
            const start = new Date(s[0], s[1] - 1, s[2], 0, 0, 0, 0);
            const end = new Date(e[0], e[1] - 1, e[2], 23, 59, 59, 999);
            breakdownWhere.createdAt = { [Op.gte]: start, [Op.lte]: end };
        }

        const statusBreakdown = await Order.findAll({
            attributes: [
                'status',
                [fn('COUNT', col('id')), 'count'],
                [fn('SUM', col('paidAmount')), 'totalAmount']
            ],
            where: breakdownWhere,
            group: ['status'],
            raw: true
        });

        // Calculate summary
        const summary = {
            totalOrders: orders.count,
            statusBreakdown: statusBreakdown,
            totalRevenue: orders.rows.reduce((sum, order) => sum + parseFloat(order.paidAmount || 0), 0)
        };

        res.status(200).json(responseDto(true, "Orders report retrieved", {
            data: orders.rows,
            summary,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                totalRecords: orders.count,
                totalPages: Math.ceil(orders.count / limit)
            }
        }));
    } catch (error) {
        console.error("CRITICAL Orders Report Error:", error.message);
        console.error("Stack:", error.stack);
        res.status(500).json(responseDto(false, `Server error: ${error.message}`, null));
    }
};

/**
 * Get Products Report
 * Product performance metrics
 */
const getProductsReport = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            page = 1,
            limit = 50,
            sortBy = 'revenue' // revenue, quantity, orders
        } = req.query;

        const offset = (page - 1) * limit;

        // Build date filter for orders
        let dateFilter = {};
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = {
                createdAt: {
                    [Op.gte]: start,
                    [Op.lte]: end
                }
            };
        }

        // Get product sales data
        const productStats = await OrderItem.findAll({
            attributes: [
                'productId',
                [fn('SUM', col('OrderItem.quantity')), 'totalQuantity'],
                [fn('SUM', literal('OrderItem.quantity * OrderItem.price')), 'totalRevenue'],
                [fn('COUNT', fn('DISTINCT', col('OrderItem.orderId'))), 'totalOrders'],
                [fn('AVG', col('OrderItem.price')), 'averagePrice']
            ],
            include: [
                {
                    model: Order,
                    as: 'order',
                    attributes: [],
                    where: {
                        status: 'delivered',
                        ...dateFilter
                    }
                },
                {
                    model: Product,
                    as: 'product',
                    attributes: ['id', 'title', 'price', 'stock'],
                    include: [
                        {
                            model: ProductImage,
                            as: 'productImages',
                            attributes: ['url'],
                            limit: 1
                        },
                        {
                            model: Category,
                            as: 'category',
                            attributes: ['name']
                        }
                    ]
                }
            ],
            group: ['productId', 'product.id'],
            order: [[literal(sortBy === 'quantity' ? 'totalQuantity' : sortBy === 'orders' ? 'totalOrders' : 'totalRevenue'), 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset),
            subQuery: false
        });

        // Get total unique products sold
        const totalProducts = await OrderItem.findAll({
            attributes: [[fn('COUNT', fn('DISTINCT', col('OrderItem.productId'))), 'count']],
            include: [{
                model: Order,
                as: 'order',
                attributes: [],
                where: {
                    status: 'delivered',
                    ...dateFilter
                }
            }],
            raw: true
        });

        // Calculate summary
        const summary = {
            totalProductsSold: totalProducts[0]?.count || 0,
            totalRevenue: productStats.reduce((sum, item) => sum + parseFloat(item.dataValues.totalRevenue || 0), 0),
            totalQuantitySold: productStats.reduce((sum, item) => sum + parseInt(item.dataValues.totalQuantity || 0), 0)
        };

        res.status(200).json(responseDto(true, "Products report retrieved", {
            data: productStats,
            summary,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                totalRecords: parseInt(totalProducts[0]?.count || 0),
                totalPages: Math.ceil((totalProducts[0]?.count || 0) / limit)
            }
        }));
    } catch (error) {
        console.error("Products Report Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", null));
    }
};

/**
 * Get Customers Report
 * Customer analytics and metrics
 */
const getCustomersReport = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            page = 1,
            limit = 50
        } = req.query;

        const offset = (page - 1) * limit;

        // Build date filter
        let dateFilter = {};
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = {
                createdAt: {
                    [Op.gte]: start,
                    [Op.lte]: end
                }
            };
        }

        // Get customer statistics
        const customerStats = await Order.findAll({
            attributes: [
                'userId',
                [fn('COUNT', col('Order.id')), 'totalOrders'],
                [fn('SUM', col('Order.paidAmount')), 'totalSpent'],
                [fn('AVG', col('Order.total')), 'averageOrderValue'],
                [fn('MAX', col('Order.createdAt')), 'lastOrderDate']
            ],
            where: {
                status: 'delivered',
                userId: { [Op.ne]: null },
                ...dateFilter
            },
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'name', 'email', 'phone', 'createdAt']
                }
            ],
            group: ['userId', 'user.id'],
            order: [[literal('totalSpent'), 'DESC']],
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

        // Get total customer count
        const totalCustomers = await Order.findAll({
            attributes: [[fn('COUNT', fn('DISTINCT', col('userId'))), 'count']],
            where: {
                status: 'delivered',
                userId: { [Op.ne]: null },
                ...dateFilter
            },
            raw: true
        });

        // Calculate summary
        const summary = {
            totalCustomers: totalCustomers[0]?.count || 0,
            totalRevenue: customerStats.reduce((sum, item) => sum + parseFloat(item.dataValues.totalSpent || 0), 0),
            averageLifetimeValue: customerStats.length > 0
                ? customerStats.reduce((sum, item) => sum + parseFloat(item.dataValues.totalSpent || 0), 0) / customerStats.length
                : 0
        };

        res.status(200).json(responseDto(true, "Customers report retrieved", {
            data: customerStats,
            summary,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                totalRecords: parseInt(totalCustomers[0]?.count || 0),
                totalPages: Math.ceil((totalCustomers[0]?.count || 0) / limit)
            }
        }));
    } catch (error) {
        console.error("Customers Report Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", null));
    }
};

/**
 * Get Revenue Report
 * Revenue trends and analysis
 */
const getRevenueReport = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            groupBy = 'month' // day, week, month
        } = req.query;

        // Build date filter
        let dateFilter = {};
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            dateFilter = {
                createdAt: {
                    [Op.gte]: start,
                    [Op.lte]: end
                }
            };
        }

        // Get date format based on groupBy
        let dateFormat;
        switch (groupBy) {
            case 'day':
                dateFormat = "%Y-%m-%d";
                break;
            case 'week':
                dateFormat = "%Y-%u";
                break;
            default:
                dateFormat = "%Y-%m";
        }

        // Get revenue data
        const revenueData = await Order.findAll({
            attributes: [
                [fn('DATE_FORMAT', col('createdAt'), dateFormat), 'period'],
                [fn('SUM', col('paidAmount')), 'revenue'],
                [fn('SUM', col('subtotal')), 'grossRevenue'],
                [fn('COUNT', col('id')), 'orderCount']
            ],
            where: {
                status: 'delivered',
                ...dateFilter
            },
            group: [fn('DATE_FORMAT', col('createdAt'), dateFormat)],
            order: [[literal('period'), 'ASC']],
            raw: true
        });

        // Calculate growth rates
        const revenueWithGrowth = revenueData.map((item, index) => {
            if (index === 0) {
                return { ...item, growthRate: 0 };
            }
            const previousRevenue = parseFloat(revenueData[index - 1].revenue || 0);
            const currentRevenue = parseFloat(item.revenue || 0);
            const growthRate = previousRevenue > 0
                ? ((currentRevenue - previousRevenue) / previousRevenue) * 100
                : 0;
            return { ...item, growthRate: growthRate.toFixed(2) };
        });

        // Get summary
        const summary = await Order.findAll({
            attributes: [
                [fn('SUM', col('paidAmount')), 'totalRevenue'],
                [fn('COUNT', col('id')), 'totalOrders'],
                [fn('AVG', col('total')), 'averageOrderValue']
            ],
            where: {
                status: 'delivered',
                ...dateFilter
            },
            raw: true
        });

        res.status(200).json(responseDto(true, "Revenue report retrieved", {
            data: revenueWithGrowth,
            summary: summary[0]
        }));
    } catch (error) {
        console.error("Revenue Report Error:", error);
        res.status(500).json(responseDto(false, "Internal server error", null));
    }
};

module.exports = {
    getProfitsReport,
    getOrdersReport,
    getProductsReport,
    getCustomersReport,
    getRevenueReport
};
