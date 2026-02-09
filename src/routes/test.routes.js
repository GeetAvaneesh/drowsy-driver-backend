const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

/**
 * TEST ROUTE (DRIVER)
 */
router.get("/driver", authMiddleware, (req, res) => {
  if (req.user.role !== "driver") {
    return res.status(403).json({ message: "Access denied" });
  }

  res.json({
    message: "Driver route accessed successfully",
    employeeId: req.user.employeeId,
  });
});

/**
 * TEST ROUTE (ADMIN)
 */
router.get("/admin", authMiddleware, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  res.json({
    message: "Admin route accessed successfully",
    employeeId: req.user.employeeId,
  });
});

module.exports = router;
