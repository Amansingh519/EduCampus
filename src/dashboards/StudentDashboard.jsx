import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, Clock3,
  GraduationCap, LayoutDashboard, LogOut, Bell, Video, FileText,
  Eye, Download, Upload, ArrowLeft, Home,
} from 'lucide-react'
import '../styles/student.css'
import LiveClasses from "../components/LiveClasses";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

const PAGE_INFO = {
  '/student/dashboard': { title: 'Student Dashboard', subtitle: 'Your learning at a glance' },
  '/student/subjects': { title: 'My Classes & Subjects', subtitle: 'Your subjects and study materials' },
  '/student/attendance': { title: 'Attendance', subtitle: 'Your attendance summary and records' },
  '/student/assignments': { title: 'Assignments', subtitle: 'Tasks, due dates and PDF submissions' },
  '/student/live-classes': { title: 'Live Classes', subtitle: 'Online classes and learning links' },
  '/student/timetable': { title: 'Timetable', subtitle: 'All upcoming classes in one place' },
}

export default function StudentDashboard() {
  const [student, setStudent] = useState(null)
  const [clockNow, setClockNow] = useState(() => new Date())

  const [subjects, setSubjects] = useState([])
  const [timetable, setTimetable] = useState([])
  const [loadingTimetable, setLoadingTimetable] = useState(true)
  const [timetableError, setTimetableError] = useState('')

  const [assignments, setAssignments] = useState([])
  const [loadingAssignments, setLoadingAssignments] = useState(true)
  const [assignmentError, setAssignmentError] = useState('')
  const [submissionFiles, setSubmissionFiles] = useState({})
  const [submittingAssignmentId, setSubmittingAssignmentId] = useState('')

  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [subjectError, setSubjectError] = useState('')
  const [openingMaterial, setOpeningMaterial] = useState('')
  const [materialError, setMaterialError] = useState('')

  const [attendance, setAttendance] = useState([])
  const [attendanceSummary, setAttendanceSummary] = useState({
    total: 0, present: 0, absent: 0, percentage: 0,
  })
  const [loadingAttendance, setLoadingAttendance] = useState(true)
  const [attendanceError, setAttendanceError] = useState('')

  const navigate = useNavigate()
  const location = useLocation()
  const activePath = PAGE_INFO[location.pathname] ? location.pathname : '/student/dashboard'
  const pageInfo = PAGE_INFO[activePath]

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(new Date()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('educampusToken')
    const role = localStorage.getItem('educampusRole')
    const savedStudent = localStorage.getItem('educampusStudent')

    if (!token || role !== 'student' || !savedStudent) {
      navigate('/login', { replace: true })
      return
    }

    try {
      const parsedStudent = JSON.parse(savedStudent)
      setStudent(parsedStudent)
      loadSubjects(parsedStudent, token)
      loadAssignments(token)
      loadTimetable(token)
      loadAttendance(token)
    } catch {
      localStorage.removeItem('educampusStudent')
      navigate('/login', { replace: true })
    }
  }, [navigate])

  async function loadSubjects(currentStudent, token) {
    setLoadingSubjects(true)
    setSubjectError('')
    try {
      const response = await fetch(`${API_URL}/subjects/student`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to load subjects')

      const matchingSubjects = (data.subjects || []).filter((subject) => {
        const courseMatches = subject.course?.trim().toLowerCase() === currentStudent.course?.trim().toLowerCase()
        const departmentMatches = subject.department?.trim().toLowerCase() === currentStudent.department?.trim().toLowerCase()
        const semesterMatches = Number(subject.semester) === Number(currentStudent.semester)
        return courseMatches && departmentMatches && semesterMatches
      })
      setSubjects(matchingSubjects)
    } catch (error) {
      setSubjectError(error.message || 'Unable to load subjects')
    } finally {
      setLoadingSubjects(false)
    }
  }

  async function loadTimetable(token = localStorage.getItem('educampusToken')) {
    setLoadingTimetable(true)
    setTimetableError('')
    try {
      const response = await fetch(`${API_URL}/timetable/student`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Unable to load timetable')
      const entries = Array.isArray(data.timetable) ? data.timetable : []
      setTimetable(entries.sort((a, b) => {
        const dateA = new Date(a.date).getTime()
        const dateB = new Date(b.date).getTime()
        return dateA - dateB || String(a.startTime || '').localeCompare(String(b.startTime || ''))
      }))
    } catch (error) {
      setTimetableError(error.message || 'Unable to load timetable')
      setTimetable([])
    } finally {
      setLoadingTimetable(false)
    }
  }

  async function loadAttendance(token = localStorage.getItem('educampusToken')) {
    setLoadingAttendance(true)
    setAttendanceError('')
    try {
      const response = await fetch(`${API_URL}/attendance/student`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Unable to load attendance')
      setAttendance(Array.isArray(data.attendance) ? data.attendance : [])
      setAttendanceSummary(data.summary || { total: 0, present: 0, absent: 0, percentage: 0 })
    } catch (error) {
      setAttendanceError(error.message || 'Unable to load attendance')
      setAttendance([])
      setAttendanceSummary({ total: 0, present: 0, absent: 0, percentage: 0 })
    } finally {
      setLoadingAttendance(false)
    }
  }

  function localDateKey(value) {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  function formatTime(value) {
    if (!value || !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return value || 'Time not set'
    const [hours, minutes] = value.split(':').map(Number)
    return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours >= 12 ? 'PM' : 'AM'}`
  }

  async function loadAssignments(token = localStorage.getItem('educampusToken')) {
    setLoadingAssignments(true)
    setAssignmentError('')
    try {
      const response = await fetch(`${API_URL}/assignments/student`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to load assignments')
      setAssignments(data.assignments || [])
    } catch (error) {
      setAssignmentError(error.message || 'Unable to load assignments')
    } finally {
      setLoadingAssignments(false)
    }
  }

  async function submitAssignment(assignment) {
    const file = submissionFiles[assignment._id]
    if (!file) return setAssignmentError('Please choose a PDF file before submitting.')
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf')) {
      return setAssignmentError('Only PDF files are allowed.')
    }
    if (file.size > 10 * 1024 * 1024) return setAssignmentError('PDF must be 10 MB or smaller.')

    const token = localStorage.getItem('educampusToken')
    const form = new FormData()
    form.append('document', file)
    setSubmittingAssignmentId(assignment._id)
    setAssignmentError('')
    try {
      const response = await fetch(`${API_URL}/assignments/${assignment._id}/submit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Unable to submit assignment')
      setSubmissionFiles((previous) => ({ ...previous, [assignment._id]: null }))
      await loadAssignments(token)
    } catch (error) {
      setAssignmentError(error.message || 'Unable to submit assignment')
    } finally {
      setSubmittingAssignmentId('')
    }
  }

  async function handleOpenMaterial(subject, material, mode) {
    const token = localStorage.getItem('educampusToken')
    if (!token) return navigate('/login', { replace: true })

    const materialKey = `${subject._id}-${material._id}`
    setOpeningMaterial(materialKey)
    setMaterialError('')
    const newTab = mode === 'view' ? window.open('about:blank', '_blank') : null

    try {
      const response = await fetch(`${API_URL}/subjects/${subject._id}/materials/${material._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        let message = 'Unable to open this document.'
        try {
          const data = await response.json()
          message = data.message || message
        } catch { /* non-JSON server response */ }
        throw new Error(message)
      }

      const blob = await response.blob()
      const pdfUrl = URL.createObjectURL(blob)
      if (mode === 'view') {
        if (newTab) newTab.location.href = pdfUrl
        else window.location.href = pdfUrl
        window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60 * 60 * 1000)
      } else {
        const link = document.createElement('a')
        link.href = pdfUrl
        link.download = `${(material.title || material.originalName || 'study-material').replace(/\.pdf$/i, '')}.pdf`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000)
      }
    } catch (error) {
      if (newTab && !newTab.closed) newTab.close()
      setMaterialError(error.message || 'Unable to access the study material.')
    } finally {
      setOpeningMaterial('')
    }
  }

  function getVisibleTimetable() {
    const todayKey = localDateKey(clockNow)
    const currentTime = `${String(clockNow.getHours()).padStart(2, '0')}:${String(clockNow.getMinutes()).padStart(2, '0')}`
    return timetable.filter((entry) => {
      const dayKey = localDateKey(entry.date)
      if (!dayKey) return false
      if (dayKey > todayKey) return true
      if (dayKey < todayKey) return false
      return String(entry.endTime || entry.startTime || '') > currentTime
    })
  }

  function getNextClass() {
    return getVisibleTimetable()[0] || null
  }

  function handleLogout() {
    localStorage.removeItem('educampusToken')
    localStorage.removeItem('educampusRole')
    localStorage.removeItem('educampusStudent')
    navigate('/login', { replace: true })
  }

  if (!student) return null

  const firstName = student.name?.trim().split(/\s+/)[0] || 'Student'
  const initial = firstName.charAt(0).toUpperCase()
  const nextClass = getNextClass()

  const navItems = [
    { to: '/student/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/student/subjects', label: 'My classes & subjects', icon: BookOpen },
    { to: '/student/attendance', label: 'Attendance', icon: ClipboardCheck },
    { to: '/student/assignments', label: 'Assignments', icon: FileText },
    { to: '/student/live-classes', label: 'Live classes', icon: Video },
    { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
  ]

  const PanelHeading = ({ title, subtitle, icon: Icon }) => (
    <div className="student-panel-heading">
      <div><h2>{title}</h2><p>{subtitle}</p></div>
      <Icon size={20} />
    </div>
  )

  const renderSubjects = () => (
    <section className="student-panel">
      <PanelHeading title="My classes & subjects" subtitle="Subjects matching your course and semester" icon={BookOpen} />
      {subjectError && <p role="alert" style={{ color: '#c62828' }}>{subjectError}</p>}
      {materialError && <p role="alert" style={{ color: '#c62828' }}>{materialError}</p>}
      {loadingSubjects ? <div className="student-empty-state"><p>Loading your subjects...</p></div>
        : subjects.length === 0 ? <div className="student-empty-state"><BookOpen size={25} /><strong>No matching subjects yet</strong><p>Subjects will appear when faculty adds one for your course, department and semester.</p></div>
        : <div className="student-subject-grid">
          {subjects.map((subject) => (
            <article key={subject._id} className="student-subject-card">
              <BookOpen size={22} />
              <h3>{subject.name}</h3>
              <p>{subject.course} · Semester {subject.semester}</p>
              <small>{subject.department}</small>
              <div className="student-materials">
                <h4><FileText size={18} /> Study materials (PDF)</h4>
                {!subject.materials?.length ? <p className="student-muted">No documents uploaded yet.</p>
                  : subject.materials.map((material) => {
                    const materialKey = `${subject._id}-${material._id}`
                    const isOpening = openingMaterial === materialKey
                    return <div className="student-material-item" key={material._id}>
                      <strong>{material.title || material.originalName}</strong>
                      <div className="student-action-row">
                        <button type="button" disabled={isOpening} onClick={() => handleOpenMaterial(subject, material, 'view')}><Eye size={15} />{isOpening ? 'Opening...' : 'View PDF'}</button>
                        <button type="button" disabled={isOpening} onClick={() => handleOpenMaterial(subject, material, 'download')}><Download size={15} />Download</button>
                      </div>
                    </div>
                  })}
              </div>
            </article>
          ))}
        </div>}
    </section>
  )

  const renderAttendance = () => (
    <section className="student-panel">
      <PanelHeading title="My attendance" subtitle="Subject-wise attendance records" icon={ClipboardCheck} />
      {attendanceError && <p role="alert" style={{ color: '#c62828' }}>{attendanceError}</p>}
      {loadingAttendance ? <div className="student-empty-state compact"><p>Loading attendance...</p></div> : <>
        <div className="student-summary-grid">
          <article><small>Total records</small><strong>{attendanceSummary.total}</strong></article>
          <article><small>Present / Late</small><strong>{attendanceSummary.present}</strong></article>
          <article><small>Absent</small><strong>{attendanceSummary.absent}</strong></article>
          <article><small>Attendance %</small><strong>{attendanceSummary.percentage}%</strong></article>
        </div>
        {attendance.length === 0 ? <div className="student-empty-state compact"><p>No attendance records have been marked for you yet.</p></div>
          : <div className="student-table-wrap"><table><thead><tr><th>Date</th><th>Subject</th><th>Status</th><th>Remarks</th></tr></thead>
            <tbody>{attendance.map((record) => <tr key={record._id}>
              <td>{record.date ? new Date(record.date).toLocaleDateString() : '—'}</td>
              <td>{record.subject?.name || 'Subject'}</td><td><strong>{record.status || '—'}</strong></td><td>{record.remarks || '—'}</td>
            </tr>)}</tbody></table></div>}
      </>}
      <button className="student-secondary-button" type="button" onClick={() => loadAttendance()}>Refresh attendance</button>
    </section>
  )

  const renderAssignments = () => (
    <section className="student-panel">
      <PanelHeading title="Assignments & tasks" subtitle="Your academic to-do list" icon={ClipboardCheck} />
      {assignmentError && <p role="alert" style={{ color: '#c62828' }}>{assignmentError}</p>}
      {loadingAssignments ? <p>Loading assignments...</p> : assignments.length === 0
        ? <div className="student-empty-state compact"><p>No assignments available for your course, department and semester yet.</p></div>
        : <div className="student-assignment-list">{assignments.map((assignment) => {
          const submitted = assignment.mySubmission
          return <article className="student-task" key={assignment._id}>
            <span className="task-bullet" />
            <div className="student-task-body">
              <strong>{assignment.title}</strong>
              <p>{assignment.subject?.name || 'Subject'}{assignment.description ? ` · ${assignment.description}` : ''}</p>
              <small><Clock3 size={13} /> Due {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'No due date'} · {assignment.maxMarks || 100} marks</small>
              {submitted && <p><strong>Status:</strong> {submitted.status || 'Submitted'}{submitted.marks != null ? ` · Marks: ${submitted.marks}/${assignment.maxMarks || 100}` : ''}</p>}
              <div className="student-action-row student-submit-row">
                <input type="file" accept=".pdf,application/pdf" aria-label={`PDF for ${assignment.title}`} onChange={(event) => setSubmissionFiles((previous) => ({ ...previous, [assignment._id]: event.target.files?.[0] || null }))} />
                <button type="button" disabled={submittingAssignmentId === assignment._id} onClick={() => submitAssignment(assignment)}><Upload size={14} />{submittingAssignmentId === assignment._id ? 'Submitting...' : submitted ? 'Replace submission' : 'Submit PDF'}</button>
              </div>
            </div>
            <span className="task-status">{submitted?.status || 'Pending'}</span>
          </article>
        })}</div>}
    </section>
  )

  const renderTimetable = () => {
    const visible = getVisibleTimetable()
    return <section className="student-panel student-schedule-panel">
      <PanelHeading title="Complete timetable" subtitle="All upcoming scheduled classes" icon={CalendarDays} />
      {timetableError && <p role="alert" style={{ color: '#c62828' }}>{timetableError}</p>}
      {loadingTimetable ? <div className="student-empty-state compact"><p>Loading your timetable...</p></div>
        : visible.length === 0 ? <div className="student-empty-state compact"><p>No upcoming classes. Past classes are hidden from this view.</p></div>
          : <div className="student-timetable-list">{visible.map((entry) => <article key={entry._id}>
            <div><strong>{entry.subject?.name || 'Class'}</strong>
              <p>{new Date(entry.date).toLocaleDateString()} · {entry.course || student.course} · Semester {entry.semester || student.semester}</p>
              {entry.faculty?.name && <p>Faculty: {entry.faculty.name}</p>}
              {entry.room && <small>Room: {entry.room}</small>}
              {entry.notes && <p>{entry.notes}</p>}
            </div><strong>{formatTime(entry.startTime)} – {formatTime(entry.endTime)}</strong>
          </article>)}
          <p className="student-muted">Expired classes remain saved in the database and are only hidden from this list.</p></div>}
    </section>
  }

  
const renderLiveClasses = () => (
  <LiveClasses role="student" />
);

  

  const renderOverview = () => (
    <>
      <section className="student-welcome-banner">
        <div><span>YOUR CAMPUS, CONNECTED</span><h2>Small steps make big progress.</h2><p>Keep learning, stay organised, and make the most of your day.</p></div>
        <div className="student-banner-icon"><GraduationCap size={45} /></div>
      </section>
      <section className="student-stat-grid">
        <Link to="/student/subjects" className="student-stat student-stat-link">
          <span className="student-stat-icon purple"><BookOpen size={20} /></span><span>My subjects</span><strong>{loadingSubjects ? '…' : subjects.length}</strong><small>Open your subjects →</small>
        </Link>
        <Link to="/student/attendance" className="student-stat student-stat-link">
          <span className="student-stat-icon blue"><ClipboardCheck size={20} /></span><span>Attendance</span><strong>{loadingAttendance ? '…' : `${attendanceSummary.percentage || 0}%`}</strong><small>{attendanceSummary.present || 0} present · {attendanceSummary.absent || 0} absent</small>
        </Link>
        <Link to="/student/assignments" className="student-stat student-stat-link">
          <span className="student-stat-icon green"><CheckCircle2 size={20} /></span><span>Assignments</span><strong>{loadingAssignments ? '…' : assignments.length}</strong><small>Open your assignments →</small>
        </Link>
        <Link to="/student/timetable" className="student-stat student-stat-link">
          <span className="student-stat-icon orange"><CalendarDays size={20} /></span><span>Next class</span><strong>{loadingTimetable ? '…' : nextClass ? formatTime(nextClass.startTime) : '—'}</strong><small>{nextClass ? `${nextClass.subject?.name || 'Class'} · ${new Date(nextClass.date).toLocaleDateString()}` : 'No upcoming classes'}</small>
        </Link>
      </section>
      <section className="student-panel">
        <PanelHeading title="Quick access" subtitle="Open a section to see its full details" icon={Home} />
        <div className="student-quick-grid">
          {navItems.slice(1).map(({ to, label, icon: Icon }) => <Link to={to} key={to} className="student-quick-link"><Icon size={20} /><span>{label}</span><ArrowLeft size={16} className="student-quick-arrow" /></Link>)}
        </div>
      </section>
    </>
  )

  let pageContent
  switch (activePath) {
    case '/student/subjects': pageContent = renderSubjects(); break
    case '/student/attendance': pageContent = renderAttendance(); break
    case '/student/assignments': pageContent = renderAssignments(); break
    case '/student/live-classes': pageContent = renderLiveClasses(); break
    case '/student/timetable': pageContent = renderTimetable(); break
    default: pageContent = renderOverview()
  }

  return (
    <div className="student-dashboard student-multipage">
      <aside className="student-sidebar">
        <Link to="/" className="brand student-brand"><span className="brand-mark"><BookOpen size={20} /></span><span>Edu<span className="brand-accent">Campus</span></span></Link>
        <span className="student-nav-label">STUDENT SPACE</span>
        <nav className="student-sidebar-nav">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link key={to} className={`student-nav-item ${activePath === to ? 'active' : ''}`} to={to}>
              <Icon size={18} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="student-sidebar-bottom">
          <div className="student-profile"><span className="student-profile-avatar">{initial}</span><span><strong>{student.name}</strong><small>{student.email}</small></span></div>
          <button type="button" className="student-nav-item" onClick={handleLogout}><LogOut size={18} /> Log out</button>
        </div>
      </aside>

      <main className="student-main">
        <header className="student-topbar">
          <div><span className="student-overline">YOUR LEARNING SPACE</span><h1>{pageInfo.title}</h1>
            <p>{student.course || 'Course not set'} · {student.department || 'Department not set'} · Semester {student.semester || '—'}</p>
          </div>
          <div className="student-topbar-actions">
            <Link to="/student/dashboard" className="student-home-button"><Home size={16} /> Dashboard</Link>
            <button className="student-notification" aria-label="Notifications" type="button"><Bell size={19} /></button>
          </div>
        </header>
        <p className="student-page-subtitle">{pageInfo.subtitle}</p>
        {pageContent}
        <p className="student-demo-note">Signed in as {student.email}. Your subjects, study materials, assignments, timetable and attendance load from the existing backend.</p>
      </main>
    </div>
  )
}
