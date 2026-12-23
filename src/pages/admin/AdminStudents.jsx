import { useEffect, useState } from 'react'
import { apiRequest } from '../../lib/apiClient'
import { useAutoDismiss } from '../../lib/useAutoDismiss'

const EMPTY_FORM = {
  id: '',
  fullName: '',
  email: '',
  phone: '',
  parentFirstName: '',
  parentLastName: '',
  classYear: '',
  address: '',
}

export default function AdminStudents() {
  const [students, setStudents] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  useAutoDismiss(error, () => setError(''))
  useAutoDismiss(success, () => setSuccess(''))

  async function loadStudents() {
    setLoading(true)
    setError('')
    try {
      const result = await apiRequest('/api/admin/students', { cache: 'no-store' })
      setStudents(Array.isArray(result) ? result : [])
    } catch (err) {
      setError(err.message || 'Unable to load students.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents()
  }, [])

  function editStudent(student) {
    setForm({
      id: student.id,
      fullName: student.fullName || '',
      email: student.email || '',
      phone: student.phone || '',
      parentFirstName: student.parentFirstName || '',
      parentLastName: student.parentLastName || '',
      classYear: student.classYear || '',
      address: student.address || '',
    })
    setError('')
    setSuccess('')
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function updateStudent(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const updated = await apiRequest(`/api/admin/students/${form.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          parentFirstName: form.parentFirstName,
          parentLastName: form.parentLastName,
          classYear: form.classYear,
          address: form.address,
        }),
      })
      setStudents((current) => current.map((student) => student.id === updated.id ? updated : student))
      setForm({
        id: updated.id,
        fullName: updated.fullName || '',
        email: updated.email || '',
        phone: updated.phone || '',
        parentFirstName: updated.parentFirstName || '',
        parentLastName: updated.parentLastName || '',
        classYear: updated.classYear || '',
        address: updated.address || '',
      })
      setSuccess('Student profile updated.')
    } catch (err) {
      setError(err.message || 'Unable to update student.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteStudent(student) {
    const confirmed = window.confirm(
      `Permanently delete ${student.fullName || 'this student'} and all associated payments, classes, attendance records, homework, and uploaded homework files? This cannot be undone.`
    )
    if (!confirmed) return

    setDeletingId(student.id)
    setError('')
    setSuccess('')
    try {
      await apiRequest(`/api/admin/students/${student.id}`, { method: 'DELETE' })
      setStudents((current) => current.filter((item) => item.id !== student.id))
      if (String(form.id) === String(student.id)) setForm(EMPTY_FORM)
      setSuccess('Student and associated records were permanently deleted.')
    } catch (err) {
      if (err.payload?.studentDeleted) {
        setStudents((current) => current.filter((item) => item.id !== student.id))
        if (String(form.id) === String(student.id)) setForm(EMPTY_FORM)
      }
      setError(err.message || 'Unable to delete student.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="w-full">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Students</h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">View student records and update profile information.</p>
        </div>
        <button
          type="button"
          onClick={loadStudents}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {success && <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-lg font-bold text-slate-900">Student List</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 text-left text-slate-700">
                <tr>
                  <th className="px-4 py-2.5">ID</th>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Phone</th>
                  <th className="px-4 py-2.5">Payment</th>
                  <th className="px-4 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading && <tr><td className="px-4 py-3 text-slate-500" colSpan={6}>Loading students...</td></tr>}
                {!loading && students.length === 0 && <tr><td className="px-4 py-3 text-slate-500" colSpan={6}>No students found.</td></tr>}
                {!loading && students.map((student) => (
                  <tr key={student.id} className="border-t border-slate-200">
                    <td className="px-4 py-2.5 font-medium">{student.id}</td>
                    <td className="px-4 py-2.5">{student.fullName || '-'}</td>
                    <td className="px-4 py-2.5">{student.email || '-'}</td>
                    <td className="px-4 py-2.5">{student.phone || '-'}</td>
                    <td className="px-4 py-2.5">
                      <span className={student.isActive
                        ? 'rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700'
                        : 'rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-700'}
                      >
                        {student.isActive ? 'Paid' : 'Pending payment'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => editStudent(student)}
                          disabled={deletingId === student.id}
                          className="font-semibold text-blue-700 underline disabled:opacity-60"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStudent(student)}
                          disabled={deletingId === student.id}
                          className="font-semibold text-rose-700 underline disabled:opacity-60"
                        >
                          {deletingId === student.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <form onSubmit={updateStudent} className="rounded-2xl border border-slate-200 p-4">
          <h2 className="text-lg font-bold text-slate-900">Update Student</h2>
          {form.id ? (
            <>
              <p className="mt-1 text-sm text-slate-600">Student ID: {form.id}</p>
              <div className="mt-4 grid gap-3">
                <Input label="Full name" name="fullName" value={form.fullName} onChange={handleChange} required />
                <Input label="Email" name="email" type="email" value={form.email} onChange={handleChange} required />
                <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} required />
                <Input label="Parent/guardian first name" name="parentFirstName" value={form.parentFirstName} onChange={handleChange} />
                <Input label="Parent/guardian last name" name="parentLastName" value={form.parentLastName} onChange={handleChange} />
                <Input label="Class year" name="classYear" value={form.classYear} onChange={handleChange} />
                <div>
                  <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="address">Address</label>
                  <textarea id="address" name="address" value={form.address} onChange={handleChange} rows={3} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">Payment status is read-only; student records are retained for class and payment history.</p>
              <div className="mt-4 flex gap-3">
                <button type="submit" disabled={saving} className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-70">
                  {saving ? 'Updating...' : 'Update Student'}
                </button>
                <button type="button" disabled={saving} onClick={() => setForm(EMPTY_FORM)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-70">
                  Clear
                </button>
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-600">Choose a student from the list to edit their profile.</p>
          )}
        </form>
      </div>
    </section>
  )
}

function Input({ label, ...props }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor={props.name}>{label}</label>
      <input id={props.name} {...props} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
    </div>
  )
}
