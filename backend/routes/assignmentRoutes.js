
import express from 'express'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import { randomUUID } from 'node:crypto'
import Assignment from '../models/Assignment.js'
import Subject from '../models/Subject.js'
import Student from '../models/Student.js'
import authMiddleware from '../middleware/authMiddleware.js'

const router = express.Router()

const uploadDir = path.resolve('uploads', 'assignments')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const isPdf =
      file.mimetype === 'application/pdf' &&
      path.extname(file.originalname).toLowerCase() === '.pdf'

    cb(isPdf ? null : new Error('Only PDF files are allowed'), isPdf)
  },
})

async function getFacultySubject(subjectId, facultyId) {
  return Subject.findOne({ _id: subjectId, faculty: facultyId })
}

async function getStudentAssignment(assignmentId, studentId) {
  const [assignment, student] = await Promise.all([
    Assignment.findById(assignmentId).populate('subject'),
    Student.findById(studentId),
  ])

  if (!assignment || !student || !assignment.subject) return null

  const subject = assignment.subject
  const matches =
    subject.course?.trim().toLowerCase() === student.course?.trim().toLowerCase() &&
    subject.department?.trim().toLowerCase() === student.department?.trim().toLowerCase() &&
    Number(subject.semester) === Number(student.semester)

  return matches ? { assignment, student } : null
}

// Faculty: list assignments created for their own subjects
router.get('/my', authMiddleware('faculty'), async (req, res) => {
  try {
    const assignments = await Assignment.find({ faculty: req.user.id })
      .populate('subject', 'name course department semester')
      .sort({ dueDate: 1 })

    res.json({ assignments })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load assignments' })
  }
})

// Student: list assignments for their course, department and semester
router.get('/student', authMiddleware('student'), async (req, res) => {
  try {
    const student = await Student.findById(req.user.id)

    if (!student) {
      return res.status(404).json({ message: 'Student not found' })
    }

    const subjects = await Subject.find({
      course: { $regex: `^${student.course}$`, $options: 'i' },
      department: { $regex: `^${student.department}$`, $options: 'i' },
      semester: Number(student.semester),
    }).select('_id')

    const subjectIds = subjects.map((subject) => subject._id)

    const assignments = await Assignment.find({
      subject: { $in: subjectIds },
    })
      .populate('subject', 'name course department semester')
      .sort({ dueDate: 1 })

    const results = assignments.map((assignment) => {
      const submission = assignment.submissions.find(
        (item) => String(item.student) === String(student._id)
      )

      return {
        ...assignment.toObject(),
        submissions: undefined,
        mySubmission: submission || null,
      }
    })

    res.json({ assignments: results })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load student assignments' })
  }
})

// Faculty: create assignment
router.post('/', authMiddleware('faculty'), async (req, res) => {
  try {
    const { title, description, subject, dueDate, maxMarks } = req.body

    if (!title?.trim() || !description?.trim() || !subject || !dueDate) {
      return res.status(400).json({
        message: 'Title, description, subject and due date are required',
      })
    }

    const subjectRecord = await getFacultySubject(subject, req.user.id)

    if (!subjectRecord) {
      return res.status(403).json({
        message: 'You can only create assignments for your own subjects',
      })
    }

    const due = new Date(dueDate)

    if (Number.isNaN(due.getTime())) {
      return res.status(400).json({ message: 'Invalid due date' })
    }

    const marks = Number(maxMarks ?? 100)

    if (!Number.isFinite(marks) || marks < 1) {
      return res.status(400).json({ message: 'Maximum marks must be at least 1' })
    }

    const assignment = await Assignment.create({
      title: title.trim(),
      description: description.trim(),
      subject: subjectRecord._id,
      faculty: req.user.id,
      dueDate: due,
      maxMarks: marks,
    })

    res.status(201).json({
      message: 'Assignment created successfully',
      assignment,
    })
  } catch (error) {
    res.status(500).json({ message: 'Unable to create assignment' })
  }
})

// Faculty: edit assignment details
router.put('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    })

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' })
    }

    const { title, description, subject, dueDate, maxMarks } = req.body

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: 'Title cannot be empty' })
      }
      assignment.title = title.trim()
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({ message: 'Description cannot be empty' })
      }
      assignment.description = description.trim()
    }

    if (subject !== undefined) {
      const subjectRecord = await getFacultySubject(subject, req.user.id)

      if (!subjectRecord) {
        return res.status(403).json({ message: 'Invalid subject for this faculty' })
      }

      assignment.subject = subjectRecord._id
    }

    if (dueDate !== undefined) {
      const due = new Date(dueDate)

      if (Number.isNaN(due.getTime())) {
        return res.status(400).json({ message: 'Invalid due date' })
      }

      assignment.dueDate = due
    }

    if (maxMarks !== undefined) {
      const marks = Number(maxMarks)

      if (!Number.isFinite(marks) || marks < 1) {
        return res.status(400).json({ message: 'Maximum marks must be at least 1' })
      }

      assignment.maxMarks = marks
    }

    await assignment.save()

    res.json({ message: 'Assignment updated successfully', assignment })
  } catch (error) {
    res.status(500).json({ message: 'Unable to update assignment' })
  }
})

