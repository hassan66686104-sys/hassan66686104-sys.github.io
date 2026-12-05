import { useEffect, useMemo, useState, memo } from 'react'
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useSensor, useSensors, useDraggable, useDroppable } from '@dnd-kit/core'
import { insert, update, remove, rows, toast } from '../lib/store'
import { setTaskStatus } from '../lib/actions'
import { TASK_STATUSES, STATUS, DIFFICULTIES, DIFF, DONE, fmt, fmtDateTime, byName, dn } from '../lib/utils'
import { Btn, Modal, Field, inputCls, Avatar, Progress, Empty, Segmented } from '../components/ui'

const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16) }

export function TaskModal({ open, onClose, cls, idx, task, onSaved, quick }) {
  const [f, setF] = useState({})
  const [target, setTarget] = useState('all')
  const [picked, setPicked] = useState(new Set())
  const [groupId, setGroupId] = useState('')
  useEffect(() => {
    if (!open) return
    const now = new Date()
    setF(task ? { title: task.title, description: task.description || '', starts_at: toLocal(task.starts_at), due_at: toLocal(task.due_at), max_score: task.max_score, difficulty: task.difficulty }
      : { title: '', description: '', starts_at: toLocal(now.toISOString()), due_at: toLocal(new Date(now.getTime() + 45 * 60000).toISOString()), max_score: 10, difficulty: 'medium' })
    setTarget(task ? 'keep' : 'all'); setPicked(new Set()); setGroupId(idx.groups[0]?.id || '')
  }, [open, task])
  if (!open) return null
  const save = () => {
    if (!f.title?.trim()) return
    const v = { title: f.title.trim(), description: f.description.trim() || null, starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : null, due_at: f.due_at ? new Date(f.due_at).toISOString() : null, max_score: Number(f.max_score) || 0, difficulty: f.difficulty }
    let t
    if (task) { update('sc_tasks', task.id, v); t = task } else t = insert('sc_tasks', { ...v, classroom_id: cls.id })
    let ids = []
    if (target === 'all') ids = idx.students.map((s) => s.id)
    if (target === 'group') ids = idx.students.filter((s) => s.group_id === groupId).map((s) => s.id)
    if (target === 'pick') ids = [...picked]
    const existing = new Set((idx.assignmentsByTask.get(t.id) || []).map((a) => a.student_id))
    for (const id of ids) if (!existing.has(id)) setTaskStatus(t.id, id, 'not_started')
    toast(task ? 'تم تحديث المهمة' : `أُنشئت المهمة وأُسندت لـ ${ids.length} طالب`, 'success')
    onSaved?.(t)
    onClose()
  }
  const students = [...idx.students].sort(byName)
  return (
    <Modal open onClose={onClose} wide title={task ? 'تعديل المهمة' : quick ? 'مهمة سريعة' : 'مهمة جديدة'}
      footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ</Btn></>}>
      <Field label="عنوان المهمة"><input autoFocus className={inputCls} value={f.title || ''} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="الوصف"><textarea rows={2} className={inputCls} value={f.description || ''} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="موعد البدء"><input type="datetime-local" className={inputCls} value={f.starts_at || ''} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></Field>
        <Field label="موعد الانتهاء"><input type="datetime-local" className={inputCls} value={f.due_at || ''} onChange={(e) => setF({ ...f, due_at: e.target.value })} /></Field>
        <Field label="الدرجة المخصصة"><input type="number" min="0" className={inputCls} value={f.max_score ?? ''} onChange={(e) => setF({ ...f, max_score: e.target.value })} /></Field>
        <Field label="مستوى الصعوبة">
          <div className="flex gap-1.5">{DIFFICULTIES.map((d) => (
            <button key={d.key} onClick={() => setF({ ...f, difficulty: d.key })} className="flex-1 py-2 rounded-lg text-sm border-2" style={f.difficulty === d.key ? { background: d.color, color: '#fff', borderColor: d.color } : { borderColor: d.color + '44', color: d.color }}>{d.label}</button>
          ))}</div>
        </Field>
      </div>
      <Field label={task ? 'إسناد لطلاب إضافيين' : 'إسناد المهمة إلى'}>
        <Segmented value={target} onChange={setTarget} options={[...(task ? [{ value: 'keep', label: 'بدون تغيير' }] : []), { value: 'all', label: 'الفصل بالكامل' }, { value: 'group', label: 'مجموعة' }, { value: 'pick', label: 'طلاب محددون' }]} />
      </Field>
      {target === 'group' && (idx.groups.length ? (
        <select className={inputCls} value={groupId} onChange={(e) => setGroupId(e.target.value)}>{idx.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
      ) : <div className="text-sm text-slate-400">لا توجد مجموعات بعد.</div>)}
      {target === 'pick' && (
        <div className="max-h-56 overflow-y-auto grid sm:grid-cols-2 gap-1 border rounded-xl p-2">
          {students.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm p-1 rounded hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" className="accent-brand-600" checked={picked.has(s.id)} onChange={() => { const n = new Set(picked); n.has(s.id) ? n.delete(s.id) : n.add(s.id); setPicked(n) }} />{dn(s.full_name)}
            </label>
          ))}
        </div>
      )}
    </Modal>
  )
}

