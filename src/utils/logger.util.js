const { createLogger, format, transports } = require("winston");

const { IS_PRODUCTION, IS_TEST } = require("../config/config");

const logger = createLogger({
  level: IS_PRODUCTION ? "info" : "debug",
  format: format.combine(
    format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    format.errors({ stack: true })
  ),
  transports: IS_PRODUCTION
    ? [new transports.Console({ format: format.combine(format.timestamp(), format.json()) })]
    : IS_TEST
    ? [] // silence during tests
    : [new transports.Console({ format: format.combine(format.colorize(), format.simple()) })],
  exitOnError: false,
});

// morgan pipe support
logger.http = (msg) => logger.log("http", msg);

module.exports = logger;
