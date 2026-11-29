import { Navigate, Route, Routes } from 'react-router-dom'

import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'

import StudentDashboard from './dashboards/StudentDashboard.jsx'
import FacultyDashboard from './dashboards/FacultyDashboard.jsx'
import AdminDashboard from './dashboards/AdminDashboard.jsx'

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Student pages */}
      <Route path="/student/dashboard" element={<StudentDashboard />} />
      <Route path="/student/subjects" element={<StudentDashboard />} />
      <Route path="/student/attendance" element={<StudentDashboard />} />
      <Route path="/student/assignments" element={<StudentDashboard />} />
      <Route path="/student/live-classes" element={<StudentDashboard />} />
      <Route path="/student/timetable" element={<StudentDashboard />} />

      {/* Faculty pages */}
      <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
      <Route path="/faculty/classes" element={<FacultyDashboard />} />
      <Route path="/faculty/attendance" element={<FacultyDashboard />} />
      <Route path="/faculty/timetable" element={<FacultyDashboard />} />
      <Route path="/faculty/live-classes" element={<FacultyDashboard />} />
      <Route path="/faculty/assignments" element={<FacultyDashboard />} />

      {/* Admin page */}
      <Route path="/admin/dashboard" element={<AdminDashboard />} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}