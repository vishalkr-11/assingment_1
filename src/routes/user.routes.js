const express = require("express");
const router = express.Router();

const userController = require("../controllers/user.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { adminOnly } = require("../middleware/rbac.middleware");
const { validate } = require("../middleware/validate.middleware");
const { updateRoleValidator, toggleStatusValidator, userIdParamValidator, userFilterValidator } = require("../validators/user.validator");

router.use(authenticate, adminOnly);

router.get("/", userFilterValidator, validate, userController.getAllUsers);
router.get("/stats", userController.getUserStats);
router.get("/:id", userIdParamValidator, validate, userController.getUserById);
router.patch("/:id/role", updateRoleValidator, validate, userController.updateUserRole);
router.patch("/:id/activate", toggleStatusValidator, validate, userController.activateUser);
router.patch("/:id/deactivate", toggleStatusValidator, validate, userController.deactivateUser);

module.exports = router;
