const recordService = require("../services/record.service");
const { sendSuccess } = require("../utils/response.util");

const createRecord = async (req, res, next) => {
  try {
    const record = await recordService.createRecord(req.body, req.user.id);
    return sendSuccess(res, { statusCode: 201, message: "Record created.", data: { record } });
  } catch (err) {
    next(err);
  }
};

const getAllRecords = async (req, res, next) => {
  try {
    const { records, meta } = await recordService.getAllRecords(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Records fetched.", data: { records }, meta });
  } catch (err) {
    next(err);
  }
};

const searchRecords = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || !q.trim()) {
      return sendSuccess(res, { statusCode: 200, message: "No query provided.", data: { records: [] } });
    }

    const { records, meta } = await recordService.searchRecords(q.trim(), req.query);
    return sendSuccess(res, {
      statusCode: 200,
      message: `Found ${meta.total} result(s) for "${q}".`,
      data: { records },
      meta,
    });
  } catch (err) {
    next(err);
  }
};

const getDeletedRecords = async (req, res, next) => {
  try {
    const { records, meta } = await recordService.getDeletedRecords(req.query);
    return sendSuccess(res, { statusCode: 200, message: "Deleted records fetched.", data: { records }, meta });
  } catch (err) {
    next(err);
  }
};

const getRecordById = async (req, res, next) => {
  try {
    const record = await recordService.getRecordById(req.params.id, req.user);
    return sendSuccess(res, { statusCode: 200, message: "Record fetched.", data: { record } });
  } catch (err) {
    next(err);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const record = await recordService.updateRecord(req.params.id, req.body, req.user);
    return sendSuccess(res, { statusCode: 200, message: "Record updated.", data: { record } });
  } catch (err) {
    next(err);
  }
};

const deleteRecord = async (req, res, next) => {
  try {
    const result = await recordService.softDeleteRecord(req.params.id, req.user);
    return sendSuccess(res, { statusCode: 200, message: "Record deleted.", data: result });
  } catch (err) {
    next(err);
  }
};

const permanentDeleteRecord = async (req, res, next) => {
  try {
    await recordService.hardDeleteRecord(req.params.id);
    return sendSuccess(res, { statusCode: 200, message: "Record permanently deleted." });
  } catch (err) {
    next(err);
  }
};

const restoreRecord = async (req, res, next) => {
  try {
    const record = await recordService.restoreRecord(req.params.id);
    return sendSuccess(res, { statusCode: 200, message: "Record restored.", data: { record } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createRecord,
  getAllRecords,
  searchRecords,
  getDeletedRecords,
  getRecordById,
  updateRecord,
  deleteRecord,
  permanentDeleteRecord,
  restoreRecord,
};
