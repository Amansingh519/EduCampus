import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, GraduationCap,
  LayoutDashboard, LogOut, Plus, Users, Video, Bell, X, Pencil, Trash2,
  Upload, FileText, Eye, Download, Clock3,
} from 'lucide-react'
import '../styles/faculty.css'
import LiveClasses from "../components/LiveClasses";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"
const today = () => new Date().toISOString().slice(0, 10)

export default function FacultyDashboard() {
  const [faculty, setFaculty] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [loadingSubjects, setLoadingSubjects] = useState(true)
  const [showSubjectForm, setShowSubjectForm] = useState(false)
  const [editingSubjectId, setEditingSubjectId] = useState(null)
  const [savingSubject, setSavingSubject] = useState(false)
  const [deletingSubjectId, setDeletingSubjectId] = useState(null)
  const [selectedFiles, setSelectedFiles] = useState({})
  const [uploadingSubjectId, setUploadingSubjectId] = useState(null)
  const [materialTitles, setMaterialTitles] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '', course: 'B.Tech', semester: '7', department: '',
  })

  // Assignments
  const [assignments, setAssignments] = useState([])
  const [assignmentForm, setAssignmentForm] = useState({
    title: '', description: '', subject: '', dueDate: '', maxMarks: '100',
  })
  const [editingAssignmentId, setEditingAssignmentId] = useState(null)
  const [savingAssignment, setSavingAssignment] = useState(false)
  const [submissions, setSubmissions] = useState({})
  const [gradeInputs, setGradeInputs] = useState({})

  // Attendance
  const [attendanceSubject, setAttendanceSubject] = useState('')
  const [attendanceDate, setAttendanceDate] = useState(today())
  const [attendanceStudents, setAttendanceStudents] = useState([])
  const [attendanceRecords, setAttendanceRecords] = useState({})
  const [attendanceHistory, setAttendanceHistory] = useState([])
  const [savingAttendance, setSavingAttendance] = useState(false)

  // Timetable
  const [timetable, setTimetable] = useState([])
  const [timetableForm, setTimetableForm] = useState({
    subject: '', course: 'B.Tech', department: '', semester: '7',
    date: today(), startTime: '09:00', endTime: '10:00', room: '', notes: '',
  })
  const [editingTimetableId, setEditingTimetableId] = useState(null)
  const [savingTimetable, setSavingTimetable] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()
  const currentPath = location.pathname
  const activeSection = currentPath === '/faculty/classes' ? 'faculty-classes'
    : currentPath === '/faculty/attendance' ? 'faculty-attendance'
    : currentPath === '/faculty/timetable' ? 'faculty-timetable'
    : currentPath === '/faculty/live-classes' ? 'faculty-live'
    : currentPath === '/faculty/assignments' ? 'faculty-assignments'
    : 'faculty-overview'

  useEffect(() => {
    const token = localStorage.getItem('educampusToken')
    const role = localStorage.getItem('educampusRole')
    const savedFaculty = localStorage.getItem('educampusFaculty')
    if (!token || role !== 'faculty' || !savedFaculty) {
      navigate('/login', { replace: true })
      return
    }
    try {
      const parsed = JSON.parse(savedFaculty)
      setFaculty(parsed)
      setFormData(p => ({ ...p, department: parsed.department || '' }))
      setTimetableForm(p => ({
        ...p, department: parsed.department || '',
        course: parsed.course || 'B.Tech',
      }))
      loadSubjects()
      loadAssignments()
      loadTimetable()
    } catch {
      localStorage.removeItem('educampusFaculty')
      navigate('/login', { replace: true })
    }
  }, [navigate])

  async function apiRequest(url, options = {}) {
    const token = localStorage.getItem('educampusToken')
    if (!token) {
      navigate('/login', { replace: true })
      throw new Error('Please log in again.')
    }
    const isForm = options.body instanceof FormData
    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers: {
        ...(!isForm && options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.message || 'Request failed')
    return data
  }

  async function loadSubjects() {
    setLoadingSubjects(true)
    try {
      const data = await apiRequest('/subjects/my')
      setSubjects(data.subjects || [])
      if (!attendanceSubject && data.subjects?.length) setAttendanceSubject(data.subjects[0]._id)
    } catch (e) { setError(e.message || 'Unable to load subjects') }
    finally { setLoadingSubjects(false) }
  }

  async function loadAssignments() {
    try {
      const data = await apiRequest('/assignments/my')
      setAssignments(data.assignments || [])
    } catch (e) { setError(e.message || 'Unable to load assignments') }
  }

  async function loadTimetable() {
    try {
      const data = await apiRequest('/timetable/my')
      setTimetable(data.timetable || data.entries || [])
    } catch (e) { setError(e.message || 'Unable to load timetable') }
  }

  function notify(text) {
    setMessage(text)
    setError('')
  }

  function handleLogout() {
    localStorage.removeItem('educampusToken')
    localStorage.removeItem('educampusRole')
    localStorage.removeItem('educampusFaculty')
    navigate('/login', { replace: true })
  }

  function handleInputChange(e) {
    setFormData(p => ({ ...p, [e.target.name]: e.target.value }))
  }

  function resetSubjectForm() {
    setEditingSubjectId(null)
    setShowSubjectForm(false)
    setFormData({ name: '', course: 'B.Tech', semester: '7', department: faculty?.department || '' })
  }

  function startEditSubject(subject) {
    setEditingSubjectId(subject._id)
    setFormData({
      name: subject.name || '', course: subject.course || 'B.Tech',
      semester: String(subject.semester || 7), department: subject.department || '',
    })
    setShowSubjectForm(true)
    document.getElementById('faculty-classes')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function handleSaveSubject(e) {
    e.preventDefault()
    setSavingSubject(true)
    try {
      const editing = Boolean(editingSubjectId)
      const data = await apiRequest(editing ? `/subjects/${editingSubjectId}` : '/subjects', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...formData, semester: Number(formData.semester) }),
      })
      setSubjects(p => editing
        ? p.map(s => s._id === editingSubjectId ? data.subject : s)
        : [data.subject, ...p])
      notify(editing ? 'Subject updated successfully.' : 'Subject added successfully.')
      resetSubjectForm()
    } catch (e) { setError(e.message || 'Unable to save subject') }
    finally { setSavingSubject(false) }
  }

  async function handleDeleteSubject(subject) {
    if (!window.confirm(`Delete "${subject.name}"?`)) return
    setDeletingSubjectId(subject._id)
    try {
      await apiRequest(`/subjects/${subject._id}`, { method: 'DELETE' })
      setSubjects(p => p.filter(s => s._id !== subject._id))
      notify('Subject deleted successfully.')
    } catch (e) { setError(e.message || 'Unable to delete subject') }
    finally { setDeletingSubjectId(null) }
  }

  async function handleUploadMaterial(subject) {
    const file = selectedFiles[subject._id]
    if (!file) return setError('Please select a PDF file first.')
    if (file.type !== 'application/pdf' || !file.name.toLowerCase().endsWith('.pdf'))
      return setError('Only PDF documents are allowed.')
    if (file.size > 10 * 1024 * 1024) return setError('PDF must be 10 MB or smaller.')
    setUploadingSubjectId(subject._id)
    try {
      const form = new FormData()
      form.append('document', file)
      form.append('title', materialTitles[subject._id]?.trim() || file.name)
      const data = await apiRequest(`/subjects/${subject._id}/materials`, { method: 'POST', body: form })
      setSubjects(p => p.map(s => s._id === subject._id
        ? { ...s, materials: [...(s.materials || []), data.material] } : s))
      setSelectedFiles(p => ({ ...p, [subject._id]: null }))
      setMaterialTitles(p => ({ ...p, [subject._id]: '' }))
      notify(`PDF uploaded successfully for ${subject.name}.`)
    } catch (e) { setError(e.message || 'Unable to upload PDF') }
    finally { setUploadingSubjectId(null) }
  }

  async function handleOpenMaterial(subject, material, download = false) {
    const tab = download ? null : window.open('about:blank', '_blank')
    try {
      const token = localStorage.getItem('educampusToken')
      const response = await fetch(`${API_URL}/subjects/${subject._id}/materials/${material._id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.message || 'Unable to open PDF')
      }
      const blobUrl = URL.createObjectURL(await response.blob())
      if (download) {
        const a = document.createElement('a')
        a.href = blobUrl
        a.download = material.originalName || material.title || 'notes.pdf'
        document.body.appendChild(a); a.click(); a.remove()
      } else if (tab) tab.location.href = blobUrl
      else throw new Error('Allow pop-ups to view the PDF.')
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
    } catch (e) {
      tab?.close()
      setError(e.message || 'Unable to open PDF')
    }
  }

  // Assignment actions
  function resetAssignmentForm() {
    setEditingAssignmentId(null)
    setAssignmentForm({ title: '', description: '', subject: subjects[0]?._id || '', dueDate: '', maxMarks: '100' })
  }

  function startEditAssignment(a) {
    setEditingAssignmentId(a._id)
    setAssignmentForm({
      title: a.title || '', description: a.description || '',
      subject: a.subject?._id || a.subject || '',
      dueDate: a.dueDate ? String(a.dueDate).slice(0, 10) : '',
      maxMarks: String(a.maxMarks || 100),
    })
    document.getElementById('faculty-assignments')?.scrollIntoView({ behavior: 'smooth' })
  }

  async function saveAssignment(e) {
    e.preventDefault()
    setSavingAssignment(true)
    try {
      const editing = Boolean(editingAssignmentId)
      const data = await apiRequest(editing ? `/assignments/${editingAssignmentId}` : '/assignments', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...assignmentForm, maxMarks: Number(assignmentForm.maxMarks) }),
      })
      if (editing) {
        setAssignments(p => p.map(a => a._id === editingAssignmentId ? (data.assignment || data) : a))
      } else {
        setAssignments(p => [data.assignment || data, ...p])
      }
      notify(editing ? 'Assignment updated.' : 'Assignment created.')
      resetAssignmentForm()
    } catch (e) { setError(e.message || 'Unable to save assignment') }
    finally { setSavingAssignment(false) }
  }

  async function deleteAssignment(a) {
    if (!window.confirm(`Delete assignment "${a.title}"?`)) return
    try {
      await apiRequest(`/assignments/${a._id}`, { method: 'DELETE' })
      setAssignments(p => p.filter(item => item._id !== a._id))
      notify('Assignment deleted.')
    } catch (e) { setError(e.message || 'Unable to delete assignment') }
  }

  async function loadSubmissions(a) {
    try {
      const data = await apiRequest(`/assignments/${a._id}/submissions`)
      setSubmissions(p => ({ ...p, [a._id]: data.submissions || [] }))
    } catch (e) { setError(e.message || 'Unable to load submissions') }
  }

  async function gradeSubmission(a, submission) {
    const values = gradeInputs[submission._id] || {}
    try {
      await apiRequest(`/assignments/${a._id}/submissions/${submission._id}/grade`, {
        method: 'PATCH',
        body: JSON.stringify({ marks: Number(values.marks), feedback: values.feedback || '' }),
      })
      notify('Submission graded successfully.')
      await loadSubmissions(a)
    } catch (e) { setError(e.message || 'Unable to grade submission') }
  }

  // Attendance actions
  async function loadAttendanceStudents() {
    if (!attendanceSubject) return setError('Please select a subject.')
    try {
      const data = await apiRequest(`/attendance/students/${attendanceSubject}`)
      const list = data.students || []
      setAttendanceStudents(list)
      const next = {}
      list.forEach(s => { next[s._id] = 'Present' })
      setAttendanceRecords(next)
      await loadAttendanceHistory()
    } catch (e) { setError(e.message || 'Unable to load students. Check the attendance API response.') }
  }

  async function saveAttendance() {
    if (!attendanceSubject || !attendanceStudents.length) return setError('Load students before saving attendance.')
    setSavingAttendance(true)
    try {
      await apiRequest('/attendance', {
        method: 'POST',
        body: JSON.stringify({
          subject: attendanceSubject,
          date: attendanceDate,
          records: attendanceStudents.map(student => ({
            student: student._id,
            status: attendanceRecords[student._id] || 'Present',
          })),
        }),
      })
      notify('Attendance saved successfully.')
      await loadAttendanceHistory()
    } catch (e) { setError(e.message || 'Unable to save attendance') }
    finally { setSavingAttendance(false) }
  }

  async function loadAttendanceHistory() {
    if (!attendanceSubject) return setError('Please select a subject.')
    if (!attendanceDate) return setError('Please select an attendance date.')
    try {
      const data = await apiRequest(
        `/attendance/subject/${attendanceSubject}?date=${encodeURIComponent(attendanceDate)}`
      )
      setAttendanceHistory(data.attendance || data.records || [])
      setError('')
    } catch (e) { setError(e.message || 'Unable to load attendance history') }
  }

  // Timetable actions
  function startEditTimetable(item) {
    setEditingTimetableId(item._id)
    setTimetableForm({
      subject: item.subject?._id || item.subject || '',
      course: item.course || 'B.Tech',
      department: item.department || faculty?.department || '',
      semester: String(item.semester || 7),
      date: item.date ? String(item.date).slice(0, 10) : today(),
      startTime: item.startTime || '09:00', endTime: item.endTime || '10:00',
      room: item.room || '', notes: item.notes || '',
    })
  }

  function resetTimetableForm() {
    setEditingTimetableId(null)
    setTimetableForm({
      subject: subjects[0]?._id || '', course: 'B.Tech',
      department: faculty?.department || '', semester: '7',
      date: today(), startTime: '09:00', endTime: '10:00', room: '', notes: '',
    })
  }

  async function saveTimetable(e) {
    e.preventDefault()
    setSavingTimetable(true)
    try {
      const editing = Boolean(editingTimetableId)
      const data = await apiRequest(editing ? `/timetable/${editingTimetableId}` : '/timetable', {
        method: editing ? 'PUT' : 'POST',
        // Backend expects subjectId; the form state stores the selected ID as `subject`.
        body: JSON.stringify({
          subjectId: timetableForm.subject,
          course: timetableForm.course,
          department: timetableForm.department,
          semester: Number(timetableForm.semester),
          date: timetableForm.date,
          startTime: timetableForm.startTime,
          endTime: timetableForm.endTime,
          room: timetableForm.room,
          notes: timetableForm.notes,
        }),
      })
      const saved = data.entry || data.timetable || data
      if (editing) setTimetable(p => p.map(t => t._id === editingTimetableId ? saved : t))
      else setTimetable(p => [saved, ...p])
      notify(editing ? 'Timetable entry updated.' : 'Class added to timetable.')
      resetTimetableForm()
    } catch (e) { setError(e.message || 'Unable to save timetable entry') }
    finally { setSavingTimetable(false) }
  }

  async function deleteTimetable(item) {
    if (!window.confirm('Delete this timetable entry?')) return
    try {
      await apiRequest(`/timetable/${item._id}`, { method: 'DELETE' })
      setTimetable(p => p.filter(t => t._id !== item._id))
      notify('Timetable entry deleted.')
    } catch (e) { setError(e.message || 'Unable to delete timetable entry') }
  }

  if (!faculty) return null
  const firstName = faculty.name?.trim().split(/\s+/)[0] || 'Faculty'
  const initial = firstName.charAt(0).toUpperCase()
  const fieldStyle = { width: '100%', padding: '10px', marginTop: '6px', border: '1px solid #dfe7ef', borderRadius: '8px', boxSizing: 'border-box', font: 'inherit' }
  const buttonStyle = { border: 0, cursor: 'pointer', opacity: 1 }
  const subjectName = id => subjects.find(s => s._id === (id?._id || id))?.name || 'Subject'

  return (
    <div className="faculty-dashboard">
      <aside className="faculty-sidebar">
        <Link to="/" className="brand faculty-brand">
          <span className="brand-mark"><BookOpen size={20} /></span>
          <span>Edu<span className="brand-accent">Campus</span></span>
        </Link>
        <span className="faculty-nav-label">FACULTY SPACE</span>
        {[
          ['/faculty/dashboard', 'faculty-overview', LayoutDashboard, 'Overview'],
          ['/faculty/classes', 'faculty-classes', BookOpen, 'My classes'],
          ['/faculty/attendance', 'faculty-attendance', CheckCircle2, 'Attendance'],
          ['/faculty/timetable', 'faculty-timetable', CalendarDays, 'Timetable'],
          ['/faculty/live-classes', 'faculty-live', Video, 'Live classes'],
          ['/faculty/assignments', 'faculty-assignments', ClipboardCheck, 'Assignments'],
        ].map(([path, id, Icon, label]) => (
          <Link key={id} to={path} className={`faculty-nav-item ${activeSection === id ? 'active' : ''}`}>
            <Icon size={18} /> {label}
          </Link>
        ))}
        <div className="faculty-sidebar-bottom">
          <div className="faculty-profile">
            <span className="faculty-profile-avatar">{initial}</span>
            <span><strong>{faculty.name}</strong><small>{faculty.email}</small></span>
          </div>
          <button type="button" className="faculty-nav-item" onClick={handleLogout}><LogOut size={18} /> Log out</button>
        </div>
      </aside>

      <main className="faculty-main">
        <header className="faculty-topbar">
          <div>
            <span className="faculty-overline">FACULTY WORKSPACE</span>
            <h1>Welcome, {firstName}! <span>👋</span></h1>
            <p>{faculty.department || 'Department not assigned'} · Manage your teaching activities from one place.</p>
          </div>
          <button className="faculty-notification" aria-label="Notifications" type="button"><Bell size={19} /></button>
        </header>

        {(message || error) && (
          <div className={`faculty-alert ${error ? 'error' : 'success'}`} role={error ? 'alert' : 'status'}>
            {error || message}
            <button type="button" onClick={() => { setMessage(''); setError('') }} aria-label="Dismiss"><X size={16} /></button>
          </div>
        )}

        {activeSection === 'faculty-overview' && (
          <>
        <section className="faculty-welcome-banner">
          <div>
            <span>TEACHING, SIMPLIFIED</span><h2>Make every class count.</h2>
            <p>Organise learning resources, support your students, and keep classes moving.</p>
            <Link className="faculty-banner-button" to="/faculty/classes"><Plus size={17} /> Manage subjects</Link>
          </div>
          <div className="faculty-banner-art"><GraduationCap size={46} /></div>
        </section>

        <section className="faculty-stat-grid">
          <Link className="faculty-stat faculty-stat-link" to="/faculty/attendance" aria-label="Open attendance management">
            <span className="faculty-stat-icon purple"><Users size={20} /></span><span>My students</span><strong>{attendanceStudents.length || '—'}</strong><small>Students in selected subject</small>
          </Link>
          <Link className="faculty-stat faculty-stat-link" to="/faculty/classes" aria-label="Open my classes">
            <span className="faculty-stat-icon blue"><BookOpen size={20} /></span><span>My classes</span><strong>{subjects.length}</strong><small>Subjects added by you</small>
          </Link>
          <Link className="faculty-stat faculty-stat-link" to="/faculty/assignments" aria-label="Open assignments">
            <span className="faculty-stat-icon green"><ClipboardCheck size={20} /></span><span>Assignments</span><strong>{assignments.length}</strong><small>Assignments created</small>
          </Link>
          <Link className="faculty-stat faculty-stat-link" to="/faculty/timetable" aria-label="Open timetable">
            <span className="faculty-stat-icon orange"><CalendarDays size={20} /></span><span>Timetable entries</span><strong>{timetable.length}</strong><small>Scheduled classes</small>
          </Link>
        </section>

        <section className="faculty-panel">
            <div className="faculty-panel-heading">
              <div><h2>Quick access</h2><p>Open a section to manage your teaching activities</p></div>
              <LayoutDashboard size={21} />
            </div>
            <div className="faculty-quick-grid">
              {[
                ['/faculty/classes', BookOpen, 'My classes'],
                ['/faculty/attendance', CheckCircle2, 'Attendance'],
                ['/faculty/assignments', ClipboardCheck, 'Assignments'],
                ['/faculty/timetable', CalendarDays, 'Timetable'],
                ['/faculty/live-classes', Video, 'Live classes'],
              ].map(([path, Icon, label]) => (
                <Link className="faculty-quick-link" to={path} key={path}>
                  <Icon size={20} /><span>{label}</span><span className="faculty-quick-arrow">→</span>
                </Link>
              ))}
            </div>
          </section>
          </>
        )}

        {activeSection === 'faculty-classes' && (
          <>
        <section className="faculty-panel" id="faculty-classes">
          <div className="faculty-panel-heading">
            <div><h2>My classes & subjects</h2><p>Manage subjects and upload student study materials</p></div>
            <button type="button" className="faculty-banner-button" onClick={() => {
              if (showSubjectForm) resetSubjectForm()
              else { setEditingSubjectId(null); setFormData({ name: '', course: 'B.Tech', semester: '7', department: faculty.department || '' }); setShowSubjectForm(true) }
            }}>{showSubjectForm ? <X size={17} /> : <Plus size={17} />}{showSubjectForm ? 'Close form' : 'Add subject'}</button>
          </div>

          {showSubjectForm && <form className="faculty-form-grid" onSubmit={handleSaveSubject}>
            <label>Subject name *<input style={fieldStyle} name="name" value={formData.name} onChange={handleInputChange} required maxLength={100} placeholder="Java Programming" /></label>
            <label>Course *<input style={fieldStyle} name="course" value={formData.course} onChange={handleInputChange} required placeholder="B.Tech" /></label>
            <label>Semester *<select style={fieldStyle} name="semester" value={formData.semester} onChange={handleInputChange}>{Array.from({ length: 8 }, (_, i) => i + 1).map(n => <option key={n} value={n}>Semester {n}</option>)}</select></label>
            <label>Department *<input style={fieldStyle} name="department" value={formData.department} onChange={handleInputChange} required placeholder="Computer Science" /></label>
            <div className="faculty-form-actions"><button className="faculty-banner-button" disabled={savingSubject}>{savingSubject ? 'Saving...' : editingSubjectId ? 'Save changes' : 'Save subject'}</button>{editingSubjectId && <button type="button" className="faculty-secondary-button" onClick={resetSubjectForm}>Cancel</button>}</div>
          </form>}

          {loadingSubjects ? <p>Loading subjects...</p> : !subjects.length ? (
            <div className="faculty-empty-state"><span><BookOpen size={25} /></span><strong>No subjects added yet</strong><p>Click “Add subject” to create your first subject.</p></div>
          ) : <div className="faculty-subject-grid">
            {subjects.map(subject => <article className="faculty-subject-card" key={subject._id}>
              <BookOpen size={22} /><h3>{subject.name}</h3><p>{subject.course} · Semester {subject.semester}</p><small>{subject.department}</small>
              <div className="faculty-action-row">
                <button className="faculty-banner-button" type="button" onClick={() => startEditSubject(subject)}><Pencil size={15} /> Edit</button>
                <button className="faculty-secondary-button" type="button" disabled={deletingSubjectId === subject._id} onClick={() => handleDeleteSubject(subject)}><Trash2 size={15} />{deletingSubjectId === subject._id ? 'Deleting...' : 'Delete'}</button>
              </div>
              <div className="faculty-materials">
                <h4><Upload size={17} /> Study materials (PDF)</h4>
                <label>Document title<input style={fieldStyle} value={materialTitles[subject._id] || ''} onChange={e => setMaterialTitles(p => ({ ...p, [subject._id]: e.target.value }))} placeholder="Unit 1 notes" maxLength={150} /></label>
                <input className="faculty-file-input" type="file" accept=".pdf,application/pdf" onChange={e => setSelectedFiles(p => ({ ...p, [subject._id]: e.target.files?.[0] || null }))} />
                {selectedFiles[subject._id] && <small className="faculty-file-name">Selected: {selectedFiles[subject._id].name}</small>}
                <button type="button" className="faculty-banner-button" disabled={uploadingSubjectId === subject._id} onClick={() => handleUploadMaterial(subject)}><Upload size={15} />{uploadingSubjectId === subject._id ? 'Uploading...' : 'Upload PDF'}</button>
                <strong className="faculty-doc-count">Uploaded documents ({subject.materials?.length || 0})</strong>
                {!subject.materials?.length ? <p className="faculty-muted">No documents uploaded yet.</p> : subject.materials.map(material => (
                  <div className="faculty-document-row" key={material._id}><FileText size={19} /><span>{material.title || material.originalName}</span>
                    <button type="button" title="View PDF" onClick={() => handleOpenMaterial(subject, material)}><Eye size={17} /></button>
                    <button type="button" title="Download PDF" onClick={() => handleOpenMaterial(subject, material, true)}><Download size={17} /></button>
                  </div>
                ))}
              </div>
            </article>)}
          </div>}
        </section>
          </>
        )}

        {activeSection === 'faculty-attendance' && (
          <>
        <section className="faculty-panel" id="faculty-attendance">
          <div className="faculty-panel-heading"><div><h2>Attendance management</h2><p>Select a subject and mark each student's status for a date</p></div><CheckCircle2 size={21} /></div>
          <div className="faculty-form-grid faculty-form-grid-3">
            <label>Subject<select style={fieldStyle} value={attendanceSubject} onChange={e => setAttendanceSubject(e.target.value)}><option value="">Select subject</option>{subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
            <label>Attendance date<input style={fieldStyle} type="date" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} /></label>
            <div className="faculty-form-actions"><button type="button" className="faculty-banner-button" onClick={loadAttendanceStudents}><Users size={16} /> Load students</button><button type="button" className="faculty-secondary-button" onClick={loadAttendanceHistory}><CalendarDays size={16} /> Show attendance</button></div>
          </div>
          {attendanceStudents.length > 0 && <>
            <div className="faculty-table-wrap"><table className="faculty-table"><thead><tr><th>Student</th><th>Email / ID</th><th>Attendance status</th></tr></thead><tbody>
              {attendanceStudents.map(s => <tr key={s._id}><td>{s.name || s.fullName || 'Student'}</td><td>{s.email || s.enrollmentNumber || s._id}</td><td><select style={fieldStyle} value={attendanceRecords[s._id] || 'Present'} onChange={e => setAttendanceRecords(p => ({ ...p, [s._id]: e.target.value }))}><option>Present</option><option>Absent</option><option>Late</option></select></td></tr>)}
            </tbody></table></div>
            <button className="faculty-banner-button faculty-save-attendance" type="button" disabled={savingAttendance} onClick={saveAttendance}>{savingAttendance ? 'Saving...' : 'Save attendance'}</button>
          </>}
          <h3 className="faculty-subheading">Attendance history</h3>
          {!attendanceHistory.length ? <p className="faculty-muted">No attendance records found for this subject and date. Choose a date and click “Show attendance”.</p> : <div className="faculty-table-wrap"><table className="faculty-table"><thead><tr><th>Date</th><th>Student</th><th>Status</th><th>Subject</th></tr></thead><tbody>
            {attendanceHistory.map((r, i) => <tr key={r._id || i}><td>{r.date ? String(r.date).slice(0, 10) : '—'}</td><td>{r.student?.name || r.student?.email || r.student?.enrollmentNumber || 'Student'}</td><td><span className={`faculty-status ${String(r.status || '').toLowerCase()}`}>{r.status}</span></td><td>{subjectName(r.subject)}</td></tr>)}
          </tbody></table></div>}
        </section>
          </>
        )}

        {activeSection === 'faculty-assignments' && (
          <>
        <section className="faculty-panel" id="faculty-assignments">
          <div className="faculty-panel-heading"><div><h2>Assignments</h2><p>Create assignments, review submissions, and record marks</p></div><ClipboardCheck size={21} /></div>
          <form className="faculty-form-grid" onSubmit={saveAssignment}>
            <label>Assignment title *<input style={fieldStyle} required maxLength={150} value={assignmentForm.title} onChange={e => setAssignmentForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. DSA Practice Set 1" /></label>
            <label>Subject *<select style={fieldStyle} required value={assignmentForm.subject} onChange={e => setAssignmentForm(p => ({ ...p, subject: e.target.value }))}><option value="">Select subject</option>{subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
            <label>Due date *<input style={fieldStyle} required type="date" min={today()} value={assignmentForm.dueDate} onChange={e => setAssignmentForm(p => ({ ...p, dueDate: e.target.value }))} /></label>
            <label>Maximum marks *<input style={fieldStyle} required type="number" min="1" max="1000" value={assignmentForm.maxMarks} onChange={e => setAssignmentForm(p => ({ ...p, maxMarks: e.target.value }))} /></label>
            <label className="faculty-full-width">Description<textarea style={fieldStyle} rows="3" value={assignmentForm.description} onChange={e => setAssignmentForm(p => ({ ...p, description: e.target.value }))} placeholder="Instructions for students" /></label>
            <div className="faculty-form-actions"><button className="faculty-banner-button" disabled={savingAssignment}>{savingAssignment ? 'Saving...' : editingAssignmentId ? 'Update assignment' : 'Create assignment'}</button>{editingAssignmentId && <button type="button" className="faculty-secondary-button" onClick={resetAssignmentForm}>Cancel edit</button>}</div>
          </form>
          <h3 className="faculty-subheading">Your assignments ({assignments.length})</h3>
          {!assignments.length ? <div className="faculty-empty-state"><span><ClipboardCheck size={25} /></span><strong>No assignments yet</strong><p>Create your first assignment using the form above.</p></div> : assignments.map(a => <article className="faculty-list-card" key={a._id}>
            <div className="faculty-list-card-top"><div><h3>{a.title}</h3><p>{subjectName(a.subject)} · Due {a.dueDate ? String(a.dueDate).slice(0, 10) : 'No due date'} · {a.maxMarks || 100} marks</p></div><div className="faculty-action-row"><button type="button" className="faculty-secondary-button" onClick={() => startEditAssignment(a)}><Pencil size={14} /> Edit</button><button type="button" className="faculty-secondary-button" onClick={() => deleteAssignment(a)}><Trash2 size={14} /> Delete</button><button type="button" className="faculty-banner-button" onClick={() => loadSubmissions(a)}><Eye size={14} /> Submissions</button></div></div>
            {a.description && <p className="faculty-assignment-description">{a.description}</p>}
            {submissions[a._id] && <div className="faculty-submissions">
              {!submissions[a._id].length ? <p className="faculty-muted">No submissions yet.</p> : submissions[a._id].map(sub => <div className="faculty-submission-row" key={sub._id}>
                <div className="faculty-submission-info"><strong>{sub.student?.name || sub.student?.email || 'Student'}</strong><small>{sub.originalName || sub.filename || 'PDF submitted'} · {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : ''}</small></div>
                <label>Marks<input style={fieldStyle} type="number" min="0" max={a.maxMarks || 100} value={gradeInputs[sub._id]?.marks ?? sub.marks ?? ''} onChange={e => setGradeInputs(p => ({ ...p, [sub._id]: { ...p[sub._id], marks: e.target.value } }))} /></label>
                <label>Feedback<input style={fieldStyle} value={gradeInputs[sub._id]?.feedback ?? sub.feedback ?? ''} onChange={e => setGradeInputs(p => ({ ...p, [sub._id]: { ...p[sub._id], feedback: e.target.value } }))} placeholder="Optional feedback" /></label>
                <button type="button" className="faculty-banner-button" onClick={() => gradeSubmission(a, sub)}>Save grade</button>
              </div>)}
            </div>}
          </article>)}
        </section>
          </>
        )}

        {activeSection === 'faculty-timetable' && (
          <>
        <section className="faculty-panel" id="faculty-timetable">
          <div className="faculty-panel-heading"><div><h2>Timetable</h2><p>Schedule and manage your classes</p></div><CalendarDays size={21} /></div>
          <form className="faculty-form-grid" onSubmit={saveTimetable}>
            <label>Subject *<select style={fieldStyle} required value={timetableForm.subject} onChange={e => setTimetableForm(p => ({ ...p, subject: e.target.value }))}><option value="">Select subject</option>{subjects.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}</select></label>
            <label>Course *<input style={fieldStyle} required value={timetableForm.course} onChange={e => setTimetableForm(p => ({ ...p, course: e.target.value }))} /></label>
            <label>Department *<input style={fieldStyle} required value={timetableForm.department} onChange={e => setTimetableForm(p => ({ ...p, department: e.target.value }))} /></label>
            <label>Semester *<select style={fieldStyle} value={timetableForm.semester} onChange={e => setTimetableForm(p => ({ ...p, semester: e.target.value }))}>{Array.from({ length: 8 }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}</select></label>
            <label>Date *<input style={fieldStyle} required type="date" value={timetableForm.date} onChange={e => setTimetableForm(p => ({ ...p, date: e.target.value }))} /></label>
            <label>Start time *<input style={fieldStyle} required type="time" value={timetableForm.startTime} onChange={e => setTimetableForm(p => ({ ...p, startTime: e.target.value }))} /></label>
            <label>End time *<input style={fieldStyle} required type="time" value={timetableForm.endTime} onChange={e => setTimetableForm(p => ({ ...p, endTime: e.target.value }))} /></label>
            <label>Room / Lab<input style={fieldStyle} value={timetableForm.room} onChange={e => setTimetableForm(p => ({ ...p, room: e.target.value }))} placeholder="e.g. Lab 2" /></label>
            <label className="faculty-full-width">Notes<input style={fieldStyle} value={timetableForm.notes} onChange={e => setTimetableForm(p => ({ ...p, notes: e.target.value }))} placeholder="Optional details" /></label>
            <div className="faculty-form-actions"><button className="faculty-banner-button" disabled={savingTimetable}>{savingTimetable ? 'Saving...' : editingTimetableId ? 'Update class' : 'Add to timetable'}</button>{editingTimetableId && <button type="button" className="faculty-secondary-button" onClick={resetTimetableForm}>Cancel edit</button>}</div>
          </form>
          <h3 className="faculty-subheading">Scheduled classes ({timetable.length})</h3>
          {!timetable.length ? <p className="faculty-muted">No classes scheduled yet.</p> : <div className="faculty-table-wrap"><table className="faculty-table"><thead><tr><th>Date</th><th>Time</th><th>Subject</th><th>Class</th><th>Room</th><th>Actions</th></tr></thead><tbody>
            {[...timetable].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(item => <tr key={item._id}><td>{item.date ? String(item.date).slice(0, 10) : '—'}</td><td>{item.startTime}–{item.endTime}</td><td>{subjectName(item.subject)}</td><td>{item.course} · Sem {item.semester}<br />{item.department}</td><td>{item.room || '—'}</td><td><div className="faculty-action-row"><button type="button" className="faculty-secondary-button" onClick={() => startEditTimetable(item)}><Pencil size={14} /> Edit</button><button type="button" className="faculty-secondary-button" onClick={() => deleteTimetable(item)}><Trash2 size={14} /> Delete</button></div></td></tr>)}
          </tbody></table></div>}
        </section>
          </>
        )}

        
{activeSection === 'faculty-live' && (
  <section className="faculty-panel" id="faculty-live">
    <LiveClasses role="faculty" />
  </section>
)}


        <p className="faculty-demo-note">Signed in as {faculty.email}. Your dashboard uses the EduCampus backend.</p>
      </main>
    </div>
  )
}
