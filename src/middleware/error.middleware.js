const logger = require("../utils/logger.util");
const { IS_PRODUCTION } = require("../config/config");

const notFound = (req, res, next) => {
  const err = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  next(err);
};

// catches everything passed via next(err) or thrown in async handlers
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let errors = null;

  // mongoose validation
  if (err.name === "ValidationError") {
    statusCode = 422;
    message = "Validation failed.";
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // bad ObjectId
  else if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // duplicate key (e.g. email already exists)
  else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `${field} already exists.`;
  }

  else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token.";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired.";
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} — ${message}`, { stack: err.stack });
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
    ...(!IS_PRODUCTION && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
