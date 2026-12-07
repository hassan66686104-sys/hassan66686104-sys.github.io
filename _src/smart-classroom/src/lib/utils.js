import { rows } from './store'

export const TASK_STATUSES = [
  { key: 'not_started', label: 'لم يبدأ', color: '#94a3b8', icon: '⏸️' },
  { key: 'started', label: 'بدأ العمل', color: '#0ea5e9', icon: '▶️' },
  { key: 'working', label: 'يعمل حاليًا', color: '#6366f1', icon: '⚙️' },
  { key: 'help', label: 'يحتاج إلى مساعدة', color: '#dc2626', icon: '🙋' },
  { key: 'submitted', label: 'تم التسليم', color: '#16a34a', icon: '📥' },
  { key: 'graded', label: 'تم التقييم', color: '#7c3aed', icon: '✅' },
]
export const STATUS = Object.fromEntries(TASK_STATUSES.map((s) => [s.key, s]))
export const DONE = new Set(['submitted', 'graded'])

export const DIFFICULTIES = [
  { key: 'easy', label: 'سهل', color: '#16a34a' },
  { key: 'medium', label: 'متوسط', color: '#ca8a04' },
  { key: 'hard', label: 'صعب', color: '#dc2626' },
]
export const DIFF = Object.fromEntries(DIFFICULTIES.map((d) => [d.key, d]))

export const ATTENDANCE = {
  present: { label: 'حاضر', color: '#16a34a' },
  absent: { label: 'غائب', color: '#dc2626' },
  late: { label: 'متأخر', color: '#ca8a04' },
  excused: { label: 'غياب بعذر', color: '#64748b' },
}

export const NOTE_KINDS = {
  positive: { label: 'ملاحظة إيجابية', icon: '👍', color: '#16a34a' },
  improve: { label: 'تحتاج إلى تحسين', icon: '🛠️', color: '#ea580c' },
  participation: { label: 'مشاركة', icon: '✋', color: '#2563eb' },
  general: { label: 'ملاحظة عامة', icon: '📝', color: '#64748b' },
}

export function level(pct) {
  if (pct == null || isNaN(pct)) return { label: '—', color: '#94a3b8' }
  if (pct >= 90) return { label: 'ممتاز', color: '#16a34a' }
  if (pct >= 80) return { label: 'جيد جدًا', color: '#2563eb' }
  if (pct >= 70) return { label: 'جيد', color: '#0891b2' }
  if (pct >= 60) return { label: 'مقبول', color: '#ca8a04' }
  return { label: 'يحتاج دعمًا', color: '#dc2626' }
}

export const fmt = (n, d = 1) => (n == null || isNaN(n) ? '—' : Number(n).toFixed(d).replace(/\.0+$/, ''))
export const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10) }
export const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ar', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
export const fmtDateTime = (s) => (s ? new Date(s).toLocaleString('ar', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—')
export const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(' ')
export const byName = (a, b) => a.full_name.localeCompare(b.full_name, 'ar')

// Builds lookup indexes for one classroom from the store snapshot.
export function classIndex(data, classroomId) {
  const students = []
  for (const s of data.sc_students.values()) if (s.classroom_id === classroomId) students.push(s)
  const studentSet = new Set(students.map((s) => s.id))
  const columns = []
  for (const c of data.sc_grade_columns.values()) if (c.classroom_id === classroomId) columns.push(c)
  columns.sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at))
  const colSet = new Map(columns.map((c) => [c.id, c]))
  const grades = new Map() // studentId -> Map(columnId -> score)
  for (const g of data.sc_grades.values()) {
    if (!colSet.has(g.column_id) || !studentSet.has(g.student_id)) continue
    if (!grades.has(g.student_id)) grades.set(g.student_id, new Map())
    grades.get(g.student_id).set(g.column_id, g)
  }
  const tasks = []
  for (const t of data.sc_tasks.values()) if (t.classroom_id === classroomId) tasks.push(t)
  tasks.sort((a, b) => b.created_at.localeCompare(a.created_at))
  const taskSet = new Map(tasks.map((t) => [t.id, t]))
  const assignmentsByStudent = new Map()
  const assignmentsByTask = new Map()
  for (const a of data.sc_task_assignments.values()) {
    if (!taskSet.has(a.task_id) || !studentSet.has(a.student_id)) continue
    if (!assignmentsByStudent.has(a.student_id)) assignmentsByStudent.set(a.student_id, [])
    assignmentsByStudent.get(a.student_id).push(a)
    if (!assignmentsByTask.has(a.task_id)) assignmentsByTask.set(a.task_id, [])
    assignmentsByTask.get(a.task_id).push(a)
  }
  const groups = []
  for (const g of data.sc_groups.values()) if (g.classroom_id === classroomId) groups.push(g)
  groups.sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at))
  const notesByStudent = new Map()
  for (const n of data.sc_notes.values()) {
    if (!studentSet.has(n.student_id)) continue
    if (!notesByStudent.has(n.student_id)) notesByStudent.set(n.student_id, [])
    notesByStudent.get(n.student_id).push(n)
  }

  const stats = new Map()
  for (const s of students) {
    let sum = 0, max = 0
    const g = grades.get(s.id)
    if (g) for (const c of columns) { const v = g.get(c.id)?.score; if (v != null && v !== '') { sum += Number(v); max += Number(c.max_score) } }
    const as = assignmentsByStudent.get(s.id) || []
    const done = as.filter((a) => DONE.has(a.status)).length
    const notes = notesByStudent.get(s.id) || []
    stats.set(s.id, {
      sum, max, pct: max ? (sum / max) * 100 : null,
      tasksTotal: as.length, tasksDone: done, taskPct: as.length ? (done / as.length) * 100 : null,
      help: as.some((a) => a.status === 'help'),
      participation: notes.filter((n) => n.kind === 'participation').length,
      positive: notes.filter((n) => n.kind === 'positive').length,
      improve: notes.filter((n) => n.kind === 'improve').length,
    })
  }
  return { students, columns, grades, tasks, assignmentsByStudent, assignmentsByTask, groups, stats, notesByStudent }
}

