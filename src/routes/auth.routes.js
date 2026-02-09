const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const User = require("../models/User");

const router = express.Router();

/**
 * DRIVER SIGNUP
 */
router.post("/signup", async (req, res) => {
  try {
    const { employeeId, name, password } = req.body;

    if (!employeeId || !name || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existingUser = await User.findOne({ employeeId });
    if (existingUser) {
      return res.status(409).json({ message: "Employee ID already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const driver = new User({
      employeeId,
      name,
      passwordHash,
      role: "driver", // force role
    });

    await driver.save();

    return res.status(201).json({ message: "Driver registered successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * LOGIN (ADMIN + DRIVER)
 */
router.post("/login", async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    if (!employeeId || !password) {
      return res.status(400).json({ message: "Employee ID and password required" });
    }

    const user = await User.findOne({ employeeId });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        employeeId: user.employeeId,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    return res.json({
      token,
      role: user.role,
      employeeId: user.employeeId,
      name: user.name,
    });
  } catch (error) {
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
