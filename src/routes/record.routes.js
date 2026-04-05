const express = require("express");
const router = express.Router();

const recordController = require("../controllers/record.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { adminOnly, analystAndAbove, allRoles } = require("../middleware/rbac.middleware");
const { validate } = require("../middleware/validate.middleware");
const { writeLimiter } = require("../middleware/rateLimiter.middleware");
const {
  createRecordValidator,
  updateRecordValidator,
  recordIdParamValidator,
  recordFilterValidator,
  recordSearchValidator,
} = require("../validators/record.validator");

router.use(authenticate);

// read — all roles
router.get("/", allRoles, recordFilterValidator, validate, recordController.getAllRecords);
router.get("/search", allRoles, recordSearchValidator, validate, recordController.searchRecords);
router.get("/deleted", adminOnly, recordController.getDeletedRecords);
router.get("/:id", allRoles, recordIdParamValidator, validate, recordController.getRecordById);

// write — analyst and above
router.post("/", analystAndAbove, writeLimiter, createRecordValidator, validate, recordController.createRecord);
router.put("/:id", analystAndAbove, writeLimiter, updateRecordValidator, validate, recordController.updateRecord);
router.delete("/:id", analystAndAbove, writeLimiter, recordIdParamValidator, validate, recordController.deleteRecord);

// admin only
router.delete("/:id/permanent", adminOnly, recordIdParamValidator, validate, recordController.permanentDeleteRecord);
router.patch("/:id/restore", adminOnly, recordIdParamValidator, validate, recordController.restoreRecord);

module.exports = router;
