const userService = require("../services/user.service");
const { sendSuccess } = require("../utils/response.util");
const { getPaginationParams } = require("../utils/pagination.util");
const { buildPaginationMeta } = require("../utils/response.util");

const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { role, isActive, search } = req.query;

    const { users, total } = await userService.getAllUsers({ page, limit, skip, role, isActive, search });

    return sendSuccess(res, {
      statusCode: 200,
      message: "Users fetched.",
      data: { users },
      meta: buildPaginationMeta(page, limit, total),
    });
  } catch (err) {
    next(err);
  }
};

const getUserStats = async (req, res, next) => {
  try {
    const stats = await userService.getUserStats();
    return sendSuccess(res, { statusCode: 200, message: "User stats fetched.", data: { stats } });
  } catch (err) {
    next(err);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    return sendSuccess(res, { statusCode: 200, message: "User fetched.", data: { user } });
  } catch (err) {
    next(err);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await userService.updateUserRole(req.params.id, role, req.user.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: `Role updated to '${role}'.`,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

const activateUser = async (req, res, next) => {
  try {
    const user = await userService.setUserActiveStatus(req.params.id, true, req.user.id);
    return sendSuccess(res, { statusCode: 200, message: "User activated.", data: { user } });
  } catch (err) {
    next(err);
  }
};

const deactivateUser = async (req, res, next) => {
  try {
    const user = await userService.setUserActiveStatus(req.params.id, false, req.user.id);
    return sendSuccess(res, { statusCode: 200, message: "User deactivated.", data: { user } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getUserStats, getUserById, updateUserRole, activateUser, deactivateUser };