// Faculty: delete assignment and its uploaded files
router.delete('/:id', authMiddleware('faculty'), async (req, res) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    })

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' })
    }

    for (const submission of assignment.submissions) {
      const filePath = path.join(uploadDir, submission.filename)
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
    }

    await assignment.deleteOne()

    res.json({ message: 'Assignment deleted successfully' })
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete assignment' })
  }
})

// Student: submit or replace their submission file
router.post(
  '/:id/submit',
  authMiddleware('student'),
  upload.single('document'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'Please upload a PDF document' })
      }

      const result = await getStudentAssignment(req.params.id, req.user.id)

      if (!result) {
        fs.unlinkSync(req.file.path)
        return res.status(404).json({
          message: 'Assignment not found for your course and semester',
        })
      }

      const { assignment, student } = result
      const now = new Date()

      const existing = assignment.submissions.find(
        (item) => String(item.student) === String(student._id)
      )

      if (existing) {
        const oldPath = path.join(uploadDir, existing.filename)
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath)

        existing.filename = req.file.filename
        existing.originalName = req.file.originalname
        existing.submittedAt = now
        existing.status = now > assignment.dueDate ? 'Late' : 'Submitted'
        existing.marks = null
        existing.feedback = ''
      } else {
        assignment.submissions.push({
          student: student._id,
          filename: req.file.filename,
          originalName: req.file.originalname,
          submittedAt: now,
          status: now > assignment.dueDate ? 'Late' : 'Submitted',
        })
      }

      await assignment.save()

      res.json({ message: 'Assignment submitted successfully' })
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path)
      }

      res.status(500).json({ message: 'Unable to submit assignment' })
    }
  }
)

// Faculty: list submissions for their own assignment
router.get('/:id/submissions', authMiddleware('faculty'), async (req, res) => {
  try {
    const assignment = await Assignment.findOne({
      _id: req.params.id,
      faculty: req.user.id,
    }).populate('submissions.student', 'name email enrollmentNumber')

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' })
    }

    res.json({ submissions: assignment.submissions })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load submissions' })
  }
})

// Faculty: grade a submission
router.patch(
  '/:id/submissions/:submissionId/grade',
  authMiddleware('faculty'),
  async (req, res) => {
    try {
      const assignment = await Assignment.findOne({
        _id: req.params.id,
        faculty: req.user.id,
      })

      if (!assignment) {
        return res.status(404).json({ message: 'Assignment not found' })
      }

      const submission = assignment.submissions.id(req.params.submissionId)

      if (!submission) {
        return res.status(404).json({ message: 'Submission not found' })
      }

      const { marks, feedback } = req.body

      if (marks !== undefined) {
        const score = Number(marks)

        if (
          !Number.isFinite(score) ||
          score < 0 ||
          score > assignment.maxMarks
        ) {
          return res.status(400).json({
            message: `Marks must be between 0 and ${assignment.maxMarks}`,
          })
        }

        submission.marks = score
      }

      if (feedback !== undefined) {
        submission.feedback = String(feedback).trim()
      }

      submission.status = 'Graded'

      await assignment.save()

      res.json({ message: 'Submission graded successfully', submission })
    } catch (error) {
      res.status(500).json({ message: 'Unable to grade submission' })
    }
  }
)

// Faculty or student: securely download/view a submission PDF
router.get(
  '/:id/submissions/:submissionId/file',
  async (req, res) => {
    try {
      // Role-specific middleware is applied after reading the token.
      const jwt = (await import('jsonwebtoken')).default
      const authHeader = req.headers.authorization

      if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Authentication token is required' })
      }

      const decoded = jwt.verify(
        authHeader.split(' ')[1],
        process.env.JWT_SECRET
      )

      if (!['faculty', 'student'].includes(decoded.role)) {
        return res.status(403).json({ message: 'Access denied' })
      }

      const assignment = await Assignment.findById(req.params.id)

      if (!assignment) {
        return res.status(404).json({ message: 'Assignment not found' })
      }

      const submission = assignment.submissions.id(req.params.submissionId)

      if (!submission) {
        return res.status(404).json({ message: 'Submission not found' })
      }

      if (
        decoded.role === 'faculty' &&
        String(assignment.faculty) !== String(decoded.id)
      ) {
        return res.status(403).json({ message: 'Access denied' })
      }

      if (
        decoded.role === 'student' &&
        String(submission.student) !== String(decoded.id)
      ) {
        return res.status(403).json({ message: 'Access denied' })
      }

      const filePath = path.join(uploadDir, submission.filename)

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: 'Submission file not found' })
      }

      res.setHeader('Content-Type', 'application/pdf')
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${path.basename(submission.originalName)}"`
      )

      res.sendFile(filePath)
    } catch (error) {
      res.status(401).json({ message: 'Invalid or expired token' })
    }
  }
)

router.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: 'Upload failed or file exceeds 10 MB' })
  }

  if (error) {
    return res.status(400).json({ message: error.message || 'Request failed' })
  }
})

export default router
