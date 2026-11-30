
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/admin.css'

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

const navigationItems = [
  { id: 'overview', icon: '▦', label: 'Dashboard' },
  { id: 'faculty', icon: '♙', label: 'Faculty Approval' },
  { id: 'students', icon: '♧', label: 'Students' },
  { id: 'allFaculty', icon: '♙', label: 'All Faculty' },
  { id: 'subjects', icon: '▤', label: 'Subjects' },
]

const emptyStats = {
  totalStudents: 0,
  totalFaculty: 0,
  pendingFaculty: 0,
  approvalQueue: 0,
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const token = localStorage.getItem('educampusToken')
  const role = localStorage.getItem('educampusRole')

  const [activePage, setActivePage] = useState('overview')
  const [stats, setStats] = useState(emptyStats)
  const [faculty, setFaculty] = useState([])
  const [students, setStudents] = useState([])
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [updatingId, setUpdatingId] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Request failed')
    }

    return data
  }, [token])

  const loadStats = useCallback(async () => {
    const data = await request('/admin/stats')
    setStats({ ...emptyStats, ...data.stats })
  }, [request])

  const loadStudents = useCallback(async () => {
    const data = await request('/admin/students')
    setStudents(data.students || [])
  }, [request])

  const loadFaculty = useCallback(async () => {
    const data = await request('/admin/faculty')
    setFaculty(data.faculty || [])
  }, [request])

  const loadPendingFaculty = useCallback(async () => {
    const data = await request('/admin/faculty/pending')
    setFaculty(data.faculty || [])
  }, [request])

  const refreshPage = useCallback(async () => {
    setLoading(true)
    setMessage('')

    try {
      if (activePage === 'students') {
        await loadStudents()
      } else if (activePage === 'allFaculty') {
        await loadFaculty()
      } else if (activePage === 'faculty') {
        await loadPendingFaculty()
      } else {
        await Promise.all([loadStats(), loadPendingFaculty()])
      }

      await loadStats()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }, [
    activePage,
    loadStudents,
    loadFaculty,
    loadPendingFaculty,
    loadStats,
  ])

  useEffect(() => {
    if (!token || role !== 'admin') {
      navigate('/login', { replace: true })
      return
    }

    refreshPage()
  }, [token, role, navigate, refreshPage])

  function openPage(page) {
    setActivePage(page)
    setSelectedRecord(null)
    setSearch('')
    setMessage('')
    setSidebarOpen(false)
  }

  async function openProfile(type, id) {
    setLoading(true)
    setMessage('')

    try {
      const path = type === 'student'
        ? `/admin/students/${id}`
        : `/admin/faculty/details/${id}`

      const data = await request(path)

      setSelectedRecord({
        type,
        record: type === 'student' ? data.student : data.faculty,
      })
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  async function updateFacultyStatus(id, status) {
    setUpdatingId(id)
    setMessage('')

    try {
      const data = await request(`/admin/faculty/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })

      setFaculty((previous) => previous.filter((item) => item._id !== id))
      setMessage(data.message || `Faculty ${status} successfully.`)
      await loadStats()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUpdatingId('')
    }
  }

  function logout() {
    ;[
      'educampusToken',
      'educampusRole',
      'educampusStudent',
      'educampusFaculty',
      'educampusAdmin',
    ].forEach((key) => localStorage.removeItem(key))

    navigate('/login', { replace: true })
  }

  const pageTitle =
    navigationItems.find((item) => item.id === activePage)?.label || 'Dashboard'

  const searchRecords = (records, fields) => records.filter((item) =>
    fields.some((field) =>
      String(item[field] ?? '').toLowerCase().includes(search.toLowerCase())
    )
  )

  const filteredStudents = searchRecords(students, [
    'name', 'email', 'enrollmentNumber', 'department', 'course',
  ])

  const filteredFaculty = searchRecords(faculty, [
    'name', 'email', 'employeeId', 'department', 'approvalStatus',
  ])

  if (!token || role !== 'admin') return null

  const statCards = [
    {
      label: 'Pending Faculty',
      value: stats.pendingFaculty,
      icon: '♙',
      color: 'purple',
      page: 'faculty',
      description: 'Awaiting approval',
    },
    {
      label: 'Approval Queue',
      value: stats.approvalQueue,
      icon: '✓',
      color: 'blue',
      page: 'faculty',
      description: 'Requests to review',
    },
    {
      label: 'Total Students',
      value: stats.totalStudents,
      icon: '♧',
      color: 'green',
      page: 'students',
      description: 'Registered students',
    },
    {
      label: 'Total Faculty',
      value: stats.totalFaculty,
      icon: '♙',
      color: 'orange',
      page: 'allFaculty',
      description: 'All registered faculty',
    },
  ]

  return (
    <div className="admin-layout">
      {sidebarOpen && (
        <button
          className="admin-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`admin-sidebar ${sidebarOpen ? 'admin-sidebar-open' : ''}`}>
        <button className="admin-brand" onClick={() => openPage('overview')}>
          <span className="admin-brand-icon">E</span>
          <span className="admin-brand-copy">
            <strong>EduCampus</strong>
            <small>ADMINISTRATION</small>
          </span>
        </button>

        <div className="admin-nav-heading">WORKSPACE</div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`admin-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => openPage(item.id)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <button className="admin-logout" onClick={logout}>
            <span className="admin-nav-icon">↪</span>
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              className="admin-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              ☰
            </button>
            <div>
              <div className="admin-breadcrumb">EduCampus / {pageTitle}</div>
              <h1>{selectedRecord ? 'Profile Details' : pageTitle}</h1>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-online-status"><span /> Admin Portal</div>
            <div className="admin-profile">
              <div className="admin-avatar">A</div>
              <div className="admin-profile-copy">
                <strong>Administrator</strong>
                <small>Super Admin</small>
              </div>
            </div>
          </div>
        </header>

        <div className="admin-content">
          {message && (
            <div className="admin-message" role="status">
              <span>{message}</span>
              <button onClick={() => setMessage('')} aria-label="Dismiss">×</button>
            </div>
          )}

          {selectedRecord ? (
            <section className="admin-panel admin-detail-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>{selectedRecord.record.name || 'Profile'}</h2>
                  <p>
                    {selectedRecord.type === 'student' ? 'Student profile' : 'Faculty profile'}
                  </p>
                </div>
                <button
                  className="admin-button admin-button-light"
                  onClick={() => setSelectedRecord(null)}
                >
                  ← Back to list
                </button>
              </div>

              <div className="admin-detail-grid">
                {Object.entries({
                  Name: selectedRecord.record.name,
                  Email: selectedRecord.record.email,
                  ...(selectedRecord.type === 'student'
                    ? {
                        'Enrollment Number': selectedRecord.record.enrollmentNumber,
                        Course: selectedRecord.record.course,
                        Department: selectedRecord.record.department,
                        Semester: selectedRecord.record.semester,
                      }
                    : {
                        'Employee ID': selectedRecord.record.employeeId,
                        Department: selectedRecord.record.department,
                        'Approval Status': selectedRecord.record.approvalStatus,
                      }),
                  'Registered On': selectedRecord.record.createdAt
                    ? new Date(selectedRecord.record.createdAt).toLocaleDateString()
                    : 'Not available',
                }).map(([label, value]) => (
                  <div className="admin-detail-item" key={label}>
                    <span>{label}</span>
                    <strong>{value ?? 'Not provided'}</strong>
                  </div>
                ))}
              </div>
            </section>
          ) : activePage === 'overview' ? (
            <>
              <section className="admin-section">
                <div className="admin-section-heading">
                  <div>
                    <h2>Dashboard Overview</h2>
                    <p>Click any card to view registered records.</p>
                  </div>
                  <button
                    className="admin-button admin-button-light"
                    onClick={refreshPage}
                    disabled={loading}
                  >
                    ↻ Refresh
                  </button>
                </div>

                <div className="admin-stat-grid">
                  {statCards.map((card) => (
                    <button
                      key={card.label}
                      className="admin-stat-card admin-stat-clickable"
                      onClick={() => openPage(card.page)}
                    >
                      <div className="admin-stat-top">
                        <span className={`admin-stat-icon ${card.color}`}>{card.icon}</span>
                        <span className="admin-stat-label">{card.label}</span>
                      </div>
                      <div className="admin-stat-value">{loading ? '...' : card.value}</div>
                      <p className="admin-stat-foot">{card.description}</p>
                      <span className="admin-card-link">View details →</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="admin-panel">
                <div className="admin-panel-heading">
                  <div>
                    <h2>Pending Faculty Requests</h2>
                    <p>Review new faculty registrations.</p>
                  </div>
                  <button className="admin-text-button" onClick={() => openPage('faculty')}>
                    View all →
                  </button>
                </div>

                {loading ? (
                  <div className="admin-empty-state">Loading...</div>
                ) : faculty.length === 0 ? (
                  <div className="admin-empty-state">
                    <strong>No pending requests</strong>
                    <p>There are no faculty requests awaiting approval.</p>
                  </div>
                ) : (
                  <RecordList
                    records={faculty.slice(0, 4)}
                    type="faculty"
                    onOpen={openProfile}
                    onStatus={updateFacultyStatus}
                    updatingId={updatingId}
                  />
                )}
              </section>
            </>
          ) : activePage === 'students' ? (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Registered Students</h2>
                  <p>{students.length} students in the database</p>
                </div>
                <button className="admin-button admin-button-light" onClick={refreshPage}>
                  ↻ Refresh
                </button>
              </div>
              <SearchBox value={search} onChange={setSearch} />
              {loading ? <div className="admin-empty-state">Loading students...</div> :
                <RecordList records={filteredStudents} type="student" onOpen={openProfile} />}
            </section>
          ) : activePage === 'faculty' || activePage === 'allFaculty' ? (
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>{activePage === 'faculty' ? 'Pending Faculty' : 'All Faculty'}</h2>
                  <p>{faculty.length} records found</p>
                </div>
                <button className="admin-button admin-button-light" onClick={refreshPage}>
                  ↻ Refresh
                </button>
              </div>
              <SearchBox value={search} onChange={setSearch} />
              {loading ? <div className="admin-empty-state">Loading faculty...</div> :
                <RecordList
                  records={filteredFaculty}
                  type="faculty"
                  onOpen={openProfile}
                  onStatus={updateFacultyStatus}
                  updatingId={updatingId}
                  showActions={activePage === 'faculty'}
                />}
            </section>
          ) : (
            <section className="admin-panel admin-empty-state">
              <h2>Subjects</h2>
              <p>Subject management has not been connected yet.</p>
            </section>
          )}
        </div>

        <footer className="admin-footer">
          <span>© {new Date().getFullYear()} EduCampus</span>
          <span>College Management Portal</span>
        </footer>
      </main>
    </div>
  )
}

function SearchBox({ value, onChange }) {
  return (
    <div className="admin-table-toolbar">
      <label className="admin-search">
        <span>⌕</span>
        <input
          type="search"
          placeholder="Search by name, email, ID or department..."
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </div>
  )
}

function RecordList({
  records,
  type,
  onOpen,
  onStatus,
  updatingId,
  showActions = false,
}) {
  if (!records.length) {
    return (
      <div className="admin-empty-state">
        <strong>No records found</strong>
        <p>Try another search or refresh the list.</p>
      </div>
    )
  }

  return (
    <div className="admin-faculty-list">
      {records.map((record) => (
        <article className="admin-faculty-row" key={record._id}>
          <div className="admin-faculty-avatar">
            {(record.name || '?').trim().charAt(0).toUpperCase()}
          </div>

          <button
            className="admin-record-link admin-faculty-info"
            onClick={() => onOpen(type, record._id)}
          >
            <strong>{record.name || 'Unnamed'}</strong>
            <span>{record.email || 'No email'}</span>
            <div className="admin-faculty-meta">
              {type === 'student' ? (
                <>
                  <span>Enrollment: {record.enrollmentNumber || 'Not provided'}</span>
                  <span>{record.department || record.course || 'Department not provided'}</span>
                </>
              ) : (
                <>
                  <span>Employee ID: {record.employeeId || 'Not provided'}</span>
                  <span>{record.department || 'Department not provided'}</span>
                </>
              )}
            </div>
          </button>

          {type === 'faculty' && (
            <span className={`admin-status-badge status-${record.approvalStatus}`}>
              {record.approvalStatus || 'unknown'}
            </span>
          )}

          {type === 'faculty' && showActions && record.approvalStatus === 'pending' && (
            <div className="admin-faculty-actions">
              <button
                className="admin-button admin-button-approve"
                disabled={updatingId === record._id}
                onClick={() => onStatus(record._id, 'approved')}
              >
                Approve
              </button>
              <button
                className="admin-button admin-button-reject"
                disabled={updatingId === record._id}
                onClick={() => onStatus(record._id, 'rejected')}
              >
                Reject
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  )
}
