
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Faculty from "../models/faculty.js";

const router = express.Router();

// FACULTY REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, department, employeeId } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingFaculty = await Faculty.findOne({
      email: normalizedEmail,
    });

    if (existingFaculty) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const faculty = await Faculty.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      department,
      employeeId,
      approvalStatus: "pending",
    });

    return res.status(201).json({
      message: "Faculty registration submitted. Admin approval is pending.",
      faculty: {
        id: faculty._id,
        name: faculty.name,
        email: faculty.email,
        department: faculty.department,
        employeeId: faculty.employeeId,
        approvalStatus: faculty.approvalStatus,
      },
    });
  } catch (error) {
    console.error("Faculty registration error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      message: "Faculty registration failed",
    });
  }
});

// FACULTY LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const faculty = await Faculty.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!faculty) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      faculty.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (faculty.approvalStatus !== "approved") {
      return res.status(403).json({
        message: "Your account is pending admin approval.",
        approvalStatus: faculty.approvalStatus,
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from .env");
    }

    const token = jwt.sign(
      {
        id: faculty._id.toString(),
        role: "faculty",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      faculty: {
        id: faculty._id,
        name: faculty.name,
        email: faculty.email,
        department: faculty.department,
        employeeId: faculty.employeeId,
        approvalStatus: faculty.approvalStatus,
      },
    });
  } catch (error) {
    console.error("Faculty login error:", error.message);

    return res.status(500).json({
      message: "Faculty login failed",
    });
  }
});

export default router;
