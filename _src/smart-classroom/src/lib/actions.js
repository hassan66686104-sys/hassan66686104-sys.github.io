import { insert, update, getState, upsertBy } from './store'
import { todayISO } from './utils'

export function applyIndicator(studentIds, indicator) {
  const st = getState().data.sc_students
  for (const id of studentIds) {
    const s = st.get(id)
    if (!s || (s.indicator_id || null) === (indicator?.id || null)) continue
    update('sc_students', id, { indicator_id: indicator?.id || null })
    insert('sc_indicator_history', {
      student_id: id, indicator_id: indicator?.id || null,
      indicator_name: indicator?.name || 'الحالة الافتراضية', indicator_emoji: indicator?.emoji || '⚪', indicator_color: indicator?.color || '#94a3b8',
    })
  }
}

export function setAttendance(studentIds, status, day = todayISO()) {
  for (const id of studentIds) upsertBy('sc_attendance', { student_id: id, day }, { status })
}

export function setTaskStatus(taskId, studentId, status, extra = {}) {
  upsertBy('sc_task_assignments', { task_id: taskId, student_id: studentId }, { status, ...extra })
}
