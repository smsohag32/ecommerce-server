const express = require("express");
const router = express.Router();
const roleController = require("../controllers/roleController.js");

router.post("/", roleController.createRole);
router.get("/all", roleController.getAllRoles);
router.get("/getbyid/:id", roleController.getRoleById);
router.get("/dropdown", roleController.getRolesForDropdown);
router.put("/:id", roleController.updateRole);
router.patch("/:id/status", roleController.updateRoleStatus);
router.delete("/:id", roleController.deleteRole);

module.exports = router;
