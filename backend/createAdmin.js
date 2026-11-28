const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const User = require("./models/User");

const createAdmin = async () => {
  try {
    await connectDB();
    console.log("MongoDB connected.");

    const name = "CareerPilot Admin";
    const email = "admin@careerpilot.com";
    const password = "Admin@123456";

    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      if (existingAdmin.role !== "admin") {
        existingAdmin.role = "admin";
        await existingAdmin.save();
        console.log("Existing account promoted to admin.");
      } else {
        console.log("Admin account already exists.");
      }
      await mongoose.disconnect();
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
      targetRole: "Platform Administrator",
    });

    console.log("Admin created:", admin.email);
    await mongoose.disconnect();
  } catch (error) {
    console.error("Error creating admin:", error.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

createAdmin();
