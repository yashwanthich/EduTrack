
import { useEffect, useState } from 'react'
import './App.css'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function App() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [editingId, setEditingId] = useState(null)

  // Authentication
  const [token, setToken] = useState(() => localStorage.getItem('edutrack_token') || '')
  const [admin, setAdmin] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('edutrack_admin') || 'null')
    } catch {
      return null
    }
  })

  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Student form
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    course: ''
  })

  // Employee Management
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    password: ''
  })
  const [employeeMessage, setEmployeeMessage] = useState('')
  const [employeeError, setEmployeeError] = useState('')
  const [employeeLoading, setEmployeeLoading] = useState(false)

  // Fetch students
  const fetchStudents = () => {
    fetch(`${API_BASE_URL}/api/students`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((response) => {
        if (!response.ok) throw new Error('Failed to fetch students')
        return response.json()
      })
      .then((data) => {
        setStudents(data)
        setError('')
        setLoading(false)
      })
      .catch(() => {
        setError('Unable to load student records')
        setLoading(false)
      })
  }

  useEffect(() => {
    if (token && admin) {
      setLoading(true)
      fetchStudents()
    } else {
      setLoading(false)
    }
  }, [token, admin])

  // Login
  const handleLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    setLoginLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Login failed. Please try again.')
      }

      localStorage.setItem('edutrack_token', data.token)
      localStorage.setItem('edutrack_admin', JSON.stringify(data.user))
      setToken(data.token)
      setAdmin(data.user)
      setLoginPassword('')
    } catch (err) {
      setLoginError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoginLoading(false)
    }
  }

  // Login as shared Demo User
  const handleDemoLogin = async () => {
    setLoginError('')
    setLoginLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/demo-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Demo login failed.')
      }

      localStorage.setItem('edutrack_token', data.token)
      localStorage.setItem('edutrack_admin', JSON.stringify(data.user))
      setToken(data.token)
      setAdmin(data.user)
      setLoginPassword('')
    } catch (err) {
      setLoginError(err.message || 'Unable to connect to the server.')
    } finally {
      setLoginLoading(false)
    }
  }
  // Logout
  const handleLogout = () => {
    localStorage.removeItem('edutrack_token')
    localStorage.removeItem('edutrack_admin')
    setToken('')
    setAdmin(null)
    setStudents([])
    setSearchTerm('')
    setMessage('')
    setError('')
    setEditingId(null)
    setLoginEmail('')
    setLoginPassword('')
  }

  // Create employee - Admin only
  const handleCreateEmployee = async (e) => {
    e.preventDefault()
    setEmployeeMessage('')
    setEmployeeError('')
    setEmployeeLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/employees`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(employeeForm)
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Failed to create employee')

      setEmployeeMessage('Employee created successfully.')
      setEmployeeForm({ name: '', email: '', password: '' })
    } catch (err) {
      setEmployeeError(err.message || 'Unable to create employee.')
    } finally {
      setEmployeeLoading(false)
    }
  }

  // Handle student form changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  // Add or update student
  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')

    if (admin?.role === 'demo') {
      setMessage('Demo accounts have read-only access.')
      return
    }

    try {
      const url = editingId
        ? `${API_BASE_URL}/api/students/${editingId}`
        : `${API_BASE_URL}/api/students`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(form)
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to save student')

      setMessage(editingId ? 'Student updated successfully!' : 'Student added successfully!')
      setForm({ name: '', email: '', phone: '', course: '' })
      setEditingId(null)
      fetchStudents()
    } catch (err) {
      setMessage(err.message)
    }
  }

  // Edit student
  const handleEdit = (student) => {
    if (admin?.role !== 'admin') return

    setEditingId(student.id)
    setForm({
      name: student.name,
      email: student.email,
      phone: student.phone || '',
      course: student.course
    })
    setMessage('')
    document.getElementById('add-student')?.scrollIntoView({ behavior: 'smooth' })
  }

  // Delete student
  const handleDelete = async (id) => {
    if (admin?.role !== 'admin') return

    const confirmDelete = window.confirm('Are you sure you want to delete this student?')
    if (!confirmDelete) return

    try {
      const response = await fetch(`${API_BASE_URL}/api/students/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to delete student')

      setMessage('Student deleted successfully!')
      if (editingId === id) handleCancel()
      fetchStudents()
    } catch (err) {
      setMessage(err.message)
    }
  }

  // Cancel editing
  const handleCancel = () => {
    setEditingId(null)
    setForm({ name: '', email: '', phone: '', course: '' })
    setMessage('')
  }

  // Dashboard calculations
  const totalCourses = new Set(students.map((student) => student.course)).size

  const filteredStudents = students.filter((student) =>
    (student.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (student.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (student.course || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const courseCounts = students.reduce((counts, student) => {
    counts[student.course] = (counts[student.course] || 0) + 1
    return counts
  }, {})

  const courseData = Object.entries(courseCounts)
    .map(([course, count]) => ({
      course,
      count,
      percentage: students.length ? Math.round((count / students.length) * 100) : 0
    }))
    .sort((a, b) => b.count - a.count)

  const recentStudents = [...students]
    .sort((a, b) => b.id - a.id)
    .slice(0, 5)

  // Login page
  if (!token || !admin) {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="login-brand-icon">E</div>
          <p className="login-eyebrow">STUDENT MANAGEMENT SYSTEM</p>
          <h1>Welcome to EduTrack</h1>

          <p className="login-subtitle">
            Sign in with your Admin or Employee account, or explore using Demo Login.
          </p>

          <form className="login-form" onSubmit={handleLogin}>
            <label htmlFor="admin-email">Email address</label>
            <input
              id="admin-email"
              type="email"
              placeholder="Enter your email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              autoComplete="username"
              required
            />

            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              placeholder="Enter your password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            {loginError && <p className="login-error">{loginError}</p>}

            <button className="login-button" type="submit" disabled={loginLoading}>
              {loginLoading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="login-subtitle">Want to explore EduTrack?</p>
          <button
            type="button"
            className="login-button"
            onClick={handleDemoLogin}
            disabled={loginLoading}
          >
            {loginLoading ? 'Opening demo...' : 'Login as Demo'}
          </button>

          <p className="login-footer">(c) 2026 EduTrack - Demo Access</p>
        </div>
      </div>
    )
  }
  const isDemo = admin.role === 'demo'
  const isAdmin = admin.role === 'admin'

  return (
    <div className="app">
      {/* Top Header */}
      <header className="top-header">
        <div className="brand">
          <div className="brand-icon">E</div>
          <div>
            <h1>EduTrack</h1>
            <p>Student Management System</p>
          </div>
        </div>

        <div className="admin-profile">
          <div className="admin-avatar">
            {(admin.name || 'A').charAt(0).toUpperCase()}
          </div>
          <div>
            <strong>{admin.name || 'User'}</strong>
            <small>
              {admin.role === 'employee'
                ? 'Employee'
                : isDemo
                  ? 'Demo User'
                  : 'Administrator'}
            </small>
          </div>
          <button type="button" className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <div className="main-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <p className="menu-label">MAIN MENU</p>
          <nav>
            <a href="#dashboard" className="nav-link active">Dashboard</a>

            {!isDemo && (
              <a href="#add-student" className="nav-link">Add Student</a>
            )}

            <a href="#student-management" className="nav-link">Students</a>
            <a href="#course-analytics" className="nav-link">Courses</a>

            {isAdmin && (
              <a href="#employee-management" className="nav-link">
                Employee Management
              </a>
            )}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-logo">E</div>
            <strong>EduTrack</strong>
            <small>Manage. Learn. Grow.</small>
          </div>
        </aside>

        {/* Dashboard */}
        <main className="dashboard-content">
          <section id="dashboard" className="welcome-section">
            <div>
              <p className="welcome-label">OVERVIEW</p>
              <h2>Welcome back, {admin.name || 'User'}!</h2>
              <p>
                {isDemo
                  ? 'Explore student records and course information in read-only mode.'
                  : "Here is what's happening with your students today."}
              </p>
            </div>

            {!isDemo && (
              <a href="#add-student" className="primary-link">
                + Add New Student
              </a>
            )}
          </section>

          {/* Statistics */}
          <section className="stats">
            <div className="stat-card">
              <div>
                <p>Total Students</p>
                <h3>{students.length}</h3>
                <small>Registered students</small>
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>Total Courses</p>
                <h3>{totalCourses}</h3>
                <small>Available courses</small>
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>Latest Records</p>
                <h3>{recentStudents.length}</h3>
                <small>Most recent students shown</small>
              </div>
            </div>

            <div className="stat-card">
              <div>
                <p>System Status</p>
                <h3 className="status-text">{error ? 'Offline' : 'Active'}</h3>
                <small>{error ? 'Connection issue' : 'Backend connected'}</small>
              </div>
            </div>
          </section>

          {/* Analytics */}
          <section className="analytics-grid">
            <div className="panel" id="course-analytics">
              <div className="panel-heading">
                <div>
                  <h3>Course Distribution</h3>
                  <p>Students enrolled in each course</p>
                </div>
                <span className="panel-tag">Live Data</span>
              </div>

              {loading ? (
                <p>Loading course data...</p>
              ) : courseData.length === 0 ? (
                <p>No course data available.</p>
              ) : (
                <div className="course-list">
                  {courseData.map((item) => (
                    <div className="course-item" key={item.course}>
                      <div className="course-info">
                        <strong>{item.course}</strong>
                        <span>{item.count} students - {item.percentage}%</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="panel quick-panel">
              <div className="panel-heading">
                <div>
                  <h3>Quick Actions</h3>
                  <p>{isDemo ? 'Explore student records' : 'Manage your student records'}</p>
                </div>
              </div>

              {!isDemo && (
                <a href="#add-student" className="quick-action">
                  <span>
                    <strong>Add Student</strong>
                    <small>Register a new student</small>
                  </span>
                </a>
              )}

              <a href="#student-management" className="quick-action">
                <span>
                  <strong>View Students</strong>
                  <small>View student records</small>
                </span>
              </a>
            </div>
          </section>

          {/* Recent Students */}
          <section className="panel recent-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent Students</h3>
                <p>Latest student records in EduTrack</p>
              </div>
              <a href="#student-management" className="view-all">View All</a>
            </div>

            {loading ? (
              <p>Loading students...</p>
            ) : recentStudents.length === 0 ? (
              <p>No students registered yet.</p>
            ) : (
              <div className="recent-list">
                {recentStudents.map((student) => (
                  <div className="recent-item" key={student.id}>
                    <div className="student-avatar">
                      {student.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="recent-details">
                      <strong>{student.name}</strong>
                      <small>{student.email}</small>
                    </div>
                    <span className="course-badge">{student.course}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Add Student - hidden from demo accounts */}
          {!isDemo && (
            <section className="panel form-panel" id="add-student">
              <div className="panel-heading">
                <div>
                  <h3>{editingId ? 'Edit Student' : 'Add New Student'}</h3>
                  <p>Enter student information below</p>
                </div>
              </div>

              <form className="student-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  name="name"
                  placeholder="Student Name"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={handleChange}
                />
                <input
                  type="text"
                  name="course"
                  placeholder="Course Name"
                  value={form.course}
                  onChange={handleChange}
                  required
                />

                <button type="submit" className="submit-button">
                  {editingId ? 'Update Student' : 'Add Student'}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                )}
              </form>

              {message && <p className="form-message">{message}</p>}
            </section>
          )}

          {/* Student Management */}
          <section className="panel table-panel" id="student-management">
            <div className="panel-heading">
              <div>
                <h3>Student Management</h3>
                <p>
                  {isDemo
                    ? 'View and search student records'
                    : 'View, search, edit and delete student records'}
                </p>
              </div>
            </div>

            <input
              type="text"
              className="search-input"
              placeholder="Search by name, email or course..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            {loading && <p>Loading students...</p>}
            {error && <p className="error-message">{error}</p>}

            {!loading && !error && (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Course</th>
                      {isAdmin && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.map((student) => (
                      <tr key={student.id}>
                        <td>#{student.id}</td>
                        <td>{student.name}</td>
                        <td>{student.email}</td>
                        <td>{student.phone}</td>
                        <td>{student.course}</td>

                        {isAdmin && (
                          <td>
                            <button
                              type="button"
                              className="edit-button"
                              onClick={() => handleEdit(student)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDelete(student.id)}
                            >
                              Delete
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}

                    {filteredStudents.length === 0 && (
                      <tr>
                        <td colSpan={isAdmin ? 6 : 5}>No students found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Employee Management - Admin only */}
          {isAdmin && (
            <section id="employee-management" className="student-section">
              <h2>Employee Management</h2>
              <p>Create employee accounts for your organization.</p>

              <form onSubmit={handleCreateEmployee} className="student-form">
                <input
                  type="text"
                  placeholder="Employee Name"
                  value={employeeForm.name}
                  onChange={(e) => setEmployeeForm({
                    ...employeeForm,
                    name: e.target.value
                  })}
                  required
                />
                <input
                  type="email"
                  placeholder="Employee Email"
                  value={employeeForm.email}
                  onChange={(e) => setEmployeeForm({
                    ...employeeForm,
                    email: e.target.value
                  })}
                  required
                />
                <input
                  type="password"
                  placeholder="Password (minimum 8 characters)"
                  value={employeeForm.password}
                  onChange={(e) => setEmployeeForm({
                    ...employeeForm,
                    password: e.target.value
                  })}
                  minLength={8}
                  required
                />
                <button type="submit" disabled={employeeLoading}>
                  {employeeLoading ? 'Creating...' : 'Create Employee'}
                </button>
              </form>

              {employeeMessage && <p>{employeeMessage}</p>}
              {employeeError && <p>{employeeError}</p>}
            </section>
          )}

          <footer className="footer">
            (c) 2026 EduTrack - Smart Student Management System
          </footer>
        </main>
      </div>
    </div>
  )
}

export default App

