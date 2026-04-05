const FinancialRecord = require("../models/record.model");

// shared base filter used across all aggregations
const baseMatch = (query = {}) => {
  const match = { isDeleted: false };

  if (query.startDate || query.endDate) {
    match.date = {};
    if (query.startDate) match.date.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      match.date.$lte = end;
    }
  }

  return match;
};

const getSummary = async (query = {}) => {
  const result = await FinancialRecord.aggregate([
    { $match: baseMatch(query) },
    {
      $group: {
        _id: "$type",
        totalAmount: { $sum: "$amount" },
        count: { $sum: 1 },
        avgAmount: { $avg: "$amount" },
      },
    },
  ]);

  const summary = {
    totalIncome: 0,
    totalExpenses: 0,
    netBalance: 0,
    incomeCount: 0,
    expenseCount: 0,
    totalRecords: 0,
    avgIncomePerTransaction: 0,
    avgExpensePerTransaction: 0,
  };

  result.forEach(({ _id, totalAmount, count, avgAmount }) => {
    if (_id === "income") {
      summary.totalIncome = totalAmount;
      summary.incomeCount = count;
      summary.avgIncomePerTransaction = parseFloat(avgAmount.toFixed(2));
    } else if (_id === "expense") {
      summary.totalExpenses = totalAmount;
      summary.expenseCount = count;
      summary.avgExpensePerTransaction = parseFloat(avgAmount.toFixed(2));
    }
  });

  summary.netBalance = parseFloat((summary.totalIncome - summary.totalExpenses).toFixed(2));
  summary.totalRecords = summary.incomeCount + summary.expenseCount;

  return summary;
};

const getCategoryBreakdown = async (query = {}) => {
  return FinancialRecord.aggregate([
    { $match: baseMatch(query) },
    {
      $group: {
        _id: { category: "$category", type: "$type" },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
        avg: { $avg: "$amount" },
      },
    },
    {
      $group: {
        _id: "$_id.category",
        breakdown: {
          $push: {
            type: "$_id.type",
            total: { $round: ["$total", 2] },
            count: "$count",
            avg: { $round: ["$avg", 2] },
          },
        },
        totalAmount: { $sum: "$total" },
      },
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        breakdown: 1,
        totalAmount: { $round: ["$totalAmount", 2] },
      },
    },
    { $sort: { totalAmount: -1 } },
  ]);
};

const getMonthlyTrends = async (query = {}) => {
  const year = parseInt(query.year, 10) || new Date().getFullYear();

  const result = await FinancialRecord.aggregate([
    {
      $match: {
        isDeleted: false,
        date: {
          $gte: new Date(`${year}-01-01T00:00:00.000Z`),
          $lte: new Date(`${year}-12-31T23:59:59.999Z`),
        },
      },
    },
    {
      $group: {
        _id: { month: { $month: "$date" }, type: "$type" },
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    {
      $group: {
        _id: "$_id.month",
        data: { $push: { type: "$_id.type", total: "$total", count: "$count" } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December",
  ];

  const byMonth = {};
  result.forEach(({ _id, data }) => {
    const entry = { income: 0, expenses: 0, net: 0, incomeCount: 0, expenseCount: 0 };
    data.forEach(({ type, total, count }) => {
      if (type === "income") {
        entry.income = parseFloat(total.toFixed(2));
        entry.incomeCount = count;
      } else {
        entry.expenses = parseFloat(total.toFixed(2));
        entry.expenseCount = count;
      }
    });
    entry.net = parseFloat((entry.income - entry.expenses).toFixed(2));
    byMonth[_id] = entry;
  });

  return months.map((name, i) => ({
    month: i + 1,
    monthName: name,
    year,
    ...(byMonth[i + 1] || { income: 0, expenses: 0, net: 0, incomeCount: 0, expenseCount: 0 }),
  }));
};

const getRecentTransactions = async (limit = 10) => {
  const n = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 50);

  return FinancialRecord.find({ isDeleted: false })
    .populate("createdBy", "name email")
    .sort({ date: -1 })
    .limit(n)
    .lean();
};

const getIncomeExpenseComparison = async (months = 6) => {
  const n = Math.min(Math.max(parseInt(months, 10) || 6, 1), 24);

  const from = new Date();
  from.setMonth(from.getMonth() - n + 1);
  from.setDate(1);
  from.setHours(0, 0, 0, 0);

  const result = await FinancialRecord.aggregate([
    { $match: { isDeleted: false, date: { $gte: from } } },
    {
      $group: {
        _id: { year: { $year: "$date" }, month: { $month: "$date" }, type: "$type" },
        total: { $sum: "$amount" },
      },
    },
    {
      $group: {
        _id: { year: "$_id.year", month: "$_id.month" },
        data: { $push: { type: "$_id.type", total: "$total" } },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const short = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return result.map(({ _id, data }) => {
    const entry = { year: _id.year, month: _id.month, income: 0, expenses: 0 };
    data.forEach(({ type, total }) => {
      if (type === "income") entry.income = parseFloat(total.toFixed(2));
      else entry.expenses = parseFloat(total.toFixed(2));
    });
    entry.net = parseFloat((entry.income - entry.expenses).toFixed(2));
    entry.label = `${short[_id.month - 1]} ${_id.year}`;
    return entry;
  });
};

const getTopCategories = async (query = {}) => {
  const match = baseMatch(query);
  match.type = "expense";
  const limit = Math.min(parseInt(query.limit, 10) || 5, 20);

  return FinancialRecord.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$category",
        totalSpent: { $sum: "$amount" },
        count: { $sum: 1 },
        avgAmount: { $avg: "$amount" },
      },
    },
    {
      $project: {
        _id: 0,
        category: "$_id",
        totalSpent: { $round: ["$totalSpent", 2] },
        count: 1,
        avgAmount: { $round: ["$avgAmount", 2] },
      },
    },
    { $sort: { totalSpent: -1 } },
    { $limit: limit },
  ]);
};

module.exports = {
  getSummary,
  getCategoryBreakdown,
  getMonthlyTrends,
  getRecentTransactions,
  getIncomeExpenseComparison,
  getTopCategories,
};
