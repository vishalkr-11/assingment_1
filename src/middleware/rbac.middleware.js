const { sendError } = require("../utils/response.util");
const { ROLES } = require("../config/config");

// higher number = more access
const ROLE_LEVELS = {
  [ROLES.VIEWER]: 1,
  [ROLES.ANALYST]: 2,
  [ROLES.ADMIN]: 3,
};

// allow specific roles only
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return sendError(res, { statusCode: 401, message: "Not authenticated." });

    if (!roles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        message: `Access denied. Required role: ${roles.join(" or ")}.`,
      });
    }
    next();
  };
};

// allow the specified role + anything above it
const authorizeMinRole = (minRole) => {
  return (req, res, next) => {
    if (!req.user) return sendError(res, { statusCode: 401, message: "Not authenticated." });

    const userLevel = ROLE_LEVELS[req.user.role] ?? 0;
    const required = ROLE_LEVELS[minRole] ?? Infinity;

    if (userLevel < required) {
      return sendError(res, {
        statusCode: 403,
        message: `Access denied. Minimum role required: ${minRole}.`,
      });
    }
    next();
  };
};

const adminOnly = authorize(ROLES.ADMIN);
const analystAndAbove = authorizeMinRole(ROLES.ANALYST);
const allRoles = authorizeMinRole(ROLES.VIEWER);

module.exports = { authorize, authorizeMinRole, adminOnly, analystAndAbove, allRoles };
