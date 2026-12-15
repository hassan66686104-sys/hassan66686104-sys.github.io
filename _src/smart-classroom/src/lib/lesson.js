// Lesson-time bar: school periods (bell schedule) + lesson sections. Everything is driven by the device clock, nothing to start.
const KEY = 'sc-lesson-v1'
export const TIMETABLE_KEY = 'sc-timetable-v1'
export const TIMETABLE_OWNER_KEY = 'sc-timetable-owner'
export const validTimetable = value => Array.isArray(value) && value.length === 5 && value.every(Array.isArray)
const ownedTimetableKey = owner => `${TIMETABLE_KEY}:${owner}`
export function readOwnedTimetable(owner) {
  try {
    if (!owner) return null
    const saved = JSON.parse(localStorage.getItem(ownedTimetableKey(owner)) || 'null')
    if (validTimetable(saved)) return saved
    // Keep existing tagged schedules available to their original account only.
    if (localStorage.getItem(TIMETABLE_OWNER_KEY) !== owner) return null
    const legacy = JSON.parse(localStorage.getItem(TIMETABLE_KEY) || 'null')
    return validTimetable(legacy) ? legacy : null
  } catch { return null }
}
export function writeOwnedTimetable(owner, value) {
  if (!owner || !validTimetable(value)) return false
  try { localStorage.setItem(ownedTimetableKey(owner), JSON.stringify(value)); window.dispatchEvent(new Event('sc-timetable')); return true } catch { return false }
}
export const DEFAULT_SECTIONS = [
  { n: 'تمهيد', m: 5 },
  { n: 'الهدف الأول', m: 12 },
  { n: 'الهدف الثاني', m: 13 },
  { n: 'الهدف الثالث', m: 10 },
  { n: 'الغلق الختامي', m: 5 },
]
export const DEFAULT_PERIODS = [
  { n: 'الحصة 1', s: '07:10', e: '07:55' },
  { n: 'الحصة 2', s: '08:00', e: '08:45' },
  { n: 'الحصة 3', s: '09:25', e: '10:10' },
  { n: 'الحصة 4', s: '10:15', e: '11:00' },
  { n: 'الحصة 5', s: '11:05', e: '11:50' },
  { n: 'الحصة 6', s: '12:10', e: '12:55' },
  { n: 'الحصة 7', s: '13:00', e: '13:45' },
]
export const DEFAULTS = { show: false, periods: DEFAULT_PERIODS, days: [0, 1, 2, 3, 4], sections: DEFAULT_SECTIONS, voice: true, bg: false, push: { on: false, topic: '' } }
export function loadLesson() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { return { ...DEFAULTS } }
}
export function saveLesson(v) {
  try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {}
  window.dispatchEvent(new Event('sc-lesson'))
}
export const patchLesson = (p) => saveLesson({ ...loadLesson(), ...p })
const toSec = (hhmm) => { const [h, m] = String(hhmm || '').split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 3600 + m * 60 : null }
export function preClassReminder(cfg, timetable, now = new Date()) {
  if (!validTimetable(timetable)) return null
  const day = now.getDay()
  if (!(cfg.days || []).includes(day)) return null
  const sec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const validTime = t => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t || '')
  return (cfg.periods || []).flatMap((p, idx) => {
    const cls = timetable[day]?.[idx]
    if (typeof cls !== 'string' || !cls.trim() || !validTime(p.s) || !validTime(p.e)) return []
    const start = toSec(p.s), left = start - sec
    if (toSec(p.e) <= start || left <= 0 || left > 15 * 60) return []
    return [{ cls: cls.trim(), s: p.s, e: p.e, left, idx, start }]
  }).sort((a, b) => a.start - b.start)[0] || null
}
export const fmtClock = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}` }
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

// sections scaled so that they always add up to the period length
export function layout(period, sections) {
  const s = toSec(period.s), e = toSec(period.e)
  const L = e - s
  const tot = sections.reduce((a, x) => a + (Number(x.m) || 0), 0) || 1
  let acc = 0
  const out = sections.map((x, i) => {
    const d = ((Number(x.m) || 0) / tot) * L
    const o = { i, n: x.n || `القسم ${i + 1}`, from: acc, to: acc + d, min: Math.round(d / 60) }
    acc += d
    return o
  })
  if (out.length) out[out.length - 1].to = L
  return { s, e, L, secs: out }
}

// state at time `now` (Date): { period, el, L, left, secs, cur } | { next } | null
export function lessonState(cfg, now = new Date(), timetable) {
  const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds()
  const today = (cfg.days || []).includes(now.getDay())
  // timetable: periods registered for today (class name per period); when today has entries only those periods run
  let tt = null
  try { const row = Array.isArray(timetable) ? timetable[now.getDay()] : null; if (Array.isArray(row) && row.some((x) => String(x || '').trim())) tt = row } catch {}
  let periods = (cfg.periods || []).map((p, idx) => ({ ...p, idx })).filter((p) => toSec(p.s) != null && toSec(p.e) != null && toSec(p.e) > toSec(p.s)).sort((a, b) => toSec(a.s) - toSec(b.s))
  if (tt) periods = periods.filter((p) => String(tt[p.idx] || '').trim()).map((p) => ({ ...p, cls: String(tt[p.idx]).trim() }))
  if (!today) return { none: true, off: true }
  if (!periods.length) return { none: true, empty: !tt }
  for (const p of periods) {
    const L = layout(p, cfg.sections?.length ? cfg.sections : DEFAULT_SECTIONS)
    if (nowSec >= L.s && nowSec < L.e) {
      const el = nowSec - L.s
      const cur = L.secs.find((x) => el < x.to) || L.secs[L.secs.length - 1]
      return { period: p, el, L: L.L, left: L.e - nowSec, secs: L.secs, cur, curLeft: cur.to - el, s: L.s, e: L.e }
    }
  }
  const nxt = periods.find((p) => toSec(p.s) > nowSec)
  return { none: true, next: nxt || null, nextIn: nxt ? toSec(nxt.s) - nowSec : 0 }
}
// every boundary that already passed in the period at `now`: [{key, text, ago}]
export function passedBoundaries(cfg, st, now = new Date()) {
  if (!st || st.none) return []
  const dk = dayKey(now)
  return st.secs.filter((x) => st.el >= x.to).map((x) => ({ key: `${dk}|${st.period.s}|${x.i}`, name: x.n, last: x.i === st.secs.length - 1, ago: st.el - x.to }))
}
