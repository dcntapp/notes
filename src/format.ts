export const formatTime = (time: Date) => time.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

export const formatDateTime = (time: Date) => time.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

// Takes YYYY-MM-DD; the time keeps it from shifting to another day in some time zones.
export const formatDate = (day: string) => new Date(`${day}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' })

export function formatHours(ms: number): string {
  const minutes = Math.floor(ms / 60000)
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

export function formatClock(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => String(Math.floor(part)).padStart(2, '0')).join(':')
}
