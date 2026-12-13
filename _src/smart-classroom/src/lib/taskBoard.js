import { todayISO } from './utils'
const PREFIX = 'sc-board-v1:'
export const TASK_TYPES = { homework: 'واجب', practice: 'تدريب', project: 'مشروع', teacher: 'مهمة معلم' }
export function boardMeta(task) {
  try { if (task.description?.startsWith(PREFIX)) return JSON.parse(task.description.slice(PREFIX.length)) } catch {}
  return null
}
export const encodeBoardMeta = (meta) => PREFIX + JSON.stringify(meta)
export function taskLane(task, today = todayISO()) {
  const info = boardMeta(task)
  if (info?.done) return 'done'
  const date = task.due_at?.slice(0, 10)
  return date && date <= today ? 'today' : info?.lane || 'week'
}
export function columnProgress(idx, columnId) {
  if (!idx?.columns.some(c => c.id === columnId)) return null
  const total = idx.students.length
  const marked = idx.students.filter(s => { const v = idx.grades.get(s.id)?.get(columnId)?.score; return v != null && v !== '' && Number.isFinite(Number(v)) }).length
  return { total, marked, percent: total ? Math.round(100 * marked / total) : null }
}
export const dueAt = (date) => date ? `${date}T23:59:00.000Z` : null
