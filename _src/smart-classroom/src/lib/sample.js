import { insert, bulkInsert, rows, getState, update, remove, isDemoMode } from './store'
import { putDemoContacts } from './contacts'
import { todayISO } from './utils'
import { avatarSVG } from './avatars'

const FIRST = ['محمد', 'أحمد', 'عبدالله', 'يوسف', 'خالد', 'عمر', 'علي', 'حمد', 'سلطان', 'فهد', 'راشد', 'سعود', 'ناصر', 'جاسم', 'حسن', 'إبراهيم', 'مصطفى', 'زياد', 'مالك', 'آدم', 'تميم', 'سيف', 'عبدالرحمن', 'بدر', 'ماجد', 'طلال', 'فيصل', 'هاني', 'وليد', 'ياسر', 'كريم', 'أنس']
const LAST = ['الكعبي', 'المري', 'الهاجري', 'العلي', 'السليطي', 'النعيمي', 'الدوسري', 'الكواري', 'المهندي', 'العطية', 'الأنصاري', 'الخليفي', 'الشمري', 'البوعينين', 'المناعي', 'السويدي']

// Creates an optional demo classroom so the teacher can try every feature.
export const DEMO_NAME = 'صف تجريبي DEMO'
let offlineDemoClass = null
const sampleKey = owner => `sc-created-sample-v1:${owner}`
function storedSample(owner) { try { return localStorage.getItem(sampleKey(owner)) } catch { return null } }
// Only an ID this client recorded on creation qualifies, never a name match.
export const isDemo = (c) => {
  const owner = getState().user?.id
  return !!owner && c?.owner_id === owner && c.id === (isDemoMode() ? offlineDemoClass : storedSample(owner))
}
export function deleteSampleClass(id) {
  const c = getState().data.sc_classrooms.get(id)
  if (!isDemo(c)) return false
  remove('sc_classrooms', id)
  if (isDemoMode()) offlineDemoClass = null
  else try { localStorage.removeItem(sampleKey(c.owner_id)) } catch {}
  return true
}
export function createSampleClass(count = 16) {
  const existing = rows('sc_classrooms').find(isDemo)
  if (existing) return existing
  const cls = insert('sc_classrooms', { name: DEMO_NAME, subject: 'التربية الإسلامية (تجريبي)', rows_count: 4, seats_per_row: 4, row_labels: ['النجوم', 'المبدعون', 'المستكشفون', 'الصقور'], sort: rows('sc_classrooms').length })
  if (isDemoMode()) offlineDemoClass = cls.id
  else try { localStorage.setItem(sampleKey(cls.owner_id), cls.id) } catch {}
  const inds = rows('sc_indicators').sort((a, b) => a.sort - b.sort)
  const groups = bulkInsert('sc_groups', ['النجوم', 'المبدعون', 'المستكشفون', 'الصقور'].map((name, i) => ({ classroom_id: cls.id, name, color: ['#0ea5e9', '#f97316', '#22c55e', '#a855f7'][i], points: Math.floor(Math.random() * 20), sort: i })))
  const students = bulkInsert('sc_students', Array.from({ length: count }, (_, i) => ({
    classroom_id: cls.id, full_name: `${FIRST[i % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`, student_code: 'DEMO-' + cls.id + '-' + String(i + 1).padStart(2, '0'), info: { vip: i < 3 },
    seat_row: Math.floor(i / 4), seat_col: i % 4, group_id: groups[Math.floor(i / 4)].id, photo: avatarSVG(i),
    indicator_id: inds.length ? inds[[0, 1, 1, 0, 2, 1, 5, 0, 3, 1, 4, 6][i % 12] % inds.length].id : null,
  })))
  groups.forEach((g, i) => update('sc_groups', g.id, { leader_id: students[i * 4].id }))
  const ability = students.map(() => 0.45 + Math.random() * 0.55)
  const colNames = [['تدريبات‖تدريب 1', 10, -21], ['تدريبات‖تدريب 2', 10, -14], ['الواجبات‖واجب 1', 10, -12], ['الواجبات‖واجب 2', 10, -6], ['الاختبارات القصيرة‖اختبار 1', 20, -10], ['مشروع‖المشروع', 20, -4], ['سلوك‖الانضباط', 5, -3], ['سلوك‖الأدوات', 5, -2], ['المشاركة الصفية', 5, -1]]
  const cols = bulkInsert('sc_grade_columns', colNames.map(([name, max, days], i) => { const d = new Date(); d.setDate(d.getDate() + days); return { classroom_id: cls.id, name, max_score: max, taken_on: d.toISOString().slice(0, 10), sort: i } }))
  const grades = []
  cols.forEach((c, ci) => students.forEach((s, si) => {
    const v = Math.min(c.max_score, Math.max(0, Math.round((ability[si] + (ci * 0.03) + (Math.random() - 0.5) * 0.25) * c.max_score * 2) / 2))
    if ((si + ci) % 7 === 0) return // some marks left empty on purpose, to show the «no mark» case
    grades.push({ column_id: c.id, student_id: s.id, score: v })
  }))
  bulkInsert('sc_grades', grades)
  const cmap = {}
  students.forEach((s, i) => { cmap[s.student_code] = { phones: [{ label: 'رقم 1', num: '974000000' + String(i + 1).padStart(2, '0') }, ...(i % 3 === 0 ? [{ label: 'رقم 2', num: '974000001' + String(i + 1).padStart(2, '0') }] : [])], guardian: 'ولي أمر تجريبي', nameEn: 'Demo ' + (i + 1) } })
  putDemoContacts(cmap) // dummy numbers (not real Qatar numbers), stored on this device only
  const now = Date.now()
  const tasks = bulkInsert('sc_tasks', [
    ['تجربة الطفو والغوص', 'سجّل ملاحظاتك عن الأجسام التي تطفو والتي تغوص', 10, 'medium', -60],
    ['ورقة عمل: حالات المادة', 'أكمل الجدول وأجب عن الأسئلة', 5, 'easy', -2880],
    ['مشروع: نموذج الخلية', 'اصنع نموذجًا للخلية الحيوانية مع المجموعة', 20, 'hard', -10080],
  ].map(([title, description, max_score, difficulty, mins]) => ({ classroom_id: cls.id, title, description, max_score, difficulty, starts_at: new Date(now + mins * 60000).toISOString(), due_at: new Date(now + (mins + 45) * 60000).toISOString() })))
  const statuses = ['not_started', 'started', 'working', 'working', 'help', 'submitted', 'submitted', 'graded']
  const as = []
  tasks.forEach((t, ti) => students.forEach((s, si) => {
    const status = ti === 0 ? statuses[(si * 3) % statuses.length] : ti === 1 ? (si % 6 === 0 ? 'working' : 'graded') : (si % 3 === 0 ? 'submitted' : 'graded')
    as.push({ task_id: t.id, student_id: s.id, status, score: status === 'graded' ? Math.round(ability[si] * t.max_score) : null })
  }))
  bulkInsert('sc_task_assignments', as)
  const notes = []
  students.forEach((s, i) => {
    for (let k = 0; k < (i % 4); k++) notes.push({ student_id: s.id, kind: 'participation', body: 'مشاركة صفية', points: 1 })
    if (i % 3 === 0) notes.push({ student_id: s.id, kind: 'positive', body: 'تعاون رائع مع زملائه في المجموعة', points: 0 })
    if (i % 7 === 3) notes.push({ student_id: s.id, kind: 'improve', body: 'يحتاج إلى تنظيم دفتره وتسليم الواجبات في وقتها', points: 0 })
  })
  bulkInsert('sc_notes', notes)
  const att = []
  for (let d = 4; d >= 0; d--) {
    const day = new Date(); day.setDate(day.getDate() - d)
    const iso = d === 0 ? todayISO() : day.toISOString().slice(0, 10)
    students.forEach((s, i) => att.push({ student_id: s.id, day: iso, status: (i + d) % 13 === 0 ? 'absent' : (i + d) % 9 === 0 ? 'late' : 'present' }))
  }
  bulkInsert('sc_attendance', att)
  bulkInsert('sc_indicator_history', students.filter((s) => s.indicator_id).map((s) => {
    const ind = inds.find((x) => x.id === s.indicator_id)
    return { student_id: s.id, indicator_id: ind.id, indicator_name: ind.name, indicator_emoji: ind.emoji, indicator_color: ind.color }
  }))
  update('sc_classrooms', cls.id, { active_task_id: tasks[0].id, timer: { duration: 15 * 60000, remaining: 15 * 60000, running: false } })
  return cls
}
