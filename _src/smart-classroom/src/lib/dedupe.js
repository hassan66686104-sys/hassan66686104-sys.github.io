import { rows, remove, update, toast } from './store'

const CHILD = [['sc_indicator_history', 'student_id'], ['sc_task_assignments', 'student_id'], ['sc_grades', 'student_id'], ['sc_notes', 'student_id'], ['sc_attendance', 'student_id']]
const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim()
const score = (s) => (s.photo ? 4 : 0) + (s.group_id ? 2 : 0) + (s.seat_row != null ? 1 : 0) + (s.indicator_id ? 1 : 0) + (s.student_code ? 1 : 0)

// Finds students of the same class that are the same person (same school ID, or identical full name).
export function findDuplicates() {
  const kids = new Map()
  for (const [t, k] of CHILD) for (const r of rows(t)) kids.set(r[k], (kids.get(r[k]) || 0) + 1)
  const groups = new Map()
  for (const s of rows('sc_students')) {
    for (const key of [s.student_code && `${s.classroom_id}|c|${norm(s.student_code)}`, `${s.classroom_id}|n|${norm(s.full_name)}`]) {
      if (!key) continue
      if (!groups.has(key)) groups.set(key, new Set())
      groups.get(key).add(s.id)
    }
  }
  const byId = new Map(rows('sc_students').map((s) => [s.id, s]))
  const seen = new Set(), out = []
  for (const ids of groups.values()) {
    if (ids.size < 2) continue
    const list = [...ids].map((i) => byId.get(i)).sort((a, b) => (kids.get(b.id) || 0) - (kids.get(a.id) || 0) || score(b) - score(a) || a.created_at.localeCompare(b.created_at))
    if (list.every((s) => seen.has(s.id))) continue
    list.forEach((s) => seen.add(s.id))
    const [keep, ...rest] = list
    out.push({ keep, safe: rest.filter((s) => !(kids.get(s.id) || 0)), blocked: rest.filter((s) => kids.get(s.id) || 0) })
  }
  return out
}

// Removes only duplicates that have no grades, notes, attendance, tasks or history (nothing is lost);
// the kept record inherits any photo, seat or group the duplicate had.
export function mergeDuplicates(found = findDuplicates()) {
  let removed = 0, left = 0
  for (const g of found) {
    for (const d of g.safe) {
      const patch = {}
      for (const k of ['photo', 'group_id', 'seat_row', 'seat_col', 'indicator_id', 'student_code']) if ((g.keep[k] == null || g.keep[k] === '') && d[k] != null && d[k] !== '') patch[k] = d[k]
      if (Object.keys(patch).length) update('sc_students', g.keep.id, patch)
      remove('sc_students', d.id); removed++
    }
    left += g.blocked.length
  }
  return { removed, left }
}
export { toast }
