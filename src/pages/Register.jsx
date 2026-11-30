
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, GraduationCap, Users } from 'lucide-react'
import '../styles/auth.css'

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

export default function Register() {
  const [params] = useSearchParams()
  const [role, setRole] = useState(
    params.get('role') === 'faculty' ? 'faculty' : 'student'
  )

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [course, setCourse] = useState('B.Tech')
  const [department, setDepartment] = useState('')
  const [semester, setSemester] = useState('7')
  const [employeeId, setEmployeeId] = useState('')

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (!name.trim() || !email.trim() || password.length < 6) {
      setMessage(
        'Enter your name, a valid email, and a password of at least 6 characters.'
      )
      return
    }

    if (
      role === 'student' &&
      (!department.trim() || !semester || !course.trim())
    ) {
      setMessage('Please select your course, department and semester.')
      return
    }

    try {
      setLoading(true)

      const endpoint =
        role === 'student'
          ? `${API_URL}/students/register`
          : `${API_URL}/faculty/register`

      const body = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        ...(role === 'student'
          ? {
              course: course.trim(),
              department: department.trim(),
              semester: Number(semester),
            }
          : {
              department: department.trim(),
              employeeId: employeeId.trim(),
            }),
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Registration failed. Please try again.')
        return
      }

      setPassword('')

      if (role === 'faculty') {
        setMessage(
          data.message ||
            'Faculty registration submitted. Admin approval is pending.'
        )
      } else {
        setMessage('Registration successful! Redirecting to login...')
        setTimeout(() => navigate('/login'), 1200)
      }
    } catch (error) {
      console.error('Registration error:', error)
      setMessage(
        'Could not connect to the server. Make sure the backend is running.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <Link to="/" className="auth-back">
        <ArrowLeft size={17} /> Back to home
      </Link>

      <div className="auth-layout">
        <section className="auth-aside">
          <Link to="/" className="brand auth-brand">
            <span className="brand-mark"><BookOpen size={21} /></span>
            <span>Edu<span className="brand-accent">Campus</span></span>
          </Link>

          <div className="auth-aside-content">
            <span className="section-label section-label-light">GET STARTED</span>
            <h1>Make your campus experience more connected.</h1>
            <p>Create an account to access your personalised academic workspace.</p>
            <div className="auth-benefit">
              <GraduationCap size={20} /> Learning tools in one place
            </div>
            <div className="auth-benefit">
              <Users size={20} /> A dedicated role-based dashboard
            </div>
          </div>

          <span className="auth-aside-foot">Learn. Teach. Grow.</span>
        </section>

        <section className="auth-form-wrap">
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form-heading">
              <span className="section-label">JOIN EDUCAMPUS</span>
              <h2>Create your account</h2>
              <p>Enter your details to get started.</p>
            </div>

            <div className="role-picker registration-role-picker">
              <button
                type="button"
                className={role === 'student' ? 'role-choice active' : 'role-choice'}
                onClick={() => {
                  setRole('student')
                  setMessage('')
                }}
              >
                <GraduationCap size={19} /> Student
              </button>

              <button
                type="button"
                className={role === 'faculty' ? 'role-choice active' : 'role-choice'}
                onClick={() => {
                  setRole('faculty')
                  setMessage('')
                }}
              >
                <Users size={19} /> Faculty
              </button>
            </div>

            <label className="form-label">
              Full name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </label>

            <label className="form-label">
              Email address
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                autoComplete="email"
                required
              />
            </label>

            <label className="form-label">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </label>

            {role === 'student' && (
              <>
                <label className="form-label">
                  Course
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    required
                  >
                    <option value="B.Tech">B.Tech</option>
                    <option value="BCA">BCA</option>
                    <option value="MCA">MCA</option>
                    <option value="B.Sc">B.Sc</option>
                    <option value="M.Tech">M.Tech</option>
                  </select>
                </label>

                <label className="form-label">
                  Department
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    required
                  >
                    <option value="">Select department</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Mechanical">Mechanical</option>
                    <option value="Civil">Civil</option>
                    <option value="Electrical">Electrical</option>
                  </select>
                </label>

                <label className="form-label">
                  Semester
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    required
                  >
                    {Array.from({ length: 8 }, (_, index) => index + 1).map(
                      (value) => (
                        <option key={value} value={value}>
                          Semester {value}
                        </option>
                      )
                    )}
                  </select>
                </label>
              </>
            )}

            {role === 'faculty' && (
              <>
                <label className="form-label">
                  Department
                  <input
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Computer Science"
                  />
                </label>

                <label className="form-label">
                  Employee ID
                  <input
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="Enter employee ID (optional)"
                  />
                </label>

                <p className="approval-note">
                  Faculty accounts require admin approval before login.
                </p>
              </>
            )}

            {message && (
              <p className="form-message" role="status">{message}</p>
            )}

            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account'}
              {!loading && <span>→</span>}
            </button>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Log in</Link>
            </p>

            <p className="demo-note">
              Student accounts are saved in the EduCampus database. Faculty accounts require approval.
            </p>
          </form>
        </section>
      </div>
    </main>
  )
}
