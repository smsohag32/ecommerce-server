const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const Role = require("../models/Role");
const responseDto = require("../handllers/responseDto");
const Address = require("../models/Address");
const getFilePath = require("../utils/getFilePath");
const fs = require("fs");
const sendEmail = require("../utils/emailUtility");
const crypto = require("crypto");

const generateToken = (user) => {
   return jwt.sign({
      id: user.id,
      role: user.role?.name,
      permissions: user.role?.permissions || []
   }, process.env.JWT_SECRET, {
      expiresIn: "1d",
   });
};

exports.register = async (req, res) => {
   try {
      const { name, email, password, phone } = req.body;

      if (!name || !email || !password)
         return res.status(400).json({ message: "All fields are required" });

      const exists = await User.findOne({ where: { email } });
      if (exists) return res.status(409).json({ message: "Email already exists" });

      const role = await Role.findOne({ where: { name: "customer" } });

      if (!role) return res.status(500).json({ message: "Role not found" });
      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await User.create({
         name,
         email,
         phone: phone || "",
         password: hashedPassword,
         role_id: role.id,
      });

      const token = generateToken(user);

      res.status(201).json(
         responseDto(201, "Registration successful", {
            user: { id: user.id, name: user.name, email: user.email },
            token,
         })
      );
   } catch (err) {
      res.status(500).json({ error: err.message });
   }
};

exports.login = async (req, res) => {
   try {
      const { email, password } = req.body;

      const user = await User.findOne({
         where: { email },
         include: { model: Role, as: "role" },
      });

      if (!user) return res.status(401).json({ message: "Invalid credentials" });
      if (!user.status) return res.status(401).json({ message: "User is not  active" });
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) return res.status(401).json({ message: "Invalid credentials" });

      const token = generateToken(user);

      res.json(
         responseDto(200, "Login successful", {
            user: {
               id: user.id,
               name: user.name,
               email: user.email,
               role: user.role.name,
               permissions: user.role.permissions || [],
               image: user?.image || "",
               phone: user?.phone || "",
            },
            token,
         })
      );
   } catch (err) {
      res.status(500).json({ error: err.message });
   }
};

exports.getAddressesByUserId = async (req, res) => {
   try {
      const { userId } = req.params;

      if (!userId) {
         return res.status(400).json({ error: "userId is required." });
      }

      // Make sure user exists
      const user = await User.findByPk(userId);
      if (!user) return res.status(404).json({ error: "User not found." });

      const addresses = await Address.findAll({
         where: { userId },
         order: [
            ["isDefault", "DESC"],
            ["id", "ASC"],
         ],
      });

      res.status(200).json(responseDto(200, "Addresses retrieved successfully", addresses));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

exports.updateProfile = async (req, res) => {
   try {
      const { id } = req.params;
      const { name, email, phone } = req.body;

      // Validate required fields if needed
      if (!name && !email && !phone) {
         return res.status(400).json({ message: "At least one field is required to update." });
      }

      // Find the user
      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ message: "User not found." });

      // Check if email is changing and already exists
      if (email && email !== user.email) {
         const exists = await User.findOne({ where: { email } });
         if (exists) return res.status(409).json({ message: "Email already exists." });
      }

      // Check if phone is changing and already exists
      if (phone && phone !== user.phone) {
         const exists = await User.findOne({ where: { phone } });
         if (exists) return res.status(409).json({ message: "Phone number already exists." });
      }

      // Update user
      await user.update({
         name: name || user.name,
         email: email || user.email,
         phone: phone || user.phone,
      });

      res.status(200).json(
         responseDto(200, "Profile updated successfully", {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            image: user.image,
         })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

exports.updateProfileImage = async (req, res) => {
   try {
      const { id } = req.params;

      if (!req.file) return res.status(400).json({ message: "No file uploaded." });

      // Find user
      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ message: "User not found." });

      // Delete old profile image if exists
      if (req.file) {
         const newImagePath = getFilePath(req.file);
         if (user.image && fs.existsSync(user.image.replace(/^\//, ""))) {
            fs.unlinkSync(user.image.replace(/^\//, ""));
         }
         user.image = newImagePath;
      }
      await user.save();
      res.status(200).json(
         responseDto(200, "Profile image updated successfully", {
            user: {
               id: user.id,
               name: user.name,
               email: user.email,
               phone: user.phone,
               image: user.image,
            },
         })
      );
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

/* ================= FORGOT PASSWORD ================= */

exports.forgotPassword = async (req, res) => {
   try {
      const { email } = req.body;
      if (!email) return res.status(400).json({ message: "Email is required" });

      const user = await User.findOne({ where: { email } });
      if (!user) return res.status(404).json({ message: "No user found with this email" });

      // Generate 6-digit OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await user.update({
         otp,
         otp_expires: otpExpires,
      });

      const message = `Your password reset OTP is ${otp}. It will expire in 10 minutes.`;

      try {
         await sendEmail({
            email: user.email,
            subject: "Password Reset OTP",
            message,
            html: `<div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
                     <h2 style="color: #333;">Password Reset OTP</h2>
                     <p>Your password reset OTP is:</p>
                     <h1 style="color: #007bff; letter-spacing: 5px;">${otp}</h1>
                     <p>It will expire in 10 minutes.</p>
                     <p>If you didn't request this, please ignore this email.</p>
                  </div>`,
         });

         res.status(200).json(responseDto(200, "OTP sent to email"));
      } catch (err) {
         console.error("Email send error:", err);
         await user.update({ otp: null, otp_expires: null });
         return res.status(500).json({ message: "Error sending email" });
      }
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

exports.verifyOTP = async (req, res) => {
   try {
      const { email, otp } = req.body;
      if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

      const user = await User.findOne({ where: { email, otp } });

      if (!user || user.otp_expires < new Date()) {
         return res.status(400).json({ message: "Invalid or expired OTP" });
      }

      res.status(200).json(responseDto(200, "OTP verified successfully"));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

exports.resetPassword = async (req, res) => {
   try {
      const { email, otp, password } = req.body;
      if (!email || !otp || !password) {
         return res.status(400).json({ message: "Email, OTP, and new password are required" });
      }

      const user = await User.findOne({ where: { email, otp } });

      if (!user || user.otp_expires < new Date()) {
         return res.status(400).json({ message: "Invalid or expired OTP" });
      }

      // Hash is handled by model hook (beforeUpdate)
      await user.update({
         password,
         otp: null,
         otp_expires: null,
      });

      res.status(200).json(responseDto(200, "Password reset successful"));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};

exports.changePassword = async (req, res) => {
   try {
      const { id } = req.params;
      const { currentPassword, newPassword, confirmPassword } = req.body;

      if (!currentPassword || !newPassword || !confirmPassword) {
         return res.status(400).json({ message: "All password fields are required." });
      }

      if (newPassword !== confirmPassword) {
         return res.status(400).json({ message: "New password and confirmation do not match." });
      }

      const user = await User.findByPk(id);
      if (!user) return res.status(404).json({ message: "User not found." });

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) return res.status(401).json({ message: "Incorrect current password." });

      // Password hashing is handled by the beforeUpdate hook in the User model
      user.password = newPassword;
      await user.save();

      res.status(200).json(responseDto(200, "Password changed successfully."));
   } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error." });
   }
};
