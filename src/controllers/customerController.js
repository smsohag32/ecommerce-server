const { Op, fn, col, literal } = require("sequelize");
const User = require("../models/User");
const Order = require("../models/Order");
const Address = require("../models/Address");
const Role = require("../models/Role");
const responseDto = require("../handllers/responseDto");

const getAllCustomers = async (req, res) => {
   try {
      const limit = Number(req.query.paginate) || 10;
      const page = Number(req.query.page) || 1;
      const offset = (page - 1) * limit;
      const search = req.query.search?.trim() || "";

      // Get Customer Role ID
      const customerRole = await Role.findOne({
         where: {
            name: { [Op.or]: ["customer", "Customer"] }
         }
      });
      const customerRoleId = customerRole ? customerRole.id : null;
      const effectiveCustomerRoleId = customerRoleId || -1;

      /* ----------------------------------
       STEP 1: SEARCH CONDITIONS
      ---------------------------------- */
      const userSearch = {
         ...(search
            ? {
               [Op.or]: [
                  { name: { [Op.like]: `%${search}%` } },
                  { email: { [Op.like]: `%${search}%` } },
                  { phone: { [Op.like]: `%${search}%` } },
               ],
            }
            : {}),
         role_id: effectiveCustomerRoleId,
      };

      const addressSearch = search
         ? {
            [Op.or]: [
               { firstName: { [Op.like]: `%${search}%` } },
               { lastName: { [Op.like]: `%${search}%` } },
               { phone: { [Op.like]: `%${search}%` } },
            ],
         }
         : {};

      /* ----------------------------------
       STEP 2: CUSTOMERS WITH ORDERS
      ---------------------------------- */
      const customersWithOrders = await Order.findAll({
         attributes: [
            [
               fn("MAX", literal(
                  `COALESCE(CONCAT('P-', COALESCE(user.phone, shippingAddress.phone)), CONCAT('U-', Order.userId))`
               )),
               "customerKey",
            ],
            [fn("MAX", literal(`COALESCE(user.phone, shippingAddress.phone)`)), "customerPhone"],
            [fn("MAX", col("Order.userId")), "userId"],
            [fn("MAX", col("shippingAddress.id")), "shippingAddressId"],
            [fn("COUNT", col("Order.id")), "orderCount"],
            [fn("MAX", col("Order.createdAt")), "lastOrderDate"],
         ],
         include: [
            {
               model: User,
               as: "user",
               attributes: [],
               required: false,
               where: userSearch,
            },
            {
               model: Address,
               as: "shippingAddress",
               attributes: [],
               required: true,
               where: addressSearch,
            },
         ],
         where: {
            [Op.or]: [{ userId: null }, { "$user.id$": { [Op.ne]: null } }],
            // Removed COALESCE IS NOT NULL constraint to include phone-less users
         },
         group: [
            literal(`COALESCE(user.phone, shippingAddress.phone)`),
            col("Order.userId")
         ],
         raw: true,
      });

      /* ----------------------------------
       STEP 3: REGISTERED USERS WITH NO ORDERS
      ---------------------------------- */
      const usersWithoutOrders = await User.findAll({
         attributes: [
            [literal(`COALESCE(CONCAT('P-', User.phone), CONCAT('U-', User.id))`), "customerKey"],
            ["phone", "customerPhone"],
            ["id", "userId"],
            [literal("NULL"), "shippingAddressId"],
            [literal("NULL"), "lastOrderDate"],
            "createdAt",
            "name",
            "email",
            "phone",
            "image",
         ],
         include: [
            {
               model: Order,
               attributes: [],
               required: false,
            },
         ],
         where: {
            ...userSearch,
            "$Orders.id$": null,
         },
         raw: true,
      });

      /* ----------------------------------
       STEP 4: MERGE + SORT + PAGINATE
      ---------------------------------- */
      const mergedMap = new Map();
      [...customersWithOrders, ...usersWithoutOrders].forEach(c => {
         const key = c.customerKey;
         if (!key) return;

         const existing = mergedMap.get(key);
         if (!existing) {
            mergedMap.set(key, { ...c, orderCount: Number(c.orderCount) || 0 });
         } else {
            // Consolidate
            existing.orderCount += (Number(c.orderCount) || 0);
            if (c.lastOrderDate && (!existing.lastOrderDate || new Date(c.lastOrderDate) > new Date(existing.lastOrderDate))) {
               existing.lastOrderDate = c.lastOrderDate;
            }
            // Prefer registered user info
            if (c.userId && !existing.userId) {
               existing.userId = c.userId;
               existing.name = c.name || existing.name;
               existing.email = c.email || existing.email;
               existing.image = c.image || existing.image;
            }
         }
      });

      const mergedCustomers = Array.from(mergedMap.values());

      mergedCustomers.sort((a, b) => {
         if (!a.lastOrderDate) return 1;
         if (!b.lastOrderDate) return -1;
         return new Date(b.lastOrderDate) - new Date(a.lastOrderDate);
      });

      const paginatedCustomers = mergedCustomers.slice(offset, offset + limit);

      /* ----------------------------------
       STEP 5: TOTAL COUNT
      ---------------------------------- */
      const totalCount = mergedCustomers.length;

      /* ----------------------------------
       STEP 6: LOAD DETAILS
      ---------------------------------- */
      const userIds = paginatedCustomers.filter((c) => c.userId).map((c) => c.userId);
      const addressIds = paginatedCustomers
         .filter((c) => !c.userId && c.shippingAddressId)
         .map((c) => c.shippingAddressId);

      const [users, addresses, userOrderStats, guestOrderStats] = await Promise.all([
         userIds.length
            ? User.findAll({
               where: { id: userIds },
               attributes: ["id", "name", "email", "phone", "image", "createdAt"],
               raw: true,
            })
            : [],

         addressIds.length
            ? Address.findAll({
               where: { id: addressIds },
               attributes: ["id", "firstName", "lastName", "phone", "createdAt"],
               raw: true,
            })
            : [],

         // Order count for registered users (group by userId only)
         userIds.length
            ? Order.findAll({
               attributes: ["userId", [fn("COUNT", col("id")), "orderCount"]],
               where: { userId: userIds },
               group: ["userId"],
               raw: true,
            })
            : [],

         // Order count for guest customers (group by shippingAddressId, only where userId is null)
         addressIds.length
            ? Order.findAll({
               attributes: ["shippingAddressId", [fn("COUNT", col("id")), "orderCount"]],
               where: {
                  shippingAddressId: addressIds,
                  userId: null,
               },
               group: ["shippingAddressId"],
               raw: true,
            })
            : [],
      ]);

      /* ----------------------------------
       STEP 7: MAP & NORMALIZE
      ---------------------------------- */
      const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
      const addressMap = Object.fromEntries(addresses.map((a) => [a.id, a]));

      const customers = paginatedCustomers.map((c) => {
         const isGuest = !c.userId && c.shippingAddressId;
         const user = c.userId ? userMap[c.userId] : null;
         const address = isGuest ? addressMap[c.shippingAddressId] : null;

         // Look up order count from the appropriate stats array
         const stats = isGuest
            ? guestOrderStats.find((s) => s.shippingAddressId === c.shippingAddressId)
            : userOrderStats.find((s) => s.userId === c.userId);

         return {
            id: c.customerKey,
            type: isGuest ? "guest" : "registered",
            name: isGuest ? `${address.firstName} ${address.lastName}` : c.name || user?.name,
            email: isGuest ? null : c.email || user?.email,
            phone: isGuest ? address.phone : c.phone || user?.phone,
            image: isGuest ? null : c.image || user?.image,
            orderCount: Number(stats?.orderCount || 0),
            lastOrderDate: c.lastOrderDate,
            createdAt: c.createdAt || user?.createdAt || address?.createdAt,
         };
      });

      /* ----------------------------------
       FINAL RESPONSE
      ---------------------------------- */
      return res.json(
         responseDto(200, "Customers fetched successfully", {
            pagination: {
               page,
               perPage: limit,
               total: totalCount,
               totalPages: Math.ceil(totalCount / limit),
            },
            customers,
         })
      );
   } catch (error) {
      console.error(error);
      return res.status(500).json({ error: error.message });
   }
};

