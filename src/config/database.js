const mongoose = require("mongoose");
const config = require("./config");
const logger = require("../utils/logger.util");

const connectDB = async (retries = 5) => {
  for (let i = 0; i < retries; i++) {
    try {
      if (!config.MONGODB_URI) {
        throw new Error("MONGODB_URI is not defined in environment variables.");
      }
      const conn = await mongoose.connect(config.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
      });
      logger.info(`MongoDB connected: ${conn.connection.host}`);

      mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
      mongoose.connection.on("error", (err) => logger.error("MongoDB error:", err));
      return;
    } catch (err) {
      logger.error(`DB connection failed (attempt ${i + 1}/${retries}):`, err.message);
      if (i < retries - 1) {
        logger.info("Retrying in 5s...");
        await new Promise((r) => setTimeout(r, 5000));
      } else {
        process.exit(1);
      }
    }
  }
};

module.exports = connectDB;