// Resizes an image file / data URL to a small square JPEG data URL.
export function resizeImage(src, size = 192) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = c.height = size
      const ctx = c.getContext('2d')
      const s = Math.min(img.width, img.height)
      ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = src
  })
}
export const fileToDataURL = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file) })

export function downloadBlob(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500)
}

// Shows an RTL Arabic report in an in-app full-screen overlay (works inside phone browsers/PWA)
// with a sticky bar: close, and print / save as PDF.
export function printHTML(title, body) {
  const doc = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet">
  <style>body{font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;color:#0f172a;margin:16px}h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:18px 0 8px}
  .muted{color:#64748b;font-size:12px}table{border-collapse:collapse;width:100%;font-size:12px;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:center}
  th{background:#f1f5f9}td.name{text-align:right}.kpis{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.kpi{border:1px solid #e2e8f0;border-radius:8px;padding:8px 12px}
  .kpi b{display:block;font-size:18px}</style></head><body>${body}</body></html>`
  const wrap = document.createElement('div')
  wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#fff;display:flex;flex-direction:column;direction:rtl'
  const bar = document.createElement('div')
  bar.style.cssText = 'display:flex;gap:8px;align-items:center;padding:10px 12px;background:#0f6f86;color:#fff;font:600 15px Tahoma,sans-serif'
  const mk = (t, f, bg) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = `padding:8px 14px;border-radius:10px;border:0;font:inherit;background:${bg};color:#fff`; b.onclick = f; return b }
  const close = () => wrap.remove()
  const ttl = document.createElement('span'); ttl.textContent = title; ttl.style.cssText = 'flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis'
  const fr = document.createElement('iframe'); fr.style.cssText = 'flex:1;border:0;width:100%'; fr.srcdoc = doc
  bar.append(mk('✕ إغلاق', close, '#dc2626'), ttl, mk('🖨 طباعة / PDF', () => { try { fr.contentWindow.focus(); fr.contentWindow.print() } catch { alert('تعذّرت الطباعة') } }, '#0b4767'))
  wrap.append(bar, fr); document.body.appendChild(wrap)
  const k = (e) => { if (e.key === 'Escape') { close(); window.removeEventListener('keydown', k) } }
  window.addEventListener('keydown', k)
}
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function seatOf(classroom, students) {
  // returns first empty seat (row, col) or null
  const taken = new Set(students.filter((s) => s.seat_row != null).map((s) => s.seat_row + ':' + s.seat_col))
  for (let r = 0; r < classroom.rows_count; r++) for (let c = 0; c < classroom.seats_per_row; c++) if (!taken.has(r + ':' + c)) return [r, c]
  return null
}
export { rows }

// deeper jewel tones for the flat colors used across the app (display only)
const JEWEL = { '#1f6fc5': '#1b5fb8', '#ef5f5a': '#d63a54', '#fdd835': '#f2b705', '#27ae60': '#14935f', '#8e44ad': '#6d3bb5', '#f39c12': '#e07a0c', '#0f6f86': '#0e8a82', '#e84393': '#c42a7f',
  '#0ea5e9': '#0a7fd1', '#f97316': '#e8590c', '#22c55e': '#13a05a', '#a855f7': '#7e3fd8', '#ef4444': '#d12f4a', '#eab308': '#e0a406', '#14b8a6': '#0d9488', '#ec4899': '#c92a7e', '#6366f1': '#4a49d6', '#84cc16': '#5fa80f',
  '#e74c3c': '#d12f4a', '#3b8fd6': '#1f6fd0', '#9b59b6': '#7a3fc0', '#f1c40f': '#e8b004', '#1abc9c': '#0e9f93', '#e67e22': '#df6a10', '#d35db0': '#b8307f', '#5b6fd6': '#4350c8', '#2ecc71': '#14a860' }
export const jewel = (c) => JEWEL[String(c).toLowerCase()] || c

// display name: first + last word by default, or full (setting 'sc-namemode')
export const nameMode = () => { try { return localStorage.getItem('sc-namemode') || 'short' } catch { return 'short' } }
export const showLevels = () => { try { return localStorage.getItem('sc-showlevels') === '1' } catch { return false } }
export const dn = (n) => { const x = String(n || '').trim().replace(/\s+/g, ' '); if (nameMode() === 'full') return x; const w = x.split(' '); return w.length > 2 ? w[0] + ' ' + w[w.length - 1] : x }
