
import dns from "node:dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);

import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Admin from "./models/Admin.js";

dotenv.config();

async function updateAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
      throw new Error("MONGODB_URI or JWT_SECRET missing in .env");
    }

    if (!email || !password || password.length < 12) {
      throw new Error("Set ADMIN_EMAIL and a password of at least 12 characters");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    const admins = await Admin.find({}).select("_id email");

    if (admins.length !== 1) {
      throw new Error(
        `Expected exactly one Admin account, found ${admins.length}. No changes made.`
      );
    }

    const existingAdmin = admins[0];

    const emailInUse = await Admin.findOne({
      email,
      _id: { $ne: existingAdmin._id },
    });

    if (emailInUse) {
      throw new Error("That email is already used by another Admin.");
    }

    existingAdmin.email = email;
    existingAdmin.password = await bcrypt.hash(password, 12);

    await existingAdmin.save();

    console.log("Admin email and password updated successfully.");
    console.log("Updated email:", email);
  } catch (error) {
    console.error("Admin update failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

updateAdmin();
