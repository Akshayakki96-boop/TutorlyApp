import { useState, useEffect, useRef } from 'react'
import emailjs from '@emailjs/browser'
import Swal from 'sweetalert2'
import { apiRequest } from '../lib/apiClient'
import Turnstile from './Turnstile'

const YEARS    = ['Year 1','Year 2','Year 3','Year 4','Year 5','Year 6','Year 7','Year 8','Year 9','Year 10']
const SUBJECTS = ['Maths']

export default function LeadPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [canSubmit, setCanSubmit] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileFailed, setTurnstileFailed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const formRef = useRef()

  useEffect(() => {
    const seen = sessionStorage.getItem('sb-popup-shown')
    if (!seen) {
      const timer = setTimeout(() => {
        setIsOpen(true)
        sessionStorage.setItem('sb-popup-shown', '1')
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [])

  function close() { setIsOpen(false) }

  function handleBackdropClick() {
    if (!submitting) close()
  }

  function checkValidity() {
    if (!formRef.current) return
    const required = [...formRef.current.querySelectorAll('input[required], select[required]')]
    setCanSubmit(required.every(el => el.value.trim() !== ''))
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!formRef.current || submitting) return
    if (!turnstileToken && !turnstileFailed) {
      Swal.fire({ icon: 'warning', title: 'Verification required', text: 'Please complete the security verification before submitting.' })
      return
    }

    const formData = new FormData(formRef.current)
    const payload = {
      parentFirstName: (formData.get('firstName') || '').toString().trim(),
      parentLastName: (formData.get('lastName') || '').toString().trim(),
      email: (formData.get('email') || '').toString().trim(),
      phone: (formData.get('phone') || '').toString().trim(),
      studentName: (formData.get('studentName') || '').toString().trim(),
      classYear: (formData.get('childYear') || '').toString().trim(),
      subject: (formData.get('subject') || '').toString().trim(),
      query: (formData.get('description') || '').toString().trim(),
      turnstileToken: turnstileFailed ? 'manual-review-fallback' : turnstileToken,
    }

    setSubmitting(true)
    Swal.fire({ title: 'Processing…', text: 'Saving your enquiry and sending confirmation', allowOutsideClick: false, didOpen: () => Swal.showLoading() })

    try {
      // Lead submission from the popup is currently disabled.
      /* await apiRequest('/api/leads', {
        method: 'POST',
        body: JSON.stringify(payload),
      }) */

      // Notify admin
      emailjs.sendForm('service_9g63c7d', 'template_yzrpqsb', formRef.current, 'qCaCx47HrSPJ9YwIO')
        .then(() => console.log('Admin notified'))
        .catch(err => console.error('Admin notify failed', err))

      // Auto-reply to user
      emailjs.sendForm('service_9g63c7d', 'template_w5u46de', formRef.current, 'qCaCx47HrSPJ9YwIO')
        .then(() => {
          Swal.fire({ icon: 'success', title: 'Thank you!', text: 'Your enquiry has been saved and a confirmation has been sent to your email.' })
          formRef.current?.reset()
          setCanSubmit(false)
          close()
        })
        .catch(err => {
          Swal.fire({ icon: 'error', title: 'Oops…', text: 'Your enquiry was saved, but the auto-reply failed.\n' + JSON.stringify(err) })
          // The lead is already saved, so close the popup to avoid duplicate submissions
          close()
        })
        .finally(() => setSubmitting(false))
    } catch (error) {
      console.error('Lead creation failed', error)
      setSubmitting(false)
      Swal.fire({
        icon: 'error',
        title: 'Unable to save enquiry',
        text: error?.message || 'Please try again later.',
      })
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[8000] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Book Free Demo">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleBackdropClick} />
      <div className="relative bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto animate-slide-up">
        {/* Close */}
        <button
          onClick={close}
          aria-label="Close popup"
          className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors z-10"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 to-purple-700 p-6 rounded-t-2xl text-white text-center">
          <div className="text-4xl mb-2">🎓</div>
          <h2 className="font-heading text-xl font-bold">Book Your Free Demo</h2>
          <p className="text-white/80 text-sm mt-1">No commitment — try before you enrol!</p>
        </div>

        {/* Form */}
        <div className="p-6">
          <form ref={formRef} onSubmit={handleSubmit} noValidate>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-studentName">
                  Student Name <span className="text-rose-500">*</span>
                </label>
                <input id="popup-studentName" type="text" name="studentName" required placeholder="Alex Smith" className="input-field text-sm py-2.5" onChange={checkValidity}/>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-firstName">
                    Parent First Name <span className="text-rose-500">*</span>
                  </label>
                  <input id="popup-firstName" type="text" name="firstName" required placeholder="Jane" className="input-field text-sm py-2.5" onChange={checkValidity}/>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-lastName">
                    Parent Last Name <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input id="popup-lastName" type="text" name="lastName" placeholder="Smith" className="input-field text-sm py-2.5" onChange={checkValidity}/>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-childYear">
                  Class Year <span className="text-rose-500">*</span>
                </label>
                <select id="popup-childYear" name="childYear" required className="input-field text-sm py-2.5" onChange={checkValidity} defaultValue="">
                  <option value="" disabled>Select Year</option>
                  {YEARS.map(y => <option key={y}>{y}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-subject">
                  Subject <span className="text-rose-500">*</span>
                </label>
                <select id="popup-subject" name="subject" required className="input-field text-sm py-2.5" onChange={checkValidity} defaultValue="Maths">
                  <option value="" disabled>Select Subject</option>
                  {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-phone">
                  Phone Number (e.g., +44 7000 000000) <span className="text-rose-500">*</span>
                </label>
                <input id="popup-phone" type="tel" name="phone" required placeholder="+44 7000 000000" className="input-field text-sm py-2.5" onChange={checkValidity}/>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-email">
                  Email <span className="text-rose-500">*</span>
                </label>
                <input id="popup-email" type="email" name="email" required placeholder="jane@example.com" className="input-field text-sm py-2.5" onChange={checkValidity}/>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1" htmlFor="popup-description">
                  Additional Info <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <textarea id="popup-description" name="description" rows={2} placeholder="Tell us about your child's learning needs…" className="input-field text-sm py-2.5 resize-none"/>
              </div>
            </div>

            <div className="mt-4">
              <Turnstile onTokenChange={setTurnstileToken} onFailure={setTurnstileFailed} />
              {turnstileFailed && (
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Verification is temporarily unavailable, but your form can still be submitted manually.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !canSubmit || (!turnstileToken && !turnstileFailed)}
              className="btn-primary w-full justify-center mt-4 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none"
            >
              {submitting ? 'Submitting…' : 'Submit Enquiry'}
            </button>
            <p className="text-center text-xs text-slate-400 mt-2">🔒 Your data is safe. We never share your information.</p>
          </form>
        </div>
      </div>
    </div>
  )
}
