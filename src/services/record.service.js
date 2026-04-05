const FinancialRecord = require("../models/record.model");
const { getPaginationParams } = require("../utils/pagination.util");
const { buildPaginationMeta } = require("../utils/response.util");

const buildFilter = (query) => {
  const filter = {};

  if (query.type) filter.type = query.type;
  if (query.category) filter.category = query.category;
  if (query.currency) filter.currency = query.currency.toUpperCase();

  if (query.startDate || query.endDate) {
    filter.date = {};
    if (query.startDate) filter.date.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  if (query.minAmount || query.maxAmount) {
    filter.amount = {};
    if (query.minAmount) filter.amount.$gte = parseFloat(query.minAmount);
    if (query.maxAmount) filter.amount.$lte = parseFloat(query.maxAmount);
  }

  return filter;
};

const buildSort = (query) => {
  const sortBy = query.sortBy || "date";
  const order = query.sortOrder === "asc" ? 1 : -1;
  return { [sortBy]: order };
};

const createRecord = async (data, userId) => {
  const record = await FinancialRecord.create({ ...data, createdBy: userId });
  return record.populate("createdBy", "name email");
};

const getAllRecords = async (query) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = buildFilter(query);
  const sort = buildSort(query);

  const [records, total] = await Promise.all([
    FinancialRecord.find(filter)
      .populate("createdBy", "name email")
      .populate("lastModifiedBy", "name email")
      .select("-__v -isDeleted")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    FinancialRecord.countDocuments(filter),
  ]);

  return { records, meta: buildPaginationMeta(page, limit, total) };
};

const getRecordById = async (id, requestingUser) => {
  const record = await FinancialRecord.findById(id)
    .populate("createdBy", "name email")
    .populate("lastModifiedBy", "name email");

  if (!record) {
    const err = new Error("Record not found.");
    err.statusCode = 404;
    throw err;
  }

  const isOwner = record.createdBy._id.toString() === requestingUser.id;
  const isAdmin = requestingUser.role === "admin";

  if (!isOwner && !isAdmin) {
    const err = new Error("You don't have permission to view this record.");
    err.statusCode = 403;
    throw err;
  }

  return record;
};

const updateRecord = async (id, updates, requestingUser) => {
  const record = await FinancialRecord.findById(id);
  if (!record) {
    const err = new Error("Record not found.");
    err.statusCode = 404;
    throw err;
  }

  const isOwner = record.createdBy.toString() === requestingUser.id;
  const isAdmin = requestingUser.role === "admin";

  if (!isOwner && !isAdmin) {
    const err = new Error("You don't have permission to edit this record.");
    err.statusCode = 403;
    throw err;
  }

  Object.assign(record, updates);
  record.lastModifiedBy = requestingUser.id;
  await record.save();

  return record.populate("createdBy", "name email");
};

const softDeleteRecord = async (id, requestingUser) => {
  const record = await FinancialRecord.findById(id);
  if (!record) {
    const err = new Error("Record not found.");
    err.statusCode = 404;
    throw err;
  }

  const isOwner = record.createdBy.toString() === requestingUser.id;
  const isAdmin = requestingUser.role === "admin";

  if (!isOwner && !isAdmin) {
    const err = new Error("You don't have permission to delete this record.");
    err.statusCode = 403;
    throw err;
  }

  await record.softDelete(requestingUser.id);
  return { recordId: id, deletedAt: record.deletedAt };
};

const hardDeleteRecord = async (id) => {
  // bypass the soft-delete pre-query hook
  const record = await FinancialRecord.findOneAndDelete({
    _id: id,
    isDeleted: { $in: [true, false] },
  });

  if (!record) {
    const err = new Error("Record not found.");
    err.statusCode = 404;
    throw err;
  }
};

const restoreRecord = async (id) => {
  const record = await FinancialRecord.findOneAndUpdate(
    { _id: id, isDeleted: true },
    { isDeleted: false, deletedAt: null, deletedBy: null },
    { new: true }
  );

  if (!record) {
    const err = new Error("Deleted record not found.");
    err.statusCode = 404;
    throw err;
  }
  return record;
};

const searchRecords = async (searchQuery, query) => {
  const { page, limit, skip } = getPaginationParams(query);
  const extraFilter = buildFilter(query);

  const filter = { ...extraFilter, $text: { $search: searchQuery } };

  const [records, total] = await Promise.all([
    FinancialRecord.find(filter, { score: { $meta: "textScore" } })
      .populate("createdBy", "name email")
      .select("-__v -isDeleted")
      .sort({ score: { $meta: "textScore" } })
      .skip(skip)
      .limit(limit)
      .lean(),
    FinancialRecord.countDocuments(filter),
  ]);

  return { records, meta: buildPaginationMeta(page, limit, total) };
};

const getDeletedRecords = async (query) => {
  const { page, limit, skip } = getPaginationParams(query);

  const [records, total] = await Promise.all([
    FinancialRecord.find({ isDeleted: true })
      .populate("createdBy", "name email")
      .populate("deletedBy", "name email")
      .select("-__v -isDeleted")
      .sort({ deletedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    FinancialRecord.countDocuments({ isDeleted: true }),
  ]);

  return { records, meta: buildPaginationMeta(page, limit, total) };
};

module.exports = {
  createRecord,
  getAllRecords,
  getRecordById,
  updateRecord,
  softDeleteRecord,
  hardDeleteRecord,
  restoreRecord,
  searchRecords,
  getDeletedRecords,
};
