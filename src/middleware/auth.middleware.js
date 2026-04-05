const User = require("../models/user.model");
const { verifyAccessToken, extractTokenFromHeader } = require("../utils/jwt.util");
const { sendError } = require("../utils/response.util");
const logger = require("../utils/logger.util");

const authenticate = async (req, res, next) => {
  try {
    const token = extractTokenFromHeader(req);
    if (!token) {
      return sendError(res, { statusCode: 401, message: "No token provided. Please log in." });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      const msg = err.name === "TokenExpiredError"
        ? "Session expired. Please log in again."
        : "Invalid token.";
      return sendError(res, { statusCode: 401, message: msg });
    }

    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return sendError(res, { statusCode: 401, message: "User no longer exists." });
    }

    if (!user.isActive) {
      return sendError(res, { statusCode: 403, message: "Account deactivated. Contact an admin." });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (err) {
    logger.error("Auth middleware error:", err);
    return sendError(res, { statusCode: 500, message: "Auth error." });
  }
};

module.exports = { authenticate };
