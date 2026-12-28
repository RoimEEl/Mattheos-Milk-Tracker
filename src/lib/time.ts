/** Format elapsed milliseconds as HH:MM:SS (hours may exceed 24). */
export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const timeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

const dateKeyFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

/** Format an ISO instant as a Manila date and time, e.g. "Dec 28, 2026, 8:30 AM". */
export function formatManilaDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

/** Format an ISO instant as a Manila time of day, e.g. "8:30 AM". */
export function formatManilaTime(iso: string): string {
  return timeFormatter.format(new Date(iso))
}

/** Format a YYYY-MM-DD Manila date key, e.g. "Mon, Dec 28, 2026". */
export function formatDateKey(key: string): string {
  return dateKeyFormatter.format(new Date(`${key}T00:00:00.000Z`))
}

const shortDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  month: 'short',
  day: 'numeric',
})

const shortDateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** Format a date key compactly for chart axes, e.g. "Dec 28". */
export function formatShortDate(key: string): string {
  return shortDateFormatter.format(new Date(`${key}T00:00:00.000Z`))
}

/** Format an ISO instant compactly for chart axes, e.g. "Dec 28, 12:30 AM". */
export function formatShortDateTime(iso: string): string {
  return shortDateTimeFormatter.format(new Date(iso))
}