export default function TasksView({ cls, idx, data, openStudent }) {
  const [taskFilter, setTaskFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [dragId, setDragId] = useState(null)
  const [view, setView] = useState('kanban')
  const [grading, setGrading] = useState(null)
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }))
  const tasksMap = useMemo(() => new Map(idx.tasks.map((t) => [t.id, t])), [idx.tasks])
  const studentsMap = useMemo(() => new Map(idx.students.map((s) => [s.id, s])), [idx.students])

  const cards = useMemo(() => {
    const list = []
    for (const [tid, as] of idx.assignmentsByTask) if (taskFilter === 'all' || taskFilter === tid) list.push(...as)
    return list
  }, [idx, taskFilter])
  const columns = useMemo(() => {
    const m = Object.fromEntries(TASK_STATUSES.map((s) => [s.key, []]))
    for (const a of cards) m[a.status]?.push(a)
    for (const k in m) m[k].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    return m
  }, [cards])

  const onDragEnd = ({ active, over }) => {
    setDragId(null)
    if (!over) return
    const a = data.sc_task_assignments.get(active.id)
    if (!a || a.status === over.id) return
    if (over.id === 'graded') { setGrading(a); return }
    update('sc_task_assignments', a.id, { status: over.id })
  }
  const delTask = (t) => { if (confirm(`حذف المهمة «${t.title}» وجميع حالاتها؟`)) { remove('sc_tasks', t.id); if (taskFilter === t.id) setTaskFilter('all') } }
  const dragA = dragId ? data.sc_task_assignments.get(dragId) : null

  return (
    <div className="p-3 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={view} onChange={setView} options={[{ value: 'kanban', label: '🗂️ لوحة كانبان' }, { value: 'list', label: '📃 قائمة المهام' }]} />
        <select className={inputCls + ' !w-auto !py-1.5 text-sm max-w-xs'} value={taskFilter} onChange={(e) => setTaskFilter(e.target.value)}>
          <option value="all">كل المهام ({idx.tasks.length})</option>
          {idx.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <div className="flex-1" />
        <Btn variant="primary" onClick={() => setModal('new')}>＋ مهمة جديدة</Btn>
      </div>

      {!idx.tasks.length ? (
        <Empty icon="📋" title="لا توجد مهام بعد">أنشئ مهمة وأسندها لطالب أو مجموعة أو للفصل كاملًا ثم تابعها على لوحة كانبان.</Empty>
      ) : view === 'list' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {idx.tasks.map((t) => {
            const as = idx.assignmentsByTask.get(t.id) || []
            const done = as.filter((a) => DONE.has(a.status)).length
            const help = as.filter((a) => a.status === 'help').length
            const late = t.due_at && new Date(t.due_at) < new Date() && done < as.length
            return (
              <div key={t.id} className="bg-white rounded-2xl border border-slate-100 shadow-card p-4">
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <div className="font-bold text-slate-800">{t.title}</div>
                    {t.description && <div className="text-sm text-slate-500 mt-0.5 line-clamp-2">{t.description}</div>}
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ background: DIFF[t.difficulty]?.color }}>{DIFF[t.difficulty]?.label}</span>
                </div>
                <div className="text-xs text-slate-500 mt-2 space-y-0.5">
                  <div>🕘 {fmtDateTime(t.starts_at)} ← {fmtDateTime(t.due_at)} {late && <span className="text-red-600 font-semibold">· متأخرة</span>}</div>
                  <div>🎯 الدرجة: {fmt(t.max_score)} · 👥 {as.length} طالب {help > 0 && <span className="text-red-600">· 🙋 {help}</span>}</div>
                </div>
                <div className="mt-2"><Progress value={as.length ? (done / as.length) * 100 : 0} /><div className="text-[11px] text-slate-400 mt-0.5">أنجز {done} من {as.length}</div></div>
                <div className="flex gap-1.5 mt-3">
                  <Btn size="sm" onClick={() => { setTaskFilter(t.id); setView('kanban') }}>🗂️ اللوحة</Btn>
                  <Btn size="sm" onClick={() => update('sc_classrooms', cls.id, { active_task_id: t.id })} disabled={cls.active_task_id === t.id}>{cls.active_task_id === t.id ? '📡 المهمة الحالية' : '📡 اجعلها الحالية'}</Btn>
                  <div className="flex-1" />
                  <Btn size="sm" variant="ghost" onClick={() => setModal(t)}>✏️</Btn>
                  <Btn size="sm" variant="ghost" onClick={() => delTask(t)}>🗑</Btn>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <DndContext sensors={sensors} onDragStart={(e) => setDragId(e.active.id)} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
          <div className="flex gap-3 overflow-x-auto scroll-thin pb-3">
            {TASK_STATUSES.map((s) => (
              <KanbanColumn key={s.key} status={s} count={columns[s.key].length}>
                {columns[s.key].map((a) => (
                  <KanbanCard key={a.id} a={a} student={studentsMap.get(a.student_id)} task={tasksMap.get(a.task_id)} showTask={taskFilter === 'all'} onOpen={openStudent} onGrade={setGrading} />
                ))}
              </KanbanColumn>
            ))}
          </div>
          <DragOverlay dropAnimation={null}>{dragA && <div className="w-60 rotate-2"><KanbanCard a={dragA} student={studentsMap.get(dragA.student_id)} task={tasksMap.get(dragA.task_id)} showTask overlay /></div>}</DragOverlay>
        </DndContext>
      )}

      <TaskModal open={!!modal} onClose={() => setModal(null)} cls={cls} idx={idx} task={modal === 'new' ? null : modal} />
      <GradeModal a={grading} onClose={() => setGrading(null)} task={grading && tasksMap.get(grading.task_id)} student={grading && studentsMap.get(grading.student_id)} />
    </div>
  )
}

function KanbanColumn({ status, count, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.key })
  return (
    <div ref={setNodeRef} className={`w-56 xl:flex-1 xl:min-w-[200px] shrink-0 rounded-2xl p-2 transition ${isOver ? 'ring-2' : ''}`} style={{ background: status.color + '10', '--tw-ring-color': status.color }}>
      <div className="flex items-center gap-2 px-1.5 py-1 mb-1">
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: status.color }} />
        <span className="font-bold text-sm text-slate-700">{status.icon} {status.label}</span>
        <span className="mr-auto text-xs bg-white rounded-full px-2 py-0.5 text-slate-500">{count}</span>
      </div>
      <div className="space-y-2 min-h-[120px] max-h-[calc(100vh-260px)] overflow-y-auto scroll-thin">{children}</div>
    </div>
  )
}

