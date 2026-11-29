
import express from 'express'
import mongoose from 'mongoose'
import Attendance from '../models/Attendance.js'
import Subject from '../models/Subject.js'
import Student from '../models/Student.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = express.Router()

const VALID_STATUSES = ['Present', 'Absent', 'Late']

// FACULTY: Get students matching a subject's course and semester
router.get(
  '/students/:subjectId',
  authMiddleware('faculty'),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.subjectId)) {
        return res.status(400).json({ message: 'Invalid subject ID' })
      }

      const subject = await Subject.findOne({
        _id: req.params.subjectId,
        faculty: req.user.id,
      })

      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' })
      }

      const students = await Student.find({
        course: { $regex: `^${subject.course}$`, $options: 'i' },
        department: { $regex: `^${subject.department}$`, $options: 'i' },
        semester: Number(subject.semester),
      }).select('name email enrollmentNumber course department semester')

      return res.json({ students })
    } catch (error) {
      console.error('Load attendance students error:', error)
      return res.status(500).json({ message: 'Unable to load students' })
    }
  }
)

// FACULTY: Mark attendance for one or multiple students
router.post('/', authMiddleware('faculty'), async (req, res) => {
  try {
    // Supports both frontend bulk format and legacy single-student format.
    const subjectId = req.body.subjectId || req.body.subject
    const { date } = req.body

    const records = Array.isArray(req.body.records)
      ? req.body.records
      : [
          {
            student: req.body.studentId || req.body.student,
            status: req.body.status,
            remarks: req.body.remarks || '',
          },
        ]

    if (
      !subjectId ||
      !date ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return res.status(400).json({
        message: 'Subject, date and student records are required',
      })
    }

    if (!mongoose.isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Invalid subject ID' })
    }

    // Validate the date.
    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid attendance date' })
    }

    parsedDate.setUTCHours(0, 0, 0, 0)

    // Validate every submitted record before saving anything.
    for (const record of records) {
      const studentId = record.student || record.studentId

      if (
        !studentId ||
        !mongoose.isValidObjectId(studentId) ||
        !VALID_STATUSES.includes(record.status)
      ) {
        return res.status(400).json({
          message: 'Each student must have a valid ID and attendance status',
        })
      }
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      faculty: req.user.id,
    })

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' })
    }

    // Verify all students belong to this subject's class group first.
    const studentsToSave = []

    for (const item of records) {
      const studentId = item.student || item.studentId
      const student = await Student.findById(studentId)

      if (!student) {
        return res.status(404).json({
          message: `Student not found: ${studentId}`,
        })
      }

      const matches =
        subject.course?.trim().toLowerCase() ===
          student.course?.trim().toLowerCase() &&
        subject.department?.trim().toLowerCase() ===
          student.department?.trim().toLowerCase() &&
        Number(subject.semester) === Number(student.semester)

      if (!matches) {
        return res.status(403).json({
          message: 'Student does not belong to this subject group',
        })
      }

      studentsToSave.push({ student, item })
    }

    // Save or update attendance for each student and date.
    const savedRecords = []

    for (const { student, item } of studentsToSave) {
      const attendance = await Attendance.findOneAndUpdate(
        {
          subject: subject._id,
          student: student._id,
          date: parsedDate,
        },
        {
          $set: {
            faculty: req.user.id,
            status: item.status,
            remarks: String(item.remarks || '').trim(),
          },
        },
        {
          upsert: true,
          returnDocument: 'after',
          runValidators: true,
        }
      )

      savedRecords.push(attendance)
    }

    return res.status(200).json({
      message: 'Attendance saved successfully',
      attendance: savedRecords,
    })
  } catch (error) {
    console.error('Save attendance error:', error)

    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Duplicate attendance record detected. Please retry.',
      })
    }

    return res.status(500).json({
      message: 'Unable to save attendance',
    })
  }
})

// FACULTY: View attendance for a subject, optionally filtered by date
router.get(
  '/subject/:subjectId',
  authMiddleware('faculty'),
  async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.subjectId)) {
        return res.status(400).json({ message: 'Invalid subject ID' })
      }

      const subject = await Subject.findOne({
        _id: req.params.subjectId,
        faculty: req.user.id,
      })

      if (!subject) {
        return res.status(404).json({ message: 'Subject not found' })
      }

      const filter = { subject: subject._id }

      if (req.query.date) {
        const date = new Date(req.query.date)

        if (Number.isNaN(date.getTime())) {
          return res.status(400).json({ message: 'Invalid date' })
        }

        date.setUTCHours(0, 0, 0, 0)

        const nextDay = new Date(date)
        nextDay.setUTCDate(nextDay.getUTCDate() + 1)

        filter.date = { $gte: date, $lt: nextDay }
      }

      const records = await Attendance.find(filter)
        .populate('student', 'name email enrollmentNumber')
        .populate('subject', 'name course department semester')
        .sort({ date: -1 })

      return res.json({ attendance: records })
    } catch (error) {
      console.error('Load attendance history error:', error)
      return res.status(500).json({
        message: 'Unable to load attendance',
      })
    }
  }
)

// FACULTY: Edit an existing attendance record
router.put('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid attendance ID' })
    }

    const { status, remarks } = req.body

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid attendance status' })
    }

    const record = await Attendance.findById(req.params.id)

    if (!record) {
      return res.status(404).json({ message: 'Attendance record not found' })
    }

    const subject = await Subject.findOne({
      _id: record.subject,
      faculty: req.user.id,
    })

    if (!subject) {
      return res.status(403).json({ message: 'Access denied' })
    }

    if (status !== undefined) record.status = status
    if (remarks !== undefined) record.remarks = String(remarks).trim()

    await record.save()

    return res.json({
      message: 'Attendance updated successfully',
      attendance: record,
    })
  } catch (error) {
    console.error('Update attendance error:', error)
    return res.status(500).json({
      message: 'Unable to update attendance',
    })
  }
})

// FACULTY: Delete an attendance record
router.delete('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid attendance ID' })
    }

    const record = await Attendance.findById(req.params.id)

    if (!record) {
      return res.status(404).json({ message: 'Attendance record not found' })
    }

    const subject = await Subject.findOne({
      _id: record.subject,
      faculty: req.user.id,
    })

    if (!subject) {
      return res.status(403).json({ message: 'Access denied' })
    }

    await record.deleteOne()

    return res.json({ message: 'Attendance record deleted successfully' })
  } catch (error) {
    console.error('Delete attendance error:', error)
    return res.status(500).json({
      message: 'Unable to delete attendance',
    })
  }
})

// STUDENT: View own attendance history and percentage
router.get('/student', authMiddleware('student'), async (req, res) => {
  try {
    const records = await Attendance.find({ student: req.user.id })
      .populate('subject', 'name course department semester')
      .sort({ date: -1 })

    const total = records.length
    const present = records.filter((record) =>
      ['Present', 'Late'].includes(record.status)
    ).length

    const percentage = total
      ? Number(((present / total) * 100).toFixed(2))
      : 0

    return res.json({
      attendance: records,
      summary: {
        total,
        present,
        absent: total - present,
        percentage,
      },
    })
  } catch (error) {
    console.error('Load student attendance error:', error)
    return res.status(500).json({
      message: 'Unable to load student attendance',
    })
  }
})

export default router
