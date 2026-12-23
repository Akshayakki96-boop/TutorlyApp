import { useMemo } from 'react'

function splitTime(value) {
  const [hour24 = 9, minute = '00'] = (value || '09:00').split(':')
  const hourNumber = Number(hour24)
  return {
    hour: String(hourNumber % 12 || 12),
    minute,
    period: hourNumber < 12 ? 'AM' : 'PM',
  }
}

export default function TwelveHourTimePicker({ id, value, onChange, className = '' }) {
  const current = useMemo(() => splitTime(value), [value])
  const hours = Array.from({ length: 12 }, (_, index) => String(index + 1))
  const minutes = Array.from({ length: 12 }, (_, index) => String(index * 5).padStart(2, '0'))

  function update(hour = current.hour, minute = current.minute, period = current.period) {
    const hour24 = (Number(hour) % 12) + (period === 'PM' ? 12 : 0)
    onChange(`${String(hour24).padStart(2, '0')}:${minute}`)
  }

  return (
    <div id={id} className={`grid grid-cols-[1fr_1fr_0.8fr] gap-2 ${className}`}>
      <select
        aria-label="Hour"
        value={current.hour}
        onChange={(event) => update(event.target.value)}
        className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        {hours.map((hour) => (
          <option key={hour} value={hour}>{hour}</option>
        ))}
      </select>
      <select
        aria-label="Minute"
        value={current.minute}
        onChange={(event) => update(current.hour, event.target.value)}
        className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        {minutes.map((minute) => (
          <option key={minute} value={minute}>{minute}</option>
        ))}
      </select>
      <select
        aria-label="AM or PM"
        value={current.period}
        onChange={(event) => update(current.hour, current.minute, event.target.value)}
        className="w-full px-3 py-2.5 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  )
}
