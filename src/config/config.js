module.exports = {
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_PRODUCTION: process.env.NODE_ENV === "production",
  IS_TEST: process.env.NODE_ENV === "test",

  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  TEST_MONGODB_URI: process.env.TEST_MONGODB_URI || process.env.MONGODB_URI,

  JWT_SECRET: process.env.JWT_SECRET || "dev_secret_do_not_use_in_prod",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "dev_refresh_secret",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "30d",

  BCRYPT_ROUNDS: parseInt(process.env.BCRYPT_ROUNDS, 10) || 12,

  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,

  ROLES: {
    VIEWER: "viewer",
    ANALYST: "analyst",
    ADMIN: "admin",
  },

  RECORD_TYPES: {
    INCOME: "income",
    EXPENSE: "expense",
  },

  CATEGORIES: [
    "salary",
    "investment",
    "freelance",
    "rent",
    "utilities",
    "food",
    "transport",
    "healthcare",
    "entertainment",
    "education",
    "insurance",
    "taxes",
    "other",
  ],
};

if (module.exports.IS_PRODUCTION) {
  if (
    module.exports.JWT_SECRET === "dev_secret_do_not_use_in_prod" ||
    module.exports.JWT_REFRESH_SECRET === "dev_refresh_secret"
  ) {
    console.error("FATAL ERROR: Insecure JWT secrets in production.");
    process.exit(1);
  }
}
