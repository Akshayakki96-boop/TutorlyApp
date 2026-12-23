import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../lib/apiClient'
import { clearTeacherAuth } from '../lib/authStorage'
import { useAutoDismiss } from '../lib/useAutoDismiss'
import { getApiBaseUrl } from '../lib/apiClient'
import { getTeacherToken } from '../lib/authStorage'

export default function TutorDashboard() {
  const navigate = useNavigate()
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedSessionId, setSelectedSessionId] = useState(null)
  const [homework, setHomework] = useState([])
  const [homeworkStudents, setHomeworkStudents] = useState([])
  const [homeworkLoading, setHomeworkLoading] = useState(false)
  const [homeworkForm, setHomeworkForm] = useState({ studentId: '', title: '', description: '', dueDate: '', file: null })
  const [feedback, setFeedback] = useState({})
  const [homeworkSuccess, setHomeworkSuccess] = useState('')
  useAutoDismiss(error, () => setError(''))

  useEffect(() => {
    let alive = true
    apiRequest('/api/teachers/dashboard', { cache: 'no-store' })
      .then((result) => {
        if (alive) setDashboard(result)
      })
      .catch((err) => {
        if (alive) setError(err.message || 'Unable to load your dashboard.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    loadHomework()
  }, [])

  async function loadHomework() {
    setHomeworkLoading(true)
    try {
      const [assignments, students] = await Promise.all([
        apiRequest('/api/homework/teacher'),
        apiRequest('/api/homework/teacher/students'),
      ])
      setHomework(Array.isArray(assignments) ? assignments : [])
      setHomeworkStudents(Array.isArray(students) ? students : [])
    } catch (err) {
      setError(err.message || 'Unable to load homework.')
    } finally {
      setHomeworkLoading(false)
    }
  }

  async function assignHomework(event) {
    event.preventDefault()
    setError('')
    setHomeworkSuccess('')

    if (!homeworkForm.studentId || !homeworkForm.title || !homeworkForm.file) {
      setError('Select a student, enter a title and choose a PDF file.')
      return
    }

    const formData = new FormData()
    formData.append('studentId', homeworkForm.studentId)
    formData.append('title', homeworkForm.title)
    if (homeworkForm.description) formData.append('description', homeworkForm.description)
    if (homeworkForm.dueDate) formData.append('dueDate', homeworkForm.dueDate)
    formData.append('file', homeworkForm.file)

    try {
      setHomeworkLoading(true)
      await apiRequest('/api/homework/assign', { method: 'POST', body: formData })
      setHomeworkForm({ studentId: '', title: '', description: '', dueDate: '', file: null })
      event.target.reset?.()
      setHomeworkSuccess('Homework assigned successfully.')
      await loadHomework()
    } catch (err) {
      setError(err.message || 'Unable to assign homework.')
    } finally {
      setHomeworkLoading(false)
    }
  }

  async function downloadHomework(path, fileName) {
    try {
      const response = await fetch(`${getApiBaseUrl()}${path}`, {
        headers: { Authorization: `Bearer ${getTeacherToken()}` },
      })
      if (!response.ok) throw new Error('Unable to download the requested PDF.')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message || 'Unable to download PDF.')
    }
  }

  async function reviewHomework(homeworkId) {
    setError('')
    setHomeworkSuccess('')
    try {
      await apiRequest(`/api/homework/${homeworkId}/review`, {
        method: 'POST',
        body: JSON.stringify({ feedback: feedback[homeworkId] || '' }),
      })
      setHomeworkSuccess('Homework marked as reviewed.')
      await loadHomework()
    } catch (err) {
      setError(err.message || 'Unable to review homework.')
    }
  }

  const schedule = dashboard?.todaysSchedule || []
  const selectedSession = schedule.find((session) => (session.bookingId ?? session.classId) === selectedSessionId) || schedule[0]

  function handleLogout() {
    clearTeacherAuth()
    navigate('/teacher/login', { replace: true })
  }

  return (
    <>
      <main className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950">
        {/* Banner */}
        <div className="bg-hero-gradient py-10 text-white">
          <div className="section-wrap flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="text-white/70 text-sm">Teacher Dashboard</p>
              <h1 className="font-heading text-2xl md:text-3xl font-bold mt-1">{dashboard?.teacherName || 'Welcome'}</h1>
              <p className="text-white/70 text-sm mt-1">You have {dashboard?.classesToday ?? 0} classes scheduled today</p>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
              <button 
                onClick={() => navigate('/teacher/availability')}
                className="btn-outline-white text-xs sm:text-sm py-2 sm:py-2.5 px-3 sm:px-5 w-full sm:w-auto"
              >
                📅 Set Availability
              </button>
              <button 
                onClick={handleLogout}
                className="btn-outline-white text-xs sm:text-sm py-2 sm:py-2.5 px-3 sm:px-5 w-full sm:w-auto hover:bg-white/20 transition-colors"
              >
                🚪 Logout
              </button>
            </div>
          </div>
        </div>

        <div className="section-wrap py-10">
          {error && <p role="alert" className="mb-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
          {loading && <p className="mb-6 text-sm text-slate-500">Loading your dashboard...</p>}
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Classes Today', value: dashboard?.classesToday ?? 0, icon: '📅', color: 'from-blue-500 to-cyan-500' },
              { label: 'Total Students', value: dashboard?.totalStudents ?? 0, icon: '🎓', color: 'from-purple-500 to-pink-500' },
              { label: 'Earnings (Month)', value: dashboard?.earningsThisMonth == null ? '—' : `£${dashboard.earningsThisMonth}`, icon: '💷', color: 'from-green-500 to-emerald-500' },
              { label: 'Avg. Rating', value: dashboard?.averageRating ?? '—', icon: '⭐', color: 'from-amber-500 to-orange-500' },
            ].map(s => (
              <div key={s.label} className="card p-5 card-hover">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-xl mb-3`}>{s.icon}</div>
                <p className="text-2xl font-extrabold font-heading text-slate-900 dark:text-white">{s.value}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Today's Schedule */}
            <div className="md:col-span-2 lg:col-span-2 card p-6">
              <h2 className="font-heading font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="text-lg">📅</span> Tutor Session Schedule
              </h2>

              <div className="grid gap-4 grid-cols-1 md:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-3">
                  {schedule.map(session => (
                    <button
                      key={session.bookingId ?? session.classId}
                      type="button"
                      onClick={() => setSelectedSessionId(session.bookingId ?? session.classId)}
                      className={`w-full rounded-2xl border p-3.5 text-left transition-all ${
                        (selectedSession?.bookingId ?? selectedSession?.classId) === (session.bookingId ?? session.classId)
                          ? 'border-blue-500 bg-blue-50 shadow-sm dark:border-blue-400 dark:bg-blue-900/20'
                          : 'border-slate-200 bg-slate-50 hover:border-blue-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-700/50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-500 text-sm font-bold text-white">
                          {session.studentName?.[0] || '?'}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{session.studentName}</p>
                            <span className="rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white">{session.classType} · {session.status}</span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{session.subject}</p>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{new Date(session.startTime).toLocaleString()} - {new Date(session.endTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {!loading && !schedule.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No classes scheduled for today.</p>}
                {selectedSession && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Session Details</p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{selectedSession.subject} · {selectedSession.classType}</h3>
                    </div>
                    <span className="rounded-full bg-blue-500 px-2.5 py-1 text-[10px] font-bold text-white">{selectedSession.status}</span>
                  </div>

                  <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Student</span>
                      <span className="font-semibold text-right">{selectedSession.studentName}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Subject</span>
                      <span className="font-semibold text-right">{selectedSession.subject}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Timing</span>
                      <span className="font-semibold text-right">{new Date(selectedSession.startTime).toLocaleString()} - {new Date(selectedSession.endTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Duration</span>
                      <span className="font-semibold text-right">{Math.round((new Date(selectedSession.endTime) - new Date(selectedSession.startTime)) / 60000)} mins</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Session Mode</span>
                      <span className="font-semibold text-right">{selectedSession.classType}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Parent</span>
                      <span className="font-semibold text-right">{selectedSession.studentEmail || '—'}</span>
                    </div>
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-2 dark:border-slate-700">
                      <span className="text-slate-500">Contact</span>
                      <span className="font-semibold text-right">{selectedSession.studentPhone || '—'}</span>
                    </div>
                    <div className="pt-1">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Notes</p>
                      <p className="mt-2 text-sm leading-relaxed">—</p>
                    </div>
                    <div className="pt-1">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Resources</p>
                      <p className="mt-2 text-sm font-medium text-blue-600 dark:text-blue-300">—</p>
                    </div>
                  </div>
                </div>
                )}
              </div>
            </div>

            {/* Student Management */}
            <div className="md:col-span-2 lg:col-span-2 card p-6">
              <h2 className="font-heading font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="text-lg">🎓</span> My Students
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 uppercase tracking-wider">
                      <th className="text-left pb-3">Student</th>
                      <th className="text-left pb-3">Subject</th>
                      <th className="text-left pb-3">Progress</th>
                      <th className="text-left pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {(dashboard?.allStudents || []).map((s, i) => (
                      <tr key={s.studentId ?? s.leadId ?? i}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                              {s.studentName?.[0] || '?'}
                            </div>
                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-200 text-xs">{s.studentName}</p>
                              <p className="text-slate-400 text-xs">{s.classYear || s.email || '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400">{s.subject || '—'}</td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-500">
                              {s.studentId != null
                                ? `${s.completedSessions ?? 0} completed sessions`
                                : `${s.totalClasses} demo bookings`}
                            </span>
                          </div>
                        </td>
                        <td className="py-3">
                          <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold px-2 py-0.5 rounded-full">{s.phone || 'Student'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Assignment Review */}
            <div className="card p-6">
              <h2 className="font-heading font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <span className="text-lg">📝</span> Assignment Review
              </h2>
              {homeworkSuccess && (
                <p className="mb-4 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">{homeworkSuccess}</p>
              )}

              <form onSubmit={assignHomework} className="mb-6 space-y-3">
                <select
                  value={homeworkForm.studentId}
                  onChange={(event) => setHomeworkForm((current) => ({ ...current, studentId: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                  required
                >
                  <option value="">Select assigned student</option>
                  {homeworkStudents.map((student) => (
                    <option key={student.id} value={student.id}>{student.fullName}</option>
                  ))}
                </select>
                <input
                  value={homeworkForm.title}
                  onChange={(event) => setHomeworkForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Homework title"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                  required
                />
                <textarea
                  value={homeworkForm.description}
                  onChange={(event) => setHomeworkForm((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Instructions"
                  rows={3}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                />
                <input
                  type="date"
                  value={homeworkForm.dueDate}
                  onChange={(event) => setHomeworkForm((current) => ({ ...current, dueDate: event.target.value }))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800"
                />
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(event) => setHomeworkForm((current) => ({ ...current, file: event.target.files?.[0] || null }))}
                  className="w-full text-xs"
                  required
                />
                <button
                  type="submit"
                  disabled={homeworkLoading}
                  className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {homeworkLoading ? 'Saving...' : 'Assign Homework'}
                </button>
              </form>

              <div className="space-y-3">
                {homework.map((item) => (
                  <article key={item.homeworkId} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                        <p className="text-xs text-slate-500">{item.studentName} · Due {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'No deadline'}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">{item.status}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadHomework(`/api/homework/${item.homeworkId}/download`, item.originalFileName)}
                        className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                      >
                        Download worksheet
                      </button>
                      {item.submission && (
                        <>
                          <button
                            type="button"
                            onClick={() => downloadHomework(`/api/homework/${item.homeworkId}/submission/download`, item.submission.originalFileName)}
                            className="rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                          >
                            Download submission
                          </button>
                          {item.status !== 'Reviewed' && (
                            <button
                              type="button"
                              onClick={() => reviewHomework(item.homeworkId)}
                              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
                            >
                              Mark reviewed
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    {item.submission && (
                      <textarea
                        value={feedback[item.homeworkId] ?? item.submission.teacherFeedback ?? ''}
                        onChange={(event) => setFeedback((current) => ({ ...current, [item.homeworkId]: event.target.value }))}
                        placeholder="Feedback for student"
                        rows={2}
                        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-600 dark:bg-slate-800"
                      />
                    )}
                  </article>
                ))}
                {!homeworkLoading && !homework.length && (
                  <p className="text-sm text-slate-500">No homework assigned yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  )
}
