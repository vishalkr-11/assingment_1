const express = require("express");
const router = express.Router();

const authRoutes = require("./auth.routes");
const userRoutes = require("./user.routes");
const recordRoutes = require("./record.routes");
const dashboardRoutes = require("./dashboard.routes");

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/records", recordRoutes);
router.use("/dashboard", dashboardRoutes);

router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Finance API v1",
    endpoints: {
      auth: "/api/v1/auth",
      users: "/api/v1/users",
      records: "/api/v1/records",
      dashboard: "/api/v1/dashboard",
    },
  });
});

module.exports = router;
