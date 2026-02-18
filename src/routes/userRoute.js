const express = require("express");
const router = express.Router();
const {
   signIn,
   createUser,
   getAllUsers,
   getUserById,
   updateUser,
   changeUserStatus,
   deleteUser,
   getUserStats,
} = require("../controllers/userController.js");
const {
   updateProfile,
   updateProfileImage,
   changePassword,
} = require("../controllers/authController.js");
const upload = require("../utils/upload.js");

// Users
router.post("/create", createUser);
router.get("/all", getAllUsers);
router.get("/stats/:id", getUserStats);
router.get("/:id", getUserById);
router.put("/:id", updateUser);
router.patch("/:id/status", changeUserStatus);
router.delete("/:id", deleteUser);
router.put("/update-profile/:id", updateProfile);
router.put("/update-profile-image/:id", upload("profiles").single("image"), updateProfileImage);
router.put("/change-password/:id", changePassword);
module.exports = router;
