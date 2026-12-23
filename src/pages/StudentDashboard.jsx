import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiRequest } from '../lib/apiClient'
import { clearStudentAuth, getStudentToken, getStudentUser } from '../lib/authStorage'
import { getApiBaseUrl } from '../lib/apiClient'
import { openRazorpayCheckout } from '../lib/razorpayClient'
import { PAYMENT_CURRENCY, PAYMENT_PACKAGES, findPaymentPackage } from '../data/paymentPackages'
import { useAutoDismiss } from '../lib/useAutoDismiss'

export default function StudentDashboard() {
  const navigate = useNavigate()
  const [student, setStudent] = useState(() => getStudentUser() || { fullName: 'Student' })
  const [payments, setPayments] = useState([])
  const [dashboard, setDashboard] = useState(null)
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [paymentForm, setPaymentForm] = useState({ packageId: PAYMENT_PACKAGES[0].id })
  const [loadingPayments, setLoadingPayments] = useState(false)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [homework, setHomework] = useState([])
  const [homeworkLoading, setHomeworkLoading] = useState(false)
  const [submissionFiles, setSubmissionFiles] = useState({})
  const [submissionComments, setSubmissionComments] = useState({})
  useAutoDismiss(error, () => setError(''))
  useAutoDismiss(success, () => setSuccess(''))

  useEffect(() => {
    const currentStudent = getStudentUser() || { fullName: 'Student' }
    setStudent(currentStudent)

    let alive = true
    apiRequest('/api/students/dashboard', { cache: 'no-store' })
      .then((result) => {
        if (!alive) return
        setDashboard(result)
        setStudent(result)
        // Older sessions stored no student id, so the dashboard response is the reliable source
        const id = result?.studentId ?? currentStudent?.id
        if (id) void loadPayments(id)
      })
      .catch((err) => {
        if (alive) setError(err.message || 'Unable to load your dashboard.')
      })
      .finally(() => { if (alive) setLoadingDashboard(false) })

    return () => { alive = false }
  }, [])

  useEffect(() => {
    loadHomework()
  }, [])

  async function loadHomework() {
    setHomeworkLoading(true)
    try {
      const result = await apiRequest('/api/homework/student')
      setHomework(Array.isArray(result) ? result : [])
    } catch (err) {
      setError(err.message || 'Unable to load homework.')
    } finally {
      setHomeworkLoading(false)
    }
  }

  async function downloadHomework(path, fileName) {
    try {
      const response = await fetch(`${getApiBaseUrl()}${path}`, {
        headers: { Authorization: `Bearer ${getStudentToken()}` },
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

  async function submitHomework(homeworkId, file, comments) {
    if (!file) {
      setError('Choose a completed PDF file.')
      return
    }
    setError('')
    setSuccess('')
    const formData = new FormData()
    formData.append('file', file)
    if (comments) formData.append('studentComments', comments)
    try {
      await apiRequest(`/api/homework/${homeworkId}/submit`, { method: 'POST', body: formData })
      setSuccess('Completed homework uploaded successfully.')
      await loadHomework()
    } catch (err) {
      setError(err.message || 'Unable to upload completed homework.')
    }
  }

  async function loadPayments(studentId) {
    setLoadingPayments(true)

    try {
      // Cache-bust: a unique query string + no-store avoids a stale cached
      // response (browser or CDN) masking a status change we just made.
      const result = await apiRequest(`/api/payments/student/${studentId}?_=${Date.now()}`, { cache: 'no-store' })
      setPayments(Array.isArray(result) ? result : [])
    } catch (err) {
      setError(err.message || 'Unable to load payment records.')
    } finally {
      setLoadingPayments(false)
    }
  }

  async function handlePayNow(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    const studentId = student?.studentId ?? student?.id
    if (!studentId) {
      setError('Student profile is missing. Please log in again.')
      return
    }

    const selectedPackage = findPaymentPackage(paymentForm.packageId)

    setPaying(true)

    let order
    try {
      order = await apiRequest('/api/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({
          studentId: Number(studentId),
          amount: selectedPackage.amount,
          currency: PAYMENT_CURRENCY,
        }),
      })
    } catch (err) {
      setError(err.message || 'Unable to start the payment. Please try again.')
      setPaying(false)
      return
    }

    let result
    try {
      result = await openRazorpayCheckout({
        order,
        student: { name: order.studentName, email: order.studentEmail, contact: order.studentPhone },
        description: 'Tuition payment',
      })
    } catch (err) {
      // Covers every way checkout can end without a completed payment: the payer
      // dismissing the modal ("cancelled") as well as a real decline from the bank
      // or Razorpay's risk engine (payment.failed). Either way an order was created
      // on the backend, so it must be marked failed/cancelled here - otherwise it is
      // left stuck in "Created" status forever even though the payment never went through.
      setError(err.message === 'cancelled' ? 'Payment was cancelled.' : (err.message || 'Payment failed. Please try again.'))
      try {
        await apiRequest('/api/payments/cancel', {
          method: 'POST',
          body: JSON.stringify({ razorpayOrderId: order.orderId }),
        })
      } catch (cancelErr) {
        console.error('Failed to update payment status after a failed/cancelled checkout:', cancelErr)
      }
      await loadPayments(studentId)
      setPaying(false)
      return
    }

    try {
      await apiRequest('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          razorpayOrderId: result.orderId,
          razorpayPaymentId: result.paymentId,
          razorpaySignature: result.signature,
        }),
      })

      setSuccess('Payment received successfully. Thank you!')
      await loadPayments(studentId)
      try {
        const updatedDashboard = await apiRequest('/api/students/dashboard', { cache: 'no-store' })
        setDashboard(updatedDashboard)
        setStudent(updatedDashboard)
      } catch (refreshError) {
        setError(`Payment received, but session balance could not refresh: ${refreshError.message || 'Please reload the dashboard.'}`)
      }
    } catch (err) {
      // Payment was accepted by Razorpay but we could not verify it with our backend.
      // Do not auto-cancel the order here: the charge may have actually succeeded,
      // so surface the issue instead of mislabeling a possibly-successful payment.
      setError(err.message || 'We could not confirm your payment. Please contact support with your payment details before retrying.')
    } finally {
      setPaying(false)
    }
  }

  function handleLogout() {
    clearStudentAuth()
    navigate('/student/login', { replace: true })
  }

  const stats = useMemo(() => [
    { label: 'Total Classes', value: dashboard?.totalClasses ?? 0, icon: '📅', tone: 'from-blue-500 to-cyan-500' },
    { label: 'Sessions completed', value: dashboard?.completedSessions ?? dashboard?.completedClasses ?? 0, icon: '✅', tone: 'from-violet-500 to-purple-500' },
    { label: 'Upcoming', value: dashboard?.upcomingClasses ?? 0, icon: '📈', tone: 'from-emerald-500 to-teal-500' },
    { label: 'Subject', value: 'Maths', icon: '📚', tone: 'from-amber-500 to-orange-500' },
  ], [dashboard])

  const isPaid = (payment) => ['completed', 'paid'].includes(String(payment.status || '').toLowerCase())
  const isFailedOrCancelled = (payment) => ['failed', 'cancelled'].includes(String(payment.status || '').toLowerCase())

  const totalPaid = payments.reduce((sum, payment) => {
    return isPaid(payment) ? sum + Number(payment.amount || 0) : sum
  }, 0)

  return (
    <main className="min-h-screen bg-slate-100 pt-20 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="section-wrap pb-12">
        <div className="mb-8 rounded-[32px] bg-[linear-gradient(135deg,#0f172a,#1d4ed8_38%,#7c3aed_100%)] p-4 sm:p-6 md:p-8 text-white shadow-[0_24px_60px_rgba(37,99,235,0.28)]">
          <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.2em] text-blue-100">Welcome back</p>
              <h1 className="mt-2 text-2xl sm:text-3xl md:text-4xl font-black">{dashboard?.studentName || student?.fullName || 'Student Dashboard'}</h1>
              <p className="mt-2 max-w-xl text-xs sm:text-sm text-blue-100/90 md:text-base">Keep your studies on track with lessons, progress updates, and payment management in one place.</p>
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3">
              <Link to="/student/profile-completion" className="inline-flex items-center justify-center rounded-full bg-blue-400 px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-blue-500">Edit Profile</Link>
              <button type="button" onClick={handleLogout} className="inline-flex items-center justify-center rounded-full bg-white px-3 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold text-slate-900 hover:bg-slate-100">Logout</button>
            </div>
          </div>
        </div>

        {error && <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">{error}</div>}
        {success && <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-200">{success}</div>}
        {loadingDashboard && <p className="mb-6 text-sm text-slate-500">Loading your classes...</p>}

        <div className="mb-8 grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((item) => (
            <div key={item.label} className="card card-hover p-5">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${item.tone} text-xl shadow-lg`}>{item.icon}</div>
              <p className="text-3xl font-black text-slate-900 dark:text-white">{item.value}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="card p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Upcoming lessons</h2>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{dashboard?.upcomingClasses ?? 0} scheduled</span>
              </div>

              <div className="space-y-3">
                {(dashboard?.todaysClasses || []).concat(dashboard?.upcomingClassesList || []).map((item) => (
                  <div key={item.classId} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 text-lg font-bold text-white">{item.subject?.charAt(0) || 'C'}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.subject}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.teacherName} · {new Date(item.startTime).toLocaleString()}</p>
                    </div>
                    <span className="rounded-full bg-blue-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">{item.status}</span>
                  </div>
                ))}
                {!loadingDashboard && !(dashboard?.todaysClasses?.length || dashboard?.upcomingClassesList?.length) && <p className="text-sm text-slate-500">No upcoming classes scheduled.</p>}
              </div>
            </section>

            <section className="card p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Progress overview</h2>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">82% avg</span>
              </div>

              <div className="space-y-5">
                {(dashboard?.pastClasses || []).map((row) => (
                  <div key={row.subject}>
                    <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
                      <span>{row.subject} · {row.teacherName}</span>
                      <span>{row.status}</span>
                    </div>
                    <p className="text-xs text-slate-500">{new Date(row.startTime).toLocaleString()}</p>
                  </div>
                ))}
                {!dashboard?.pastClasses?.length && <p className="text-sm text-slate-500">No past classes yet.</p>}
              </div>
            </section>

            <section className="card p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Assignments</h2>
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">{homework.length} items</span>
              </div>

              <div className="space-y-3">
                {homework.map((item) => (
                  <article key={item.homeworkId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-lg dark:bg-amber-900/30">📄</div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">{item.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Assigned by {item.teacherName} · Due {item.dueDate ? new Date(item.dueDate).toLocaleDateString() : 'No deadline'}
                        </p>
                        {item.submission?.submissionDate && (
                          <p className="mt-1 text-xs text-slate-500">Submitted {new Date(item.submission.submissionDate).toLocaleString()}</p>
                        )}
                        {item.submission?.teacherFeedback && (
                          <p className="mt-2 rounded-lg bg-violet-50 px-2 py-1.5 text-xs text-violet-700 dark:bg-violet-900/20 dark:text-violet-300">
                            Feedback: {item.submission.teacherFeedback}
                          </p>
                        )}
                      </div>
                      <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold text-violet-700 dark:bg-violet-900/30 dark:text-violet-300">{item.status}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadHomework(`/api/homework/${item.homeworkId}/download`, item.originalFileName)}
                        className="rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50"
                      >
                        Download worksheet
                      </button>
                    </div>

                    {item.status !== 'Reviewed' && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          onChange={(event) => setSubmissionFiles((current) => ({ ...current, [item.homeworkId]: event.target.files?.[0] || null }))}
                          className="min-w-0 text-xs"
                        />
                        <input
                          value={submissionComments[item.homeworkId] || ''}
                          onChange={(event) => setSubmissionComments((current) => ({ ...current, [item.homeworkId]: event.target.value }))}
                          placeholder="Optional comments"
                          className="rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-600 dark:bg-slate-800"
                        />
                        <button
                          type="button"
                          onClick={() => submitHomework(item.homeworkId, submissionFiles[item.homeworkId], submissionComments[item.homeworkId])}
                          className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          {item.submission ? 'Replace submission' : 'Upload completed'}
                        </button>
                      </div>
                    )}
                  </article>
                ))}
                {!homeworkLoading && !homework.length && <p className="text-sm text-slate-500">No homework assigned yet.</p>}
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-1">
            <section className="card p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Billing &amp; payments</h2>
                <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">{payments.length} records</span>
              </div>

              {loadingDashboard || !dashboard ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {loadingDashboard ? 'Loading your session balance...' : 'Your session balance is unavailable. Please reload the dashboard before making a payment.'}
                </p>
              ) : dashboard.isPaymentDue ? (
                <form onSubmit={handlePayNow} className="space-y-4">
                  <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 dark:border-amber-900/60 dark:bg-amber-900/20">
                    <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                      ⚠️ {dashboard.paidSessions > 0 ? 'Renewal payment due soon' : 'Choose a session package'}
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                      {dashboard.paidSessions > 0
                        ? `You have completed ${dashboard.completedSessions} sessions and have ${dashboard.remainingSessions} remaining. You can renew when 4 sessions remain.`
                        : 'No paid session package is active. Select a package to get started.'}
                    </p>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-200">Package</label>
                    <select value={paymentForm.packageId} onChange={(e) => setPaymentForm((prev) => ({ ...prev, packageId: e.target.value }))} className="input-field">
                      {PAYMENT_PACKAGES.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.label} — £{pkg.amount}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button type="submit" disabled={paying} className="w-full rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-70">
                    {paying ? 'Processing...' : 'Pay now'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-900/20">
                    <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">✓ Payment Status</p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-1">
                      {`Payment received. You have completed ${dashboard.completedSessions} sessions and have ${dashboard.remainingSessions} remaining. The renewal option will appear when 4 sessions remain.`}
                    </p>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Questions about your sessions? Contact your admin at info@skillbridgetutors.com.
                  </p>
                </div>
              )}

              <div className="mt-5 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                  <span>Total paid</span>
                  <span className="text-xl font-black text-slate-900 dark:text-white">£{totalPaid.toFixed(2)}</span>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {loadingPayments ? (
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800/60">Loading payment records...</div>
                ) : (
                  payments.map((payment) => (
                    <div key={payment.paymentId ?? payment.id ?? payment.orderId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/60">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Payment #{payment.paymentId ?? payment.id ?? 'N/A'}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{payment.createdAt ? new Date(payment.createdAt).toLocaleDateString() : ''}</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${isPaid(payment) ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200' : isFailedOrCancelled(payment) ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-200' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200'}`}>{payment.status}</span>
                      </div>
                      <p className="mt-3 text-lg font-black text-slate-900 dark:text-white">£{Number(payment.amount || 0).toFixed(2)}</p>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="card p-6">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Quick actions</h2>
              <div className="mt-4 grid gap-3">
                <Link to="/courses" className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-700 hover:bg-violet-100 dark:border-violet-900/60 dark:bg-violet-900/20 dark:text-violet-200">Browse courses</Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
