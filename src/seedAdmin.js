require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const connectDB = require("./config/db");
const User = require("./models/User");

const ADMIN_EMPLOYEE_ID = "ADMIN001";
const ADMIN_NAME = "System Admin";
const ADMIN_PASSWORD = "ChangeThisImmediately@123";

const seedAdmin = async () => {
  try {
    await connectDB();

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      console.log("Admin already exists. Skipping creation.");
      process.exit(0);
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);

    const adminUser = new User({
      employeeId: ADMIN_EMPLOYEE_ID,
      name: ADMIN_NAME,
      passwordHash,
      role: "admin",
    });

    await adminUser.save();

    console.log("Admin user created successfully");
    console.log("Employee ID:", ADMIN_EMPLOYEE_ID);
    console.log("Password:", ADMIN_PASSWORD);
    console.log("CHANGE THIS PASSWORD AFTER FIRST LOGIN");

    process.exit(0);
  } catch (error) {
    console.error("Error seeding admin:", error.message);
    process.exit(1);
  }
};

seedAdmin();
