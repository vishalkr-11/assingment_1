const User = require("../models/user.model");
const { ROLES } = require("../config/config");

const getAllUsers = async ({ page, limit, skip, role, isActive, search }) => {
  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive === "true" || isActive === true;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select("-__v -password").sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  return { users, total };
};

const getUserById = async (userId) => {
  const user = await User.findById(userId).lean();
  if (!user) {
    const err = new Error("User not found.");
    err.statusCode = 404;
    throw err;
  }
  return user;
};

const updateUserRole = async (targetId, newRole, requesterId) => {
  if (targetId === requesterId && newRole !== ROLES.ADMIN) {
    const err = new Error("You can't remove your own admin role.");
    err.statusCode = 403;
    throw err;
  }

  const user = await User.findByIdAndUpdate(
    targetId,
    { role: newRole },
    { new: true, runValidators: true }
  );

  if (!user) {
    const err = new Error("User not found.");
    err.statusCode = 404;
    throw err;
  }

  return user;
};

const setUserActiveStatus = async (targetId, isActive, requesterId) => {
  if (targetId === requesterId && !isActive) {
    const err = new Error("You can't deactivate your own account.");
    err.statusCode = 403;
    throw err;
  }

  const user = await User.findByIdAndUpdate(
    targetId,
    { isActive },
    { new: true, runValidators: true }
  );

  if (!user) {
    const err = new Error("User not found.");
    err.statusCode = 404;
    throw err;
  }

  return user;
};

const getOwnProfile = (userId) => getUserById(userId);

const getUserStats = async () => {
  const stats = await User.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        active: { $sum: { $cond: ["$isActive", 1, 0] } },
        inactive: { $sum: { $cond: ["$isActive", 0, 1] } },
        roles: { $push: "$role" },
      },
    },
  ]);

  if (!stats.length) return { total: 0, active: 0, inactive: 0, roleBreakdown: {} };

  const { total, active, inactive, roles } = stats[0];
  const roleBreakdown = roles.reduce((acc, r) => {
    acc[r] = (acc[r] || 0) + 1;
    return acc;
  }, {});

  return { total, active, inactive, roleBreakdown };
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUserRole,
  setUserActiveStatus,
  getOwnProfile,
  getUserStats,
};
