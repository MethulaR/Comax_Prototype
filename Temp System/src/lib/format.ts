const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })
const dateYearFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export const fmtDate = (iso: string) => dateFmt.format(new Date(iso))
export const fmtDateYear = (iso: string) => dateYearFmt.format(new Date(iso))
export const fmtTime = (iso: string) => timeFmt.format(new Date(iso))
export const fmtDay = (iso: string) => weekdayFmt.format(new Date(iso))
export const fmtRange = (a: string, b: string) => `${fmtTime(a)} to ${fmtTime(b)}`

export function relTime(iso: string, now = Date.now()) {
  const diff = new Date(iso).getTime() - now
  const abs = Math.abs(diff)
  const m = Math.round(abs / 60000)
  const h = Math.round(abs / 3600000)
  const d = Math.round(abs / 86400000)
  const unit = m < 1 ? 'just now' : m < 60 ? `${m} min` : h < 24 ? `${h} h` : `${d} day${d === 1 ? '' : 's'}`
  if (unit === 'just now') return unit
  return diff < 0 ? `${unit} ago` : `in ${unit}`
}

export const fullName = (p?: { firstName: string; lastName: string } | null) => (p ? `${p.firstName} ${p.lastName}`.trim() : 'Unknown')
export const initials = (p?: { firstName: string; lastName: string } | null) => (p ? `${p.firstName[0] ?? ''}${p.lastName[0] ?? ''}`.toUpperCase() : '?')

/** Stable hue from a string, for avatars and team marks. */
export function hueOf(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0)
export const num = (n: number | null | undefined, digits = 1) => (n == null ? '·' : Number.isInteger(n) ? String(n) : n.toFixed(digits))
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
