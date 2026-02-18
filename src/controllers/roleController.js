const responseDto = require("../handllers/responseDto.js");
const Role = require("../models/Role.js");

// Create a new role
const createRole = async (req, res) => {
   try {
      const { name, active, status } = req.body;

      if (!name) {
         return res.status(400).json({ error: "Role name is required." });
      }

      const existingRole = await Role.findOne({ where: { name } });
      if (existingRole) {
         return res.status(409).json({ error: "Role already exists." });
      }

      const role = await Role.create({
         name,
         status: typeof status === "boolean" ? status : typeof active === "boolean" ? active : true,
      });

      res.status(201).json(role);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Get all roles with pagination
const getAllRoles = async (req, res) => {
   try {
      const limit = parseInt(req.query.limit) || 10;
      const currentPage = parseInt(req.query.currentPage) || 1;
      const offset = (currentPage - 1) * limit;

      const { count, rows } = await Role.findAndCountAll({
         limit,
         offset,
         order: [["createdAt", "DESC"]],
      });

      const totalPages = Math.ceil(count / limit);
      res.status(200).json(
         responseDto(200, "Roles retrieved successfully", {
            currentPage,
            totalPages,
            totalRoles: count,
            data: rows,
         })
      );
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Get single role by ID
const getRoleById = async (req, res) => {
   try {
      const { id } = req.params;
      const role = await Role.findByPk(id);

      if (!role) {
         return res.status(404).json({ error: "Role not found." });
      }

      res.status(200).json(role);
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Update a role
const updateRole = async (req, res) => {
   try {
      const { id } = req.params;
      const { name, active, status, permissions } = req.body;

      const role = await Role.findByPk(id);
      if (!role) {
         return res.status(404).json({ error: "Role not found." });
      }

      if (name) role.name = name;

      if (typeof status === "boolean") {
         role.status = status;
      } else if (typeof active === "boolean") {
         role.status = active;
      }

      // Handle permissions update
      if (permissions !== undefined) {
         // Prevent customer role from having any permissions
         if (role.name.toLowerCase() === "customer" && permissions.length > 0) {
            return res.status(400).json({
               error: "Customer role cannot have permissions",
               message: "The customer role is restricted from admin access and cannot be assigned any permissions."
            });
         }

         if (Array.isArray(permissions)) {
            role.permissions = permissions;
         } else {
            return res.status(400).json({ error: "Permissions must be an array." });
         }
      }

      await role.save();

      res.status(200).json(responseDto(200, "Role updated successfully", role));
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Delete a role
const deleteRole = async (req, res) => {
   try {
      const { id } = req.params;

      const role = await Role.findByPk(id);
      if (!role) {
         return res.status(404).json({ error: "Role not found." });
      }

      await role.destroy();

      res.status(200).json({ message: "Role deleted successfully." });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

// Update only status
const updateRoleStatus = async (req, res) => {
   try {
      const { id } = req.params;
      const { status } = req.body;

      if (typeof status !== "boolean") {
         return res.status(400).json({ error: "Status must be true or false." });
      }

      const role = await Role.findByPk(id);
      if (!role) {
         return res.status(404).json({ error: "Role not found." });
      }

      role.status = status;
      await role.save();

      res.status(200).json({ message: "Status updated successfully.", role });
   } catch (error) {
      res.status(500).json({ error: error.message });
   }
};

const { Op } = require("sequelize");

const getRolesForDropdown = async (req, res) => {
   try {
      const { includeCustomer } = req.query;
      console.log("Fetching roles for dropdown...");

      const where = {};
      if (includeCustomer !== "true") {
         where.name = { [Op.notIn]: ["customer", "Customer"] };
      }

      const roles = await Role.findAll({ where });

      console.log("Roles fetched:", roles);
      if (!roles.length) {
         return res.status(404).json({ error: "No roles found." });
      }

      res.status(200).json(
         responseDto(200, "Roles retrieved successfully", {
            data: roles,
         })
      );
   } catch (error) {
      console.error("Error fetching roles:", error);
      res.status(500).json({ error: error.message });
   }
};

module.exports = {
   createRole,
   getAllRoles,
   getRoleById,
   updateRole,
   deleteRole,
   getRolesForDropdown,
   updateRoleStatus,
};
