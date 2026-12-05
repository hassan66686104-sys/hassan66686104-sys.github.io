import { useMemo, useState, memo } from 'react'
import { update, toast } from '../lib/store'
import { setTaskStatus, applyIndicator } from '../lib/actions'
import { TASK_STATUSES, STATUS, DONE, fmt, level, byName, dn } from '../lib/utils'
import { Btn, Avatar, Progress, Segmented, inputCls, Empty } from '../components/ui'
import Timer from '../components/Timer'
import { TaskModal } from './TasksView'

export default function LiveView({ cls, idx, data, openStudent }) {
  const [filter, setFilter] = useState('all')
  const [sort, setSort] = useState('seat')
  const [newTask, setNewTask] = useState(false)
  const [full, setFull] = useState(false)
  const task = cls.active_task_id ? data.sc_tasks.get(cls.active_task_id) : null
  const indicators = useMemo(() => [...data.sc_indicators.values()].sort((a, b) => a.sort - b.sort), [data.sc_indicators])

  const statusOf = useMemo(() => {
    const m = new Map()
    if (task) for (const a of idx.assignmentsByTask.get(task.id) || []) m.set(a.student_id, a)
    return m
  }, [task, idx])

  const counts = useMemo(() => {
    const c = Object.fromEntries(TASK_STATUSES.map((s) => [s.key, 0]))
    for (const a of statusOf.values()) c[a.status]++
    return c
  }, [statusOf])
  const assigned = statusOf.size
  const finished = counts.submitted + counts.graded
  const progress = assigned ? (TASK_STATUSES.reduce((sum, s, i) => sum + counts[s.key] * [0, 0.25, 0.5, 0.4, 1, 1][i], 0) / assigned) * 100 : 0

  let list = idx.students.filter((s) => {
    const a = statusOf.get(s.id)
    if (filter === 'notdone') return task ? !a || !DONE.has(a.status) : true
    if (filter === 'help') return task ? a?.status === 'help' : idx.stats.get(s.id)?.help
    if (filter === 'done') return a && DONE.has(a.status)
    return true
  })
  const order = Object.fromEntries(TASK_STATUSES.map((s, i) => [s.key, i]))
  if (sort === 'seat') list.sort((a, b) => ((a.seat_row ?? 999) * 100 + (a.seat_col ?? 0)) - ((b.seat_row ?? 999) * 100 + (b.seat_col ?? 0)))
  if (sort === 'name') list.sort(byName)
  if (sort === 'status') list.sort((a, b) => (order[statusOf.get(a.id)?.status] ?? -1) - (order[statusOf.get(b.id)?.status] ?? -1))
  if (sort === 'help') list.sort((a, b) => (statusOf.get(b.id)?.status === 'help') - (statusOf.get(a.id)?.status === 'help'))
  if (sort === 'grade') list.sort((a, b) => (idx.stats.get(b.id)?.pct ?? -1) - (idx.stats.get(a.id)?.pct ?? -1))
  if (sort === 'indicator') list.sort((a, b) => (data.sc_indicators.get(a.indicator_id)?.sort ?? 99) - (data.sc_indicators.get(b.indicator_id)?.sort ?? 99))

  const setActive = (id) => update('sc_classrooms', cls.id, { active_task_id: id || null })
  const assignAll = () => {
    for (const s of idx.students) if (!statusOf.has(s.id)) setTaskStatus(task.id, s.id, 'not_started')
    toast('تم إسناد المهمة لجميع الطلاب', 'success')
  }
  const bulk = (status) => {
    for (const s of list) if (statusOf.has(s.id)) setTaskStatus(task.id, s.id, status)
  }

  const goFull = () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.()
    setFull(!full)
  }

  return (
    <div className="p-3 sm:p-5 space-y-3">
      <div className="grid lg:grid-cols-[1fr_auto] gap-3">
        <div className="glass-pane rounded-2xl border border-slate-100 shadow-card p-3 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-sm font-bold text-red-600"><span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />مباشر</span>
            <select className={inputCls + ' !w-auto flex-1 min-w-[180px] font-semibold'} value={task?.id || ''} onChange={(e) => setActive(e.target.value)}>
              <option value="">— بدون مهمة (متابعة المؤشرات) —</option>
              {idx.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
            <Btn size="sm" variant="primary" onClick={() => setNewTask(true)}>＋ مهمة سريعة</Btn>
            {task && assigned < idx.students.length && <Btn size="sm" onClick={assignAll}>إسناد للجميع ({idx.students.length - assigned})</Btn>}
            <Btn size="sm" variant="ghost" onClick={goFull} title="ملء الشاشة">⛶</Btn>
          </div>
          {task ? (
            <>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {TASK_STATUSES.map((s) => (
                  <button key={s.key} onClick={() => bulk(s.key)} title={`تعيين «${s.label}» لكل الطلاب المعروضين`} className="rounded-xl p-2 text-center border hover:shadow-sm" style={{ borderColor: s.color + '44', background: s.color + '0d' }}>
                    <div className="text-2xl font-bold" style={{ color: s.color }}>{counts[s.key]}</div>
                    <div className="text-[11px] text-slate-600">{s.icon} {s.label}</div>
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-500 mb-1"><span>تقدّم الفصل في المهمة</span><span>انتهى {finished} من {assigned} · يحتاج مساعدة {counts.help}</span></div>
                <Progress value={progress} h={12} color={counts.help ? 'linear-gradient(90deg,#348780,#4fa29b)' : '#348780'} />
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-500">اختر مهمة لمتابعة حالة كل طالب فيها، أو تابع المؤشرات مباشرة من البطاقات.</div>
          )}
        </div>
        <div className="lg:w-72"><Timer cls={cls} big /></div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'الكل' }, { value: 'notdone', label: 'لم ينجزوا' }, { value: 'help', label: '🙋 يحتاجون مساعدة' }, { value: 'done', label: 'أنجزوا' }]} />
        <select className={inputCls + ' !w-auto !py-1.5 text-sm'} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="seat">ترتيب المقاعد</option><option value="name">الاسم</option><option value="status">الحالة</option><option value="help">المحتاجون للمساعدة أولًا</option><option value="grade">التقييم</option><option value="indicator">المؤشر</option>
        </select>
        <span className="text-xs text-slate-400">{list.length} طالب</span>
      </div>

      {list.length ? (
        <div className="grid gap-2.5" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))' }}>
          {list.map((s) => (
            <LiveTile key={s.id} s={s} task={task} a={statusOf.get(s.id)} stat={idx.stats.get(s.id)} ind={s.indicator_id ? data.sc_indicators.get(s.indicator_id) : null} indicators={indicators} onOpen={openStudent} />
          ))}
        </div>
      ) : <Empty icon="🎉" title="لا يوجد طلاب في هذا التصنيف" />}

      <TaskModal open={newTask} onClose={() => setNewTask(false)} cls={cls} idx={idx} onSaved={(t) => setActive(t.id)} quick />
    </div>
  )
}

