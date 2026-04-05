const rateLimit = require("express-rate-limit");

// tighter limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many login attempts. Try again in 15 minutes." },
});

// limit write ops so nobody hammers the DB
const writeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many write requests. Slow down." },
});

module.exports = { authLimiter, writeLimiter };
