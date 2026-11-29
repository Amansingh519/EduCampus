
import express from 'express'
import mongoose from 'mongoose'
import Timetable from '../models/Timetable.js'
import Subject from '../models/Subject.js'
import Student from '../models/Student.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = express.Router()

function validTime(value) {
  return typeof value === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

function validSchedule(startTime, endTime) {
  if (!validTime(startTime) || !validTime(endTime)) return false
  return startTime < endTime
}

// FACULTY: List own timetable
router.get('/my', authMiddleware('faculty'), async (req, res) => {
  try {
    const entries = await Timetable.find({ faculty: req.user.id })
      .populate('subject', 'name course department semester')
      .sort({ date: 1, startTime: 1 })

    res.json({ timetable: entries })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load timetable' })
  }
})

// FACULTY: Create class schedule
router.post('/', authMiddleware('faculty'), async (req, res) => {
  try {
    const {
      subjectId,
      date,
      startTime,
      endTime,
      room = '',
      notes = '',
    } = req.body

    if (!subjectId || !date || !startTime || !endTime) {
      return res.status(400).json({
        message: 'Subject, date, start time and end time are required',
      })
    }

    if (!mongoose.isValidObjectId(subjectId)) {
      return res.status(400).json({ message: 'Invalid subject ID' })
    }

    if (!validSchedule(startTime, endTime)) {
      return res.status(400).json({
        message: 'Enter valid times and ensure end time is after start time',
      })
    }

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({ message: 'Invalid date' })
    }

    const subject = await Subject.findOne({
      _id: subjectId,
      faculty: req.user.id,
    })

    if (!subject) {
      return res.status(403).json({
        message: 'You can only schedule your own subjects',
      })
    }

    const entry = await Timetable.create({
      subject: subject._id,
      faculty: req.user.id,
      course: subject.course,
      department: subject.department,
      semester: subject.semester,
      date: parsedDate,
      startTime,
      endTime,
      room: String(room).trim(),
      notes: String(notes).trim(),
    })

    res.status(201).json({
      message: 'Class scheduled successfully',
      timetable: entry,
    })
  } catch (error) {
    res.status(500).json({ message: 'Unable to create timetable entry' })
  }
})

// FACULTY: Edit schedule
router.put('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    const entry = await Timetable.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    })

    if (!entry) {
      return res.status(404).json({ message: 'Timetable entry not found' })
    }

    const {
      subjectId,
      date,
      startTime,
      endTime,
      room,
      notes,
    } = req.body

    if (subjectId !== undefined) {
      if (!mongoose.isValidObjectId(subjectId)) {
        return res.status(400).json({ message: 'Invalid subject ID' })
      }

      const subject = await Subject.findOne({
        _id: subjectId,
        faculty: req.user.id,
      })

      if (!subject) {
        return res.status(403).json({ message: 'Invalid subject for this faculty' })
      }

      entry.subject = subject._id
      entry.course = subject.course
      entry.department = subject.department
      entry.semester = subject.semester
    }

    if (date !== undefined) {
      const parsedDate = new Date(date)

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid date' })
      }

      entry.date = parsedDate
    }

    const nextStart = startTime ?? entry.startTime
    const nextEnd = endTime ?? entry.endTime

    if (!validSchedule(nextStart, nextEnd)) {
      return res.status(400).json({
        message: 'Enter valid times and ensure end time is after start time',
      })
    }

    entry.startTime = nextStart
    entry.endTime = nextEnd

    if (room !== undefined) entry.room = String(room).trim()
    if (notes !== undefined) entry.notes = String(notes).trim()

    await entry.save()

    res.json({ message: 'Timetable updated successfully', timetable: entry })
  } catch (error) {
    res.status(500).json({ message: 'Unable to update timetable' })
  }
})

// FACULTY: Delete schedule
router.delete('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    const entry = await Timetable.findOneAndDelete({
      _id: req.params.id,
      faculty: req.user.id,
    })

    if (!entry) {
      return res.status(404).json({ message: 'Timetable entry not found' })
    }

    res.json({ message: 'Timetable entry deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete timetable entry' })
  }
})

// STUDENT: View timetable matching own course, department and semester
router.get('/student', authMiddleware('student'), async (req, res) => {
  try {
    const student = await Student.findById(req.user.id)

    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }

    const entries = await Timetable.find({
      course: { $regex: `^${student.course}$`, $options: 'i' },
      department: { $regex: `^${student.department}$`, $options: 'i' },
      semester: Number(student.semester),
    })
      .populate('subject', 'name')
      .populate('faculty', 'name')
      .sort({ date: 1, startTime: 1 })

    res.json({ timetable: entries })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load student timetable' })
  }
})

export default router
