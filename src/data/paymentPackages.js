// Fixed-price payment packages offered at checkout, shared by every payment form
// (StudentPayment.jsx and StudentDashboard.jsx). Keep these aligned with the
// marketing rates shown on the Fees / Course Fees pages.
//
// Package totals:
// - 12-Session Bundle: 12 sessions x GBP 8 per session = GBP 96.
// - 24-Session Bundle: 24 sessions x GBP 8 per session = GBP 192, plus 12 free
//   sessions for first-time students.
// - GCSE Intensive Bundle: 12 sessions x GBP 14 per session = GBP 168.
export const PAYMENT_CURRENCY = 'GBP'

export const PAYMENT_PACKAGES = [
  {
    id: 'bundle12',
    label: '12-Session Bundle',
    description: '12 standard maths sessions at the discounted £8 per session rate',
    amount: 96,
  },
  {
    id: 'bundle24',
    label: '24-Session Bundle (+12 FREE for first-time students)',
    description: '24 standard maths sessions at £8 each (£192 total), plus 12 extra sessions free for first-time students',
    amount: 192,
  },
  {
    id: 'gcseIntensive',
    label: 'GCSE Intensive Bundle',
    description: '12 GCSE Intensive sessions at £14 per session',
    amount: 168,
  },
]

export function findPaymentPackage(id) {
  return PAYMENT_PACKAGES.find((pkg) => pkg.id === id) || PAYMENT_PACKAGES[0]
}
