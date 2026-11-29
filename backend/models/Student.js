
import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    enrollmentNumber: {
      type: String,
      default: "",
      trim: true,
    },
    course: {
      type: String,
      default: "B.Tech",
      trim: true,
    },
    department: {
      type: String,
      default: "",
      trim: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
      default: 7,
    },
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);

export default Student;
