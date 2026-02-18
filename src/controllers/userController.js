const User = require("../models/User.js");
const Role = require("../models/Role.js");
const Address = require("../models/Address.js"); // Import Address
const Order = require("../models/Order.js");     // Import Order
const Review = require("../models/Review.js");   // Import Review
const responseDto = require("../handllers/responseDto.js");
const { Op } = require("sequelize");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const signIn = async (req, res) => {
   try {
      const { email, password } = req.body;
      if (!email || !password) {
         return res.status(400).json({ error: "Email and password are required." });
      }

      const user = await User.findOne({
         where: { email },
         include: { model: Role, as: "role", attributes: ["id", "name", "permissions"] },
      });

      if (!user) return res.status(401).json({ error: "Invalid email or password." });
      console.log(user.password);
      // Compare password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ error: "Invalid email or password." });

      const payload = {
         id: user.id,
         role: user.role?.name,
         permissions: user.role?.permissions || []
      };
      const access_token = jwt.sign(payload, process.env.JWT_SECRET, {
         expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      });

      const { password: _, ...userData } = user.toJSON();

      return res
         .status(200)
         .json(responseDto(200, "Signed in successfully", { user: userData, access_token }));
   } catch (err) {
      console.error(err);
      return res.status(500).json({ error: "Internal server error." });
   }
};
// Create a new user
const createUser = async (req, res) => {
   try {
      const { name, email, password, role_id, status } = req.body;
      if (!name || !email || !password || !role_id) {
         return res.status(400).json({ error: "Name, email, password, and role are required." });
      }

      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) return res.status(409).json({ error: "Email is already in use." });

      const role = await Role.findByPk(role_id);
      if (!role) return res.status(400).json({ error: "Role not found." });

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
         name,
         email,
         password: hashedPassword,
         role_id: role.id,
         status: status ?? true,
      });

      const { password: _, ...userData } = user.toJSON();
      res.status(201).json(
         responseDto(201, "User created successfully", { ...userData, role: role.name })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Get all users (with pagination, search)
const getAllUsers = async (req, res) => {
   try {
      const limit = parseInt(req.query.paginate) || 10;
      const page = parseInt(req.query.page) || 1;
      const offset = (page - 1) * limit;
      const search = req.query.search || null;
      const sortOrder = req.query.sort?.toUpperCase() === "DESC" ? "DESC" : "ASC";

      // Exclude Customer Role
      const customerRole = await Role.findOne({
         where: { name: { [Op.or]: ["customer", "Customer"] } },
      });

      const where = {};
      if (search) {
         where[Op.or] = [
            { name: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } },
         ];
      }

      if (customerRole) {
         where.role_id = { [Op.ne]: customerRole.id };
      }

      const { count, rows } = await User.findAndCountAll({
         limit,
         offset,
         where,
         attributes: { exclude: ["password"] },
         include: { model: Role, as: "role", attributes: ["id", "name"] },
         order: [["id", sortOrder]],
      });

      const totalPages = Math.ceil(count / limit);
      res.status(200).json(
         responseDto(200, "Users retrieved successfully", {
            currentPage: page,
            totalPages,
            total: count,
            data: rows,
         })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Get single user by ID
const getUserById = async (req, res) => {
   try {
      const { id } = req.params;
      const user = await User.findByPk(id, {
         attributes: { exclude: ["password"] },
         include: { model: Role, as: "role", attributes: ["id", "name"] },
      });

      if (!user) return res.status(404).json({ error: "User not found." });
      res.status(200).json(responseDto(200, "User retrieved successfully", user));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Update user
const updateUser = async (req, res) => {
   try {
      const { id } = req.params;
      const { name, email, password, role_id, status } = req.body;

      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ error: "User not found." });

      if (email && email !== user.email) {
         const existingUser = await User.findOne({ where: { email } });
         if (existingUser) return res.status(409).json({ error: "Email is already in use." });
      }

      if (role_id) {
         const role = await Role.findByPk(role_id);
         if (!role) return res.status(400).json({ error: "Role not found." });
         user.role_id = role_id;
      }

      if (password) {
         user.password = await bcrypt.hash(password, 10);
      }

      user.name = name ?? user.name;
      user.email = email ?? user.email;
      if (status !== undefined) user.status = status;

      await user.save();
      const { password: _, ...userData } = user.toJSON();

      res.status(200).json(responseDto(200, "User updated successfully", userData));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Change user status (activate/deactivate)
const changeUserStatus = async (req, res) => {
   try {
      const { id } = req.params;
      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ error: "User not found." });

      user.status = !user.status;
      await user.save();

      res.status(200).json(
         responseDto(200, "User status updated successfully", { id: user.id, status: user.status })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Get User Stats
const getUserStats = async (req, res) => {
   try {
      const { id } = req.params;
      const user = await User.findByPk(id);

      if (!user) return res.status(404).json({ error: "User not found." });

      const totalOrders = await Order.count({ where: { userId: id } });
      const savedAddresses = await Address.count({ where: { userId: id } });
      const totalReviews = await Review.count({ where: { userId: id } });

      res.status(200).json(
         responseDto(200, "User stats retrieved successfully", {
            totalOrders,
            savedAddresses,
            totalReviews,
         })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

// Delete user
const deleteUser = async (req, res) => {
   try {
      const { id } = req.params;
      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ error: "User not found." });

      await user.destroy();
      res.status(200).json(responseDto(200, "User deleted successfully", { id }));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: error.message });
   }
};

module.exports = {
   signIn,
   createUser,
   getAllUsers,
   getUserById,
   updateUser,
   changeUserStatus,
   deleteUser,
   getUserStats,
};
