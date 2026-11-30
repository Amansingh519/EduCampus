
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  Users,
  ShieldCheck,
} from 'lucide-react'
import '../styles/auth.css'

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api"

export default function Login() {
  const [role, setRole] = useState('student')
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (!email.trim() || !password) {
      setMessage('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)

      const endpoints = {
        student: '/students/login',
        faculty: '/faculty/login',
        admin: '/admin/login',
      }

      const response = await fetch(`${API_URL}${endpoints[role]}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage(data.message || 'Login failed. Please try again.')
        return
      }

      if (!data.token) {
        setMessage('Login response did not include an authentication token.')
        return
      }

      // Save the authenticated session.
      localStorage.setItem('educampusToken', data.token)
      localStorage.setItem('educampusRole', role)

      if (role === 'admin') {
        localStorage.setItem('educampusAdmin', JSON.stringify(data.admin))
        localStorage.removeItem('educampusStudent')
        localStorage.removeItem('educampusFaculty')
        navigate('/admin/dashboard', { replace: true })
      } else if (role === 'faculty') {
        localStorage.setItem(
          'educampusFaculty',
          JSON.stringify(data.faculty)
        )
        localStorage.removeItem('educampusStudent')
        localStorage.removeItem('educampusAdmin')
        navigate('/faculty/dashboard', { replace: true })
      } else {
        localStorage.setItem(
          'educampusStudent',
          JSON.stringify(data.student)
        )
        localStorage.removeItem('educampusFaculty')
        localStorage.removeItem('educampusAdmin')
        navigate('/student/dashboard', { replace: true })
      }
    } catch (error) {
      console.error('Login error:', error)
      setMessage('Could not connect to the server. Please try again.')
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
            <span className="brand-mark">
              <BookOpen size={21} />
            </span>
            <span>
              Edu<span className="brand-accent">Campus</span>
            </span>
          </Link>

          <div className="auth-aside-content">
            <span className="section-label section-label-light">
              WELCOME BACK
            </span>
            <h1>Your campus journey continues here.</h1>
            <p>
              Sign in to find your classes, resources, and academic updates
              in one place.
            </p>

            <div className="auth-benefit">
              <GraduationCap size={20} /> A focused space for students
            </div>
            <div className="auth-benefit">
              <Users size={20} /> Tools for faculty
            </div>
            <div className="auth-benefit">
              <ShieldCheck size={20} /> Secure college administration
            </div>
          </div>

          <span className="auth-aside-foot">Learn. Teach. Grow.</span>
        </section>

        <section className="auth-form-wrap">
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="auth-form-heading">
              <span className="section-label">EDUCAMPUS PORTAL</span>
              <h2>Log in to your account</h2>
              <p>Choose your role and enter your details.</p>
            </div>

            <div className="role-picker login-role-picker">
              <button
                type="button"
                className={
                  role === 'student' ? 'role-choice active' : 'role-choice'
                }
                onClick={() => {
                  setRole('student')
                  setMessage('')
                }}
              >
                <GraduationCap size={19} /> Student
              </button>

              <button
                type="button"
                className={
                  role === 'faculty' ? 'role-choice active' : 'role-choice'
                }
                onClick={() => {
                  setRole('faculty')
                  setMessage('')
                }}
              >
                <Users size={19} /> Faculty
              </button>

              <button
                type="button"
                className={
                  role === 'admin' ? 'role-choice active' : 'role-choice'
                }
                onClick={() => {
                  setRole('admin')
                  setMessage('')
                }}
              >
                <ShieldCheck size={19} /> Admin
              </button>
            </div>

            <label className="form-label">
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@college.edu"
                autoComplete="username"
                required
              />
            </label>

            <label className="form-label">
              Password
              <span className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((previous) => !previous)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {message && (
              <p className="form-message" role="alert">
                {message}
              </p>
            )}

            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Log in'}
              {!loading && <span>→</span>}
            </button>

            {role !== 'admin' && (
              <p className="auth-switch">
                New to EduCampus? <Link to="/register">Create an account</Link>
              </p>
            )}

            <p className="demo-note">
              Sign in using your registered {role} email and password.
            </p>
          </form>
        </section>
      </div>
    </main>
  )
}
