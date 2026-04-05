const express = require("express");
const router = express.Router();

const dashboardController = require("../controllers/dashboard.controller");
const { authenticate } = require("../middleware/auth.middleware");
const { analystAndAbove } = require("../middleware/rbac.middleware");

// viewers don't get access to analytics
router.use(authenticate, analystAndAbove);

router.get("/summary", dashboardController.getSummary);
router.get("/categories", dashboardController.getCategoryBreakdown);
router.get("/monthly-trends", dashboardController.getMonthlyTrends);
router.get("/recent", dashboardController.getRecentTransactions);
router.get("/comparison", dashboardController.getIncomeExpenseComparison);
router.get("/top-categories", dashboardController.getTopCategories);

module.exports = router;
