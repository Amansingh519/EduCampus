
import express from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

import Subject from "../models/Subject.js";
import Student from "../models/Student.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

const uploadDir = path.resolve("uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir);
  },
  filename: (_req, _file, callback) => {
    callback(null, `${randomUUID()}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (
      file.mimetype !== "application/pdf" ||
      path.extname(file.originalname).toLowerCase() !== ".pdf"
    ) {
      return callback(new Error("Only PDF files are allowed"));
    }

    callback(null, true);
  },
});

function validSemester(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 8;
}

// ADD SUBJECT
router.post("/", authMiddleware("faculty"), async (req, res) => {
  try {
    const { name, course, semester, department } = req.body;

    if (
      !name?.trim() ||
      !course?.trim() ||
      !department?.trim() ||
      !validSemester(semester)
    ) {
      return res.status(400).json({
        message: "Valid name, course, department and semester are required",
      });
    }

    const subject = await Subject.create({
      name: name.trim(),
      course: course.trim(),
      semester: Number(semester),
      department: department.trim(),
      faculty: req.user.id,
    });

    return res.status(201).json({
      message: "Subject added successfully",
      subject,
    });
  } catch (error) {
    console.error("Add subject error:", error);
    return res.status(500).json({ message: "Failed to add subject" });
  }
});

// GET FACULTY SUBJECTS
router.get("/my", authMiddleware("faculty"), async (req, res) => {
  try {
    const subjects = await Subject.find({
      faculty: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({ count: subjects.length, subjects });
  } catch (error) {
    console.error("Fetch faculty subjects error:", error);
    return res.status(500).json({ message: "Failed to fetch subjects" });
  }
});

// EDIT SUBJECT — creator only
router.put("/:id", authMiddleware("faculty"), async (req, res) => {
  try {
    const { name, course, semester, department } = req.body;

    if (
      !name?.trim() ||
      !course?.trim() ||
      !department?.trim() ||
      !validSemester(semester)
    ) {
      return res.status(400).json({
        message: "Valid name, course, department and semester are required",
      });
    }

    const subject = await Subject.findOneAndUpdate(
      { _id: req.params.id, faculty: req.user.id },
      {
        name: name.trim(),
        course: course.trim(),
        semester: Number(semester),
        department: department.trim(),
      },
      { new: true, runValidators: true }
    );

    if (!subject) {
      return res.status(404).json({
        message: "Subject not found or you do not own this subject",
      });
    }

    return res.json({ message: "Subject updated successfully", subject });
  } catch (error) {
    console.error("Edit subject error:", error);
    return res.status(500).json({ message: "Failed to update subject" });
  }
});

// DELETE SUBJECT — creator only
router.delete("/:id", authMiddleware("faculty"), async (req, res) => {
  try {
    const subject = await Subject.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    });

    if (!subject) {
      return res.status(404).json({
        message: "Subject not found or you do not own this subject",
      });
    }

    for (const material of subject.materials || []) {
      const filename = path.basename(material.filename || "");
      const filePath = path.join(uploadDir, filename);

      if (filename && fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await subject.deleteOne();

    return res.json({ message: "Subject deleted successfully" });
  } catch (error) {
    console.error("Delete subject error:", error);
    return res.status(500).json({ message: "Failed to delete subject" });
  }
});

// UPLOAD PDF — subject creator only
router.post(
  "/:id/materials",
  authMiddleware("faculty"),
  upload.single("document"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Select a PDF document" });
      }

      const subject = await Subject.findOne({
        _id: req.params.id,
        faculty: req.user.id,
      });

      if (!subject) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({
          message: "Subject not found or you do not own this subject",
        });
      }

      const material = {
        title: (req.body.title || req.file.originalname).trim().slice(0, 150),
        filename: req.file.filename,
        originalName: path.basename(req.file.originalname),
        uploadedAt: new Date(),
      };

      subject.materials.push(material);
      await subject.save();

      return res.status(201).json({
        message: "PDF uploaded successfully",
        material: subject.materials[subject.materials.length - 1],
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error("Upload material error:", error);
      return res.status(500).json({ message: "Failed to upload PDF" });
    }
  }
);

// OPEN PDF — only matching student or owning faculty
router.get(
  "/:id/materials/:materialId",
  async (req, res, next) => {
    try {
      const jwt = await import("jsonwebtoken");
      const header = req.headers.authorization || "";

      if (!header.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authentication required" });
      }

      req.user = jwt.default.verify(
        header.split(" ")[1],
        process.env.JWT_SECRET
      );

      next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  },
  async (req, res) => {
    try {
      const subject = await Subject.findById(req.params.id);

      if (!subject) {
        return res.status(404).json({ message: "Subject not found" });
      }

      const material = (subject.materials || []).find(
        (item) => String(item._id) === req.params.materialId
      );

      if (!material) {
        return res.status(404).json({ message: "Document not found" });
      }

      if (req.user.role === "faculty") {
        if (String(subject.faculty) !== String(req.user.id)) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (req.user.role === "student") {
        const student = await Student.findById(req.user.id).select(
          "course department semester"
        );

        const matches =
          student &&
          Number(student.semester) === Number(subject.semester) &&
          (student.course || "").trim().toLowerCase() ===
            (subject.course || "").trim().toLowerCase() &&
          (student.department || "").trim().toLowerCase() ===
            (subject.department || "").trim().toLowerCase();

        if (!matches) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else {
        return res.status(403).json({ message: "Access denied" });
      }

      const filePath = path.join(
        uploadDir,
        path.basename(material.filename)
      );

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: "PDF file not found" });
      }

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${encodeURIComponent(material.originalName)}"`
      );

      return res.sendFile(filePath);
    } catch (error) {
      console.error("Open PDF error:", error);
      return res.status(500).json({ message: "Failed to open PDF" });
    }
  }
);

// GET MATCHING STUDENT SUBJECTS
router.get("/student", authMiddleware("student"), async (req, res) => {
  try {
    const student = await Student.findById(req.user.id).select(
      "course department semester"
    );

    if (!student) {
      return res.status(404).json({ message: "Student profile not found" });
    }

    const semesterSubjects = await Subject.find({
      semester: Number(student.semester),
    })
      .populate("faculty", "name email")
      .sort({ createdAt: -1 });

    const course = (student.course || "").trim().toLowerCase();
    const department = (student.department || "").trim().toLowerCase();

    const subjects = semesterSubjects.filter(
      (subject) =>
        (subject.course || "").trim().toLowerCase() === course &&
        (subject.department || "").trim().toLowerCase() === department
    );

    return res.status(200).json({
      studentDetails: {
        course: student.course,
        department: student.department,
        semester: student.semester,
      },
      count: subjects.length,
      subjects,
    });
  } catch (error) {
    console.error("Fetch student subjects error:", error);
    return res.status(500).json({
      message: "Failed to fetch student subjects",
    });
  }
});

// Upload validation errors
router.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      message: error.code === "LIMIT_FILE_SIZE"
        ? "PDF must be 10 MB or smaller"
        : error.message,
    });
  }

  if (error.message === "Only PDF files are allowed") {
    return res.status(400).json({ message: error.message });
  }

  console.error("Subject route error:", error);
  return res.status(500).json({ message: "Something went wrong" });
});

export default router;