const getSingleCustomer = async (req, res) => {
   try {
      const { id } = req.params;

      if (!id) {
         return res.status(400).json(responseDto(400, "Customer id is required"));
      }

      const [type, value] = id.split("-");

      let user = null;
      let addresses = [];
      let phone = null;
      let userId = null;

      if (type === "U") {
         userId = value;
         user = await User.findByPk(userId, {
            attributes: ["id", "name", "email", "phone", "image", "createdAt"],
         });
         phone = user?.phone;
      } else if (type === "P") {
         phone = value;
         user = await User.findOne({
            where: { phone },
            attributes: ["id", "name", "email", "phone", "image", "createdAt"],
         });
         userId = user?.id;
      } else if (type === "G") {
         const address = await Address.findByPk(value);
         phone = address?.phone;
         // Note: If this guest phone matches a registered user, they will be merged below
         user = phone ? await User.findOne({ where: { phone } }) : null;
         userId = user?.id;
      }

      // If phone exists, fetch all guest addresses with this phone (to merge guest orders)
      if (phone) {
         addresses = await Address.findAll({
            where: { phone, userId: null },
         });
      }
      const addressIds = addresses.map((a) => a.id);

      // Fetch All Orders (either by userId or by guest addressIds)
      const orders = await Order.findAll({
         where: {
            [Op.or]: [
               userId ? { userId } : null,
               addressIds.length ? { shippingAddressId: addressIds } : null,
            ].filter(Boolean),
         },
         include: [
            {
               model: Address,
               as: "shippingAddress",
            },
         ],
         order: [["createdAt", "DESC"]],
      });

      if (!user && !addresses.length) {
         return res.status(404).json(responseDto(404, "Customer not found"));
      }

      // Consolidate Info
      const primaryName =
         user?.name ||
         (addresses.length ? `${addresses[0].firstName} ${addresses[0].lastName}` : "Guest");
      const primaryEmail = user?.email || (addresses.length ? addresses[0].email : null);
      const primaryImage = user?.image || null;
      const primaryCreatedAt = user?.createdAt || (addresses.length ? addresses[0].createdAt : null);

      return res.json(
         responseDto(200, "Customer fetched successfully", {
            id: phone ? `P-${phone}` : `U-${userId}`,
            type: user ? "registered" : "guest",
            name: primaryName,
            email: primaryEmail,
            phone: phone,
            image: primaryImage,
            createdAt: primaryCreatedAt,
            orderCount: orders.length,
            orders,
         })
      );
   } catch (error) {
      console.error(error);
      return res.status(500).json({ error: error.message });
   }
};

module.exports = { getAllCustomers, getSingleCustomer };