const LiveTile = memo(function LiveTile({ s, task, a, stat, ind, indicators, onOpen }) {
  const st = a ? STATUS[a.status] : null
  const lv = level(stat?.pct)
  return (
    <div className={`bg-white rounded-2xl border-2 p-2.5 shadow-sm transition ${a?.status === 'help' ? 'pulse-ring' : ''}`} style={{ borderColor: st ? st.color + '88' : '#e2e8f0' }}>
      <button onClick={() => onOpen(s.id)} className="flex items-center gap-2 w-full text-right">
        <div className="relative"><Avatar student={s} size={38} />{ind && <span className="absolute -top-1 -left-1 text-sm">{ind.emoji}</span>}</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-sm truncate">{dn(s.full_name)}</div>
          <div className="text-[11px] flex gap-2"><span style={{ color: lv.color }}>{stat?.pct == null ? '—' : fmt(stat.pct, 0) + '%'}</span><span className="text-slate-400">مهام {stat?.tasksDone || 0}/{stat?.tasksTotal || 0}</span></div>
        </div>
      </button>
      {task ? (
        a ? (
          <>
            <div className="text-xs font-semibold mt-1.5 mb-1" style={{ color: st.color }}>{st.icon} {st.label}</div>
            <div className="grid grid-cols-6 gap-0.5">
              {TASK_STATUSES.map((x) => (
                <button key={x.key} title={x.label} onClick={() => setTaskStatus(task.id, s.id, x.key)}
                  className="h-7 rounded-md text-sm transition" style={a.status === x.key ? { background: x.color, color: '#fff' } : { background: x.color + '14' }}>{x.icon}</button>
              ))}
            </div>
          </>
        ) : <button className="w-full mt-2 text-xs py-1.5 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200" onClick={() => setTaskStatus(task.id, s.id, 'not_started')}>غير مُسندة — إسناد</button>
      ) : (
        <div className="flex gap-0.5 mt-2 flex-wrap">
          {indicators.map((i) => (
            <button key={i.id} title={i.name} onClick={() => applyIndicator([s.id], i)} className="w-7 h-7 rounded-md text-sm" style={ind?.id === i.id ? { background: i.color + '30', outline: `2px solid ${i.color}` } : { background: '#f8fafc' }}>{i.emoji}</button>
          ))}
        </div>
      )}
    </div>
  )
})
