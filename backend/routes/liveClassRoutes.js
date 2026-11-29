
import express from "express";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

import LiveClass from "../models/LiveClass.js";
import Subject from "../models/Subject.js";
import Student from "../models/Student.js";
import Faculty from "../models/faculty.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

/* =====================================================
   FACULTY: GET THEIR CLASSES
   Ended classes remain visible for 7 days
===================================================== */
router.get("/my", authMiddleware("faculty"), async (req, res) => {
  try {
    const sevenDaysAgo = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000
    );

    const classes = await LiveClass.find({
      faculty: req.user.id,
      $or: [
        { status: "scheduled" },
        { status: "live" },
        {
          status: "ended",
          endedAt: { $gte: sevenDaysAgo },
        },
      ],
    })
      .populate("subject", "name")
      .sort({ scheduledAt: 1 });

    return res.json({ classes });
  } catch (error) {
    console.error("Faculty live classes list error:", error);

    return res.status(500).json({
      message: "Unable to load live classes",
    });
  }
});

/* =====================================================
   STUDENT: GET CLASSES FOR THEIR COURSE/DEPARTMENT/SEMESTER
   Ended classes remain visible for 10 minutes
===================================================== */
router.get("/student", authMiddleware("student"), async (req, res) => {
  try {
    const student = await Student.findById(req.user.id).select(
      "course department semester"
    );

    if (!student) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    const tenMinutesAgo = new Date(
      Date.now() - 10 * 60 * 1000
    );

    const classes = await LiveClass.find({
      course: {
        $regex: `^${student.course}$`,
        $options: "i",
      },

      department: {
        $regex: `^${student.department}$`,
        $options: "i",
      },

      semester: Number(student.semester),

      $or: [
        { status: "scheduled" },
        { status: "live" },
        {
          status: "ended",
          endedAt: { $gte: tenMinutesAgo },
        },
      ],
    })
      .populate("subject", "name")
      .populate("faculty", "name")
      .sort({ scheduledAt: 1 });

    return res.json({ classes });
  } catch (error) {
    console.error("Student live classes error:", error);

    return res.status(500).json({
      message: "Unable to load student live classes",
    });
  }
});

/* =====================================================
   FACULTY: CREATE A SCHEDULED LIVE CLASS
===================================================== */
router.post("/", authMiddleware("faculty"), async (req, res) => {
  try {
    const {
      title,
      description,
      subject,
      course,
      department,
      semester,
      scheduledAt,
    } = req.body;

    if (
      !title?.trim() ||
      !subject ||
      !course?.trim() ||
      !department?.trim() ||
      !scheduledAt ||
      !Number.isInteger(Number(semester)) ||
      Number(semester) < 1 ||
      Number(semester) > 8
    ) {
      return res.status(400).json({
        message:
          "Title, subject, course, department, valid semester and schedule are required",
      });
    }

    if (!mongoose.isValidObjectId(subject)) {
      return res.status(400).json({
        message: "Invalid subject",
      });
    }

    // Faculty can schedule only their own subject
    const subjectRecord = await Subject.findOne({
      _id: subject,
      faculty: req.user.id,
    });

    if (!subjectRecord) {
      return res.status(404).json({
        message: "Subject not found or not assigned to you",
      });
    }

    // Ensure course, department and semester match the subject
    if (
      subjectRecord.course.trim().toLowerCase() !==
        course.trim().toLowerCase() ||
      subjectRecord.department.trim().toLowerCase() !==
        department.trim().toLowerCase() ||
      Number(subjectRecord.semester) !== Number(semester)
    ) {
      return res.status(400).json({
        message:
          "Course, department and semester must match the selected subject",
      });
    }

    // Check faculty approval
    const faculty = await Faculty.findById(req.user.id).select(
      "approvalStatus department"
    );

    if (!faculty) {
      return res.status(404).json({
        message: "Faculty not found",
      });
    }

    if (
      faculty.approvalStatus &&
      faculty.approvalStatus !== "approved"
    ) {
      return res.status(403).json({
        message: "Your faculty account must be approved first",
      });
    }

    const date = new Date(scheduledAt);

    if (Number.isNaN(date.getTime())) {
      return res.status(400).json({
        message: "Invalid scheduled date",
      });
    }

    const liveClass = await LiveClass.create({
      title: title.trim(),
      description: String(description || "").trim(),
      subject: subjectRecord._id,
      faculty: req.user.id,
      course: subjectRecord.course,
      department: subjectRecord.department,
      semester: subjectRecord.semester,
      scheduledAt: date,
      roomName: `educampus-${randomUUID()}`,
      status: "scheduled",
    });

    const populatedClass = await LiveClass.findById(liveClass._id)
      .populate("subject", "name")
      .populate("faculty", "name");

    return res.status(201).json({
      message: "Live class scheduled successfully",
      liveClass: populatedClass,
    });
  } catch (error) {
    console.error("Create live class error:", error);

    return res.status(500).json({
      message: "Unable to schedule live class",
    });
  }
});

/* =====================================================
   FACULTY: START OR END THEIR OWN CLASS
===================================================== */
router.patch("/:id/status", authMiddleware("faculty"), async (req, res) => {
  try {
    const { status } = req.body;

    if (!["live", "ended"].includes(status)) {
      return res.status(400).json({
        message: "Invalid class status",
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid class ID",
      });
    }

    const liveClass = await LiveClass.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    });

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found",
      });
    }

    if (liveClass.status === "ended") {
      return res.status(400).json({
        message: "This class has already ended",
      });
    }

    liveClass.status = status;

    if (status === "ended") {
      // Save exact end time for the visibility window
      liveClass.endedAt = new Date();
    } else {
      // Clear endedAt when starting the class
      liveClass.endedAt = null;
    }

    await liveClass.save();

    return res.json({
      message: `Class ${status}`,
      liveClass,
    });
  } catch (error) {
    console.error("Update live class error:", error);

    return res.status(500).json({
      message: "Unable to update class status",
    });
  }
});

export default router;
