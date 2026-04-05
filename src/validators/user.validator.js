const { body, param, query } = require("express-validator");
const { ROLES } = require("../config/config");

const updateRoleValidator = [
  param("id").isMongoId().withMessage("Invalid user ID."),
  body("role")
    .notEmpty().withMessage("Role is required.")
    .isIn(Object.values(ROLES)).withMessage(`Role must be: ${Object.values(ROLES).join(", ")}.`),
];

const toggleStatusValidator = [
  param("id").isMongoId().withMessage("Invalid user ID."),
];

const userIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid user ID."),
];

const userFilterValidator = [
  query("role").optional().isIn(Object.values(ROLES)).withMessage("Invalid role."),
  query("isActive").optional().isBoolean().withMessage("isActive must be true or false."),
  query("search").optional().trim().escape().isString().withMessage("Search must be a string."),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1."),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1-100."),
];

module.exports = { updateRoleValidator, toggleStatusValidator, userIdParamValidator, userFilterValidator };
