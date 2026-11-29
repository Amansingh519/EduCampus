import express from "express";
import jwt from "jsonwebtoken";
import { AccessToken } from "livekit-server-sdk";

import LiveClass from "../models/LiveClass.js";
import Student from "../models/Student.js";

const router = express.Router();

// Authenticate faculty or student
const allowFacultyOrStudent = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication token is required",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!["faculty", "student"].includes(decoded.role)) {
      return res.status(403).json({
        message: "Only faculty and students can join live classes",
      });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

// POST /api/livekit/token
router.post("/token", allowFacultyOrStudent, async (req, res) => {
  try {
    const { liveClassId } = req.body;

    if (!liveClassId) {
      return res.status(400).json({
        message: "Live class ID is required",
      });
    }

    // Find class in MongoDB
    const liveClass = await LiveClass.findById(liveClassId);

    if (!liveClass) {
      return res.status(404).json({
        message: "Live class not found",
      });
    }

    // Only active classes can be joined
    if (liveClass.status !== "live") {
      return res.status(403).json({
        message: "This live class is not currently active",
      });
    }

    // Faculty can join only their own class
    if (req.user.role === "faculty") {
      if (String(liveClass.faculty) !== String(req.user.id)) {
        return res.status(403).json({
          message: "You can only join your own live class",
        });
      }
    }

    // Student can join only their course/department/semester class
    if (req.user.role === "student") {
      const student = await Student.findById(req.user.id).select(
        "course department semester"
      );

      if (!student) {
        return res.status(404).json({
          message: "Student not found",
        });
      }

      const sameCourse =
        String(student.course).trim().toLowerCase() ===
        String(liveClass.course).trim().toLowerCase();

      const sameDepartment =
        String(student.department).trim().toLowerCase() ===
        String(liveClass.department).trim().toLowerCase();

      const sameSemester =
        Number(student.semester) === Number(liveClass.semester);

      if (!sameCourse || !sameDepartment || !sameSemester) {
        return res.status(403).json({
          message: "You are not eligible to join this live class",
        });
      }
    }

    // Check LiveKit environment variables
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const serverUrl = process.env.LIVEKIT_URL;

    if (!apiKey || !apiSecret || !serverUrl) {
      return res.status(500).json({
        message: "LiveKit environment variables are missing",
      });
    }

    const identity = String(
      req.user.id || req.user._id || req.user.email
    );

    const participantName =
      req.user.name || req.user.email || identity;

    // Generate LiveKit access token
    const accessToken = new AccessToken(apiKey, apiSecret, {
      identity,
      name: participantName,
      ttl: "1h",
    });

    accessToken.addGrant({
      roomJoin: true,
      room: liveClass.roomName,
      canPublish: true,
      canSubscribe: true,
    });

    const livekitToken = await accessToken.toJwt();

    return res.json({
      token: livekitToken,
      serverUrl,
      roomName: liveClass.roomName,
      liveClassId: liveClass._id,
    });
  } catch (error) {
    console.error("LiveKit token error:", error);

    return res.status(500).json({
      message: "Could not generate LiveKit token",
    });
  }
});

export default router;