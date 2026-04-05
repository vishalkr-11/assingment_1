const dashboardService = require("../services/dashboard.service");
const { sendSuccess } = require("../utils/response.util");

const getSummary = async (req, res, next) => {
  try {
    const summary = await dashboardService.getSummary(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Summary fetched.", data: { summary } });
  } catch (err) {
    next(err);
  }
};

const getCategoryBreakdown = async (req, res, next) => {
  try {
    const breakdown = await dashboardService.getCategoryBreakdown(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Category breakdown fetched.", data: { breakdown } });
  } catch (err) {
    next(err);
  }
};

const getMonthlyTrends = async (req, res, next) => {
  try {
    const trends = await dashboardService.getMonthlyTrends(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Monthly trends fetched.", data: { trends } });
  } catch (err) {
    next(err);
  }
};

const getRecentTransactions = async (req, res, next) => {
  try {
    const transactions = await dashboardService.getRecentTransactions(req.query.limit);
    return sendSuccess(res, { statusCode: 200, message: "Recent transactions fetched.", data: { transactions } });
  } catch (err) {
    next(err);
  }
};

const getIncomeExpenseComparison = async (req, res, next) => {
  try {
    const comparison = await dashboardService.getIncomeExpenseComparison(req.query.months);
    return sendSuccess(res, { statusCode: 200, message: "Comparison data fetched.", data: { comparison } });
  } catch (err) {
    next(err);
  }
};

const getTopCategories = async (req, res, next) => {
  try {
    const topCategories = await dashboardService.getTopCategories(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Top categories fetched.", data: { topCategories } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions,
  getIncomeExpenseComparison,
  getTopCategories,
};