const KanbanCard = memo(function KanbanCard({ a, student, task, showTask, onOpen, onGrade, overlay }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: a.id, disabled: overlay })
  if (!student || !task) return null
  return (
    <div ref={overlay ? undefined : setNodeRef} {...(overlay ? {} : listeners)} {...(overlay ? {} : attributes)} style={{ opacity: isDragging ? 0.3 : 1, touchAction: 'manipulation' }}
      className="bg-white rounded-xl p-2.5 shadow-sm border border-slate-100 cursor-grab active:cursor-grabbing">
      <div className="flex items-center gap-2">
        <Avatar student={student} size={30} />
        <button className="font-semibold text-sm truncate flex-1 text-right hover:text-brand-700" onClick={() => onOpen?.(student.id)}>{dn(student.full_name)}</button>
      </div>
      {showTask && <div className="text-xs text-slate-500 mt-1.5 truncate">📋 {task.title}</div>}
      <div className="flex items-center gap-1 mt-1.5 text-xs">
        {a.score != null ? <span className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold">{fmt(a.score)}/{fmt(task.max_score)}</span> : null}
        <span className="text-slate-400 mr-auto">{fmtDateTime(a.updated_at)}</span>
        {(a.status === 'submitted' || a.status === 'graded') && onGrade && <button onClick={() => onGrade(a)} className="text-violet-600 hover:underline">تقييم</button>}
      </div>
    </div>
  )
})

function GradeModal({ a, onClose, task, student }) {
  const [score, setScore] = useState('')
  const [fb, setFb] = useState('')
  useEffect(() => { if (a) { setScore(a.score ?? ''); setFb(a.feedback || '') } }, [a])
  if (!a || !task) return null
  const save = () => {
    update('sc_task_assignments', a.id, { status: 'graded', score: score === '' ? null : Math.min(Number(task.max_score), Number(score)), feedback: fb || null })
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`تقييم: ${student?.full_name}`} footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ التقييم</Btn></>}>
      <div className="text-sm text-slate-500 mb-3">📋 {task.title}</div>
      <Field label={`الدرجة (من ${fmt(task.max_score)})`}><input autoFocus type="number" min="0" max={task.max_score} className={inputCls} value={score} onChange={(e) => setScore(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
      <div className="flex gap-1 mb-3">{[1, 0.9, 0.75, 0.5].map((r) => <Btn key={r} size="sm" onClick={() => setScore(+(task.max_score * r).toFixed(1))}>{Math.round(r * 100)}%</Btn>)}</div>
      <Field label="تغذية راجعة"><textarea rows={2} className={inputCls} value={fb} onChange={(e) => setFb(e.target.value)} /></Field>
    </Modal>
  )
}
