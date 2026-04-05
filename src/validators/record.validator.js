const { body, param, query } = require("express-validator");
const { RECORD_TYPES, CATEGORIES } = require("../config/config");

const createRecordValidator = [
  body("title").trim().escape().notEmpty().withMessage("Title is required.")
    .isLength({ min: 2, max: 150 }).withMessage("Title must be 2-150 chars."),

  body("amount").notEmpty().withMessage("Amount is required.")
    .isFloat({ min: 0.01 }).withMessage("Amount must be a positive number."),

  body("type").notEmpty().withMessage("Type is required.")
    .isIn(Object.values(RECORD_TYPES)).withMessage("Type must be income or expense."),

  body("category").notEmpty().withMessage("Category is required.")
    .isIn(CATEGORIES).withMessage(`Invalid category.`),

  body("date").optional()
    .isISO8601().withMessage("Date must be a valid ISO date (e.g. 2024-01-15).")
    .toDate(),

  body("notes").optional().trim().escape()
    .isLength({ max: 500 }).withMessage("Notes can't exceed 500 characters."),

  body("currency").optional().trim()
    .isLength({ min: 3, max: 3 }).withMessage("Currency must be a 3-letter code.")
    .isAlpha().withMessage("Currency letters only.")
    .toUpperCase(),

  body("tags").optional()
    .isArray({ max: 10 }).withMessage("Max 10 tags.")
    .custom((tags) => tags.every((t) => typeof t === "string" && t.length <= 30))
    .withMessage("Each tag must be a string under 30 chars."),
];

const updateRecordValidator = [
  param("id").isMongoId().withMessage("Invalid record ID."),

  body("title").optional().trim().escape()
    .isLength({ min: 2, max: 150 }).withMessage("Title must be 2-150 chars."),

  body("amount").optional()
    .isFloat({ min: 0.01 }).withMessage("Amount must be a positive number."),

  body("type").optional()
    .isIn(Object.values(RECORD_TYPES)).withMessage("Type must be income or expense."),

  body("category").optional()
    .isIn(CATEGORIES).withMessage("Invalid category."),

  body("date").optional()
    .isISO8601().withMessage("Invalid date format.").toDate(),

  body("notes").optional().trim().escape()
    .isLength({ max: 500 }).withMessage("Notes too long."),

  body("currency").optional().trim()
    .isLength({ min: 3, max: 3 }).withMessage("Currency must be 3 letters.")
    .toUpperCase(),
];

const recordIdParamValidator = [
  param("id").isMongoId().withMessage("Invalid record ID."),
];

const recordFilterValidator = [
  query("type").optional().isIn(Object.values(RECORD_TYPES)).withMessage("Invalid type filter."),
  query("category").optional().isIn(CATEGORIES).withMessage("Invalid category filter."),
  query("startDate").optional().isISO8601().withMessage("Invalid startDate.").toDate(),
  query("endDate").optional().isISO8601().withMessage("Invalid endDate.").toDate(),
  query("minAmount").optional().isFloat({ min: 0 }).withMessage("minAmount must be >= 0."),
  query("maxAmount").optional().isFloat({ min: 0 }).withMessage("maxAmount must be >= 0."),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be >= 1."),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1-100."),
  query("sortBy").optional()
    .isIn(["date", "amount", "category", "type", "createdAt"])
    .withMessage("Invalid sortBy value."),
  query("sortOrder").optional().isIn(["asc", "desc"]).withMessage("sortOrder must be asc or desc."),
];

const recordSearchValidator = [
  query("q").trim().escape()
    .isString().withMessage("Search query must be a string.")
    .isLength({ min: 1, max: 100 }).withMessage("Search query must be 1-100 characters."),
];

module.exports = {
  createRecordValidator,
  updateRecordValidator,
  recordIdParamValidator,
  recordFilterValidator,
  recordSearchValidator,
};
