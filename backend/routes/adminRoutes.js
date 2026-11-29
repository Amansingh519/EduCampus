
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Admin from "../models/Admin.js";
import Faculty from "../models/faculty.js";
import Student from "../models/Student.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// ==========================================
// ADMIN LOGIN
// POST /api/admin/login
// ==========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const admin = await Admin.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        message: "Server authentication is not configured",
      });
    }

    const token = jwt.sign(
      {
        id: admin._id.toString(),
        role: "admin",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      }
    );

    return res.status(200).json({
      message: "Admin login successful",
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
      },
    });
  } catch (error) {
    console.error("Admin login error:", error.message);

    return res.status(500).json({
      message: "Admin login failed",
    });
  }
});

// ==========================================
// ADMIN DASHBOARD STATISTICS
// GET /api/admin/stats
// ==========================================
router.get("/stats", authMiddleware("admin"), async (req, res) => {
  try {
    const [
      totalStudents,
      totalFaculty,
      pendingFaculty,
    ] = await Promise.all([
      Student.countDocuments(),
      Faculty.countDocuments(),
      Faculty.countDocuments({
        approvalStatus: "pending",
      }),
    ]);

    return res.status(200).json({
      stats: {
        totalStudents,
        totalFaculty,
        pendingFaculty,
        approvalQueue: pendingFaculty,
      },
    });
  } catch (error) {
    console.error("Admin statistics error:", error.message);

    return res.status(500).json({
      message: "Could not fetch dashboard statistics",
    });
  }
});

// ==========================================
// VIEW PENDING FACULTY
// GET /api/admin/faculty/pending
// ADMIN ONLY
// ==========================================
router.get(
  "/faculty/pending",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const facultyList = await Faculty.find({
        approvalStatus: "pending",
      }).select("-password");

      return res.status(200).json({
        faculty: facultyList,
      });
    } catch (error) {
      console.error("Pending faculty error:", error.message);

      return res.status(500).json({
        message: "Could not fetch pending faculty",
      });
    }
  }
);

// ==========================================
// APPROVE OR REJECT FACULTY
// PATCH /api/admin/faculty/:id/status
// ADMIN ONLY
// ==========================================
router.patch(
  "/faculty/:id/status",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["approved", "rejected"].includes(status)) {
        return res.status(400).json({
          message: "Status must be approved or rejected",
        });
      }

      const facultyMember = await Faculty.findByIdAndUpdate(
        req.params.id,
        {
          approvalStatus: status,
        },
        {
          new: true,
          runValidators: true,
        }
      ).select("-password");

      if (!facultyMember) {
        return res.status(404).json({
          message: "Faculty not found",
        });
      }

      return res.status(200).json({
        message: `Faculty ${status} successfully`,
        faculty: facultyMember,
      });
    } catch (error) {
      console.error("Faculty status error:", error.message);

      if (error.name === "CastError") {
        return res.status(400).json({
          message: "Invalid faculty ID",
        });
      }

      return res.status(500).json({
        message: "Could not update faculty status",
      });
    }
  }
);

/* ==========================================
   GET ALL STUDENTS
   GET /api/admin/students
========================================== */
router.get("/students", authMiddleware("admin"), async (req, res) => {
  try {
    const students = await Student.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ students });
  } catch (error) {
    console.error("Fetch students error:", error.message);
    return res.status(500).json({
      message: "Could not fetch students",
    });
  }
});

/* ==========================================
   GET STUDENT DETAILS
   GET /api/admin/students/:id
========================================== */
router.get("/students/:id", authMiddleware("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .select("-password")
      .lean();

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json({ student });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    console.error("Student details error:", error.message);
    return res.status(500).json({
      message: "Could not fetch student details",
    });
  }
});

/* ==========================================
   GET ALL FACULTY
   GET /api/admin/faculty
========================================== */
router.get("/faculty", authMiddleware("admin"), async (req, res) => {
  try {
    const faculty = await Faculty.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({ faculty });
  } catch (error) {
    console.error("Fetch faculty error:", error.message);
    return res.status(500).json({
      message: "Could not fetch faculty",
    });
  }
});

/* ==========================================
   GET FACULTY DETAILS
   GET /api/admin/faculty/details/:id
========================================== */
router.get(
  "/faculty/details/:id",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const facultyMember = await Faculty.findById(req.params.id)
        .select("-password")
        .lean();

      if (!facultyMember) {
        return res.status(404).json({
          message: "Faculty not found",
        });
      }

      return res.status(200).json({ faculty: facultyMember });
    } catch (error) {
      if (error.name === "CastError") {
        return res.status(400).json({
          message: "Invalid faculty ID",
        });
      }

      console.error("Faculty details error:", error.message);
      return res.status(500).json({
        message: "Could not fetch faculty details",
      });
    }
  }
);

/* GET ALL STUDENTS */
router.get("/students", authMiddleware("admin"), async (req, res) => {
  try {
    const students = await Student.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ students });
  } catch (error) {
    console.error("Fetch students error:", error.message);
    res.status(500).json({ message: "Could not fetch students" });
  }
});

/* GET ONE STUDENT */
router.get("/students/:id", authMiddleware("admin"), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .select("-password")
      .lean();

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    res.status(200).json({ student });
  } catch (error) {
    res.status(error.name === "CastError" ? 400 : 500).json({
      message: error.name === "CastError"
        ? "Invalid student ID"
        : "Could not fetch student details",
    });
  }
});

/* GET ALL FACULTY */
router.get("/faculty", authMiddleware("admin"), async (req, res) => {
  try {
    const faculty = await Faculty.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({ faculty });
  } catch (error) {
    console.error("Fetch faculty error:", error.message);
    res.status(500).json({ message: "Could not fetch faculty" });
  }
});

/* GET ONE FACULTY MEMBER */
router.get(
  "/faculty/details/:id",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const faculty = await Faculty.findById(req.params.id)
        .select("-password")
        .lean();

      if (!faculty) {
        return res.status(404).json({ message: "Faculty not found" });
      }

      res.status(200).json({ faculty });
    } catch (error) {
      res.status(error.name === "CastError" ? 400 : 500).json({
        message: error.name === "CastError"
          ? "Invalid faculty ID"
          : "Could not fetch faculty details",
      });
    }
  }
);



export default router;
