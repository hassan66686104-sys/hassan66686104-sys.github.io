import { useEffect, useState } from 'react'
import { useStore } from '../lib/store'

const presets = [['تحضير الحصة', 'Prepare a lesson'], ['رصد الدرجات', 'Enter grades'], ['مراجعة الحضور', 'Review attendance'], ['متابعة الواجبات', 'Follow up on homework']]
const taskKey = owner => `sc-teacher-tasks-v1:${owner}`
const get = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const taskDate = task => new Date(`${task.date}T${task.time}`)
const validDate = (date, time) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false
  const d = taskDate({ date, time })
  return Number.isFinite(d.getTime()) && d.getHours() === +time.slice(0, 2) && d.getMinutes() === +time.slice(3)
}
const blank = { title: '', date: '', time: '', classId: '', color: '' }
const taskColors = [
  ['blue', 'أزرق', 'Blue', '#eaf4ff', '#205b9e'],
  ['green', 'أخضر', 'Green', '#e8f7ed', '#236442'],
  ['purple', 'بنفسجي', 'Purple', '#f1eaff', '#6944a4'],
  ['rose', 'وردي', 'Pink', '#fcebf2', '#9b3b65'],
  ['orange', 'برتقالي', 'Orange', '#fff0e4', '#a54b19'],
]
const taskColor = value => taskColors.find(c => c[0] === value)
function TaskColor({ text, value, onChange, title }) {
  const color = taskColor(value)
  return <label className={title ? 'mt-1.5 flex max-w-full items-center gap-1 text-xs font-normal' : 'text-sm font-bold'}>
    {title ? <span className="sr-only">{text(`لون مهمة ${title}`, `Color for ${title}`)}</span> : text('لون المهمة', 'Task color')}
    <select data-task-color value={color?.[0] || ''} onChange={e => onChange(e.target.value)} className={title ? 'max-w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-2 text-slate-700' : 'mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2'}>
      <option value="">{title ? text('اللون', 'Color') : text('اللون الافتراضي', 'Default color')}</option>
      {taskColors.map(([id, ar, en]) => <option key={id} value={id}>{text(ar, en)}</option>)}
    </select>
  </label>
}

export default function HomeTasks({ owner, home, lang, placement = 'alerts' }) {
  const en = lang === 'en', text = (ar, english) => en ? english : ar
  const key = taskKey(owner)
  const table = placement === 'table'
  const st = useStore()
  const classOptions = Array.from(st.data.sc_classrooms?.values?.() ?? []).filter(c => c && c.name)
  const [tasks, setTasks] = useState(() => { const saved = get(key, []); return Array.isArray(saved) ? saved : [] })
  const [form, setForm] = useState(false)
  const [draft, setDraft] = useState(blank)
  const [error, setError] = useState('')
  const [now, setNow] = useState(Date.now)
  const [reminder, setReminder] = useState({ key: '', start: 0, dismissedCycle: -1 })
  const weekday = new Intl.DateTimeFormat(en ? 'en' : 'ar-QA', { weekday: 'long' })
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const sync = () => { const next = get(key, []); if (Array.isArray(next)) setTasks(next) }
    const change = e => { if (e.key === key) sync() }
    const timer = setInterval(tick, 1000)
    window.addEventListener('storage', change); window.addEventListener('sc-home-tasks-update', sync); window.addEventListener('pageshow', tick); document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); window.removeEventListener('storage', change); window.removeEventListener('sc-home-tasks-update', sync); window.removeEventListener('pageshow', tick); document.removeEventListener('visibilitychange', tick) }
  }, [key])
  const sorted = [...tasks].filter(task => validDate(task.date, task.time)).sort((a, b) => Number(a.done) - Number(b.done) || taskDate(a) - taskDate(b))
  const due = sorted.filter(task => !task.done && taskDate(task).getTime() <= now)
  const dueKey = due.map(task => task.id).join(',')
  // Restart only when the due set changes. Hiding or dismissing a banner never
  // completes its tasks, and repeating the banner never repeats device pushes.
  useEffect(() => {
    setReminder({ key: dueKey, start: Date.now(), dismissedCycle: -1 })
  }, [dueKey])
  useEffect(() => {
    if (table || !dueKey || !('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return
    let available = true
    navigator.serviceWorker.getRegistration().then(async registration => {
      if (!available || !registration?.active) return
      const noticeKey = `${key}:notified`
      const previous = get(noticeKey, [])
      const notified = new Set(Array.isArray(previous) ? previous : [])
      const upcoming = due.filter(task => !notified.has(task.id) && now - taskDate(task).getTime() < 15 * 60 * 1000)
      if (!upcoming.length) return
      const title = text('حان موعد المهمة', 'Task due')
      const body = upcoming.map(task => `${task.title} (${task.time})`).join(' · ')
      upcoming.forEach(task => notified.add(task.id))
      try { localStorage.setItem(noticeKey, JSON.stringify([...notified].slice(-200))) } catch { return }
      await registration.showNotification(title, { body, tag: 'sc-home-tasks', icon: './icon-192.png?v=5' })
    }).catch(() => {})
    return () => { available = false }
  }, [dueKey, key, lang, table])
  const save = next => {
    try { localStorage.setItem(key, JSON.stringify(next)); window.dispatchEvent(new Event('sc-home-tasks-update')); setTasks(next); setError(''); return true }
    catch { setError(text('تعذّر الحفظ على هذا الجهاز.', 'Could not save on this device.')); return false }
  }
  const add = e => {
    e.preventDefault()
    const title = draft.title.trim()
    if (!title || !validDate(draft.date, draft.time)) { setError(text('اكتب المهمة وحدد تاريخًا ووقتًا صالحين.', 'Enter a task and a valid date and time.')); return }
    const cls = classOptions.find(c => c.id === draft.classId)
    if (save([...tasks, { ...draft, title, className: cls?.name || '', id: crypto.randomUUID(), done: false }])) { setDraft(blank); setForm(false); setNow(Date.now()) }
  }
  const complete = id => save(tasks.map(task => task.id === id ? { ...task, done: true } : task))
  const elapsed = Math.max(0, now - reminder.start)
  const cycle = Math.floor(elapsed / 60000)
  const alert = due.length > 0 && (reminder.key !== dueKey || (elapsed % 60000 < 10000 && reminder.dismissedCycle !== cycle))
  if (table ? !home : (home || !alert)) return null
  return <section data-no-i18n data-home-tasks dir={en ? 'ltr' : 'rtl'} aria-label={text('جدول مهامي', 'My tasks')} className={'mt-4 rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 sm:p-4' + (table ? '' : ' mx-4 sm:mx-6')}>
    {alert && <div data-home-task-alert className="mb-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-950">
      <div className="flex items-center justify-between gap-2"><span role="status">{text('مهام مستحقة', 'Tasks due')}</span><button type="button" className="min-h-[44px] min-w-[44px] rounded-lg border border-amber-300" onClick={() => setReminder(x => ({ ...x, dismissedCycle: cycle }))} aria-label={text('إخفاء تنبيه المهام', 'Dismiss task alert')}>×</button></div>
      <ul>{due.map(task => <li key={task.id} className="flex items-center justify-between gap-2 border-t border-amber-200 py-1"><span className="min-w-0 break-words">{task.title}</span><button type="button" data-task-alert-complete className="min-h-[44px] shrink-0 rounded-lg border border-amber-300 bg-white px-2" aria-label={text(`منجز: ${task.title}`, `Complete: ${task.title}`)} onClick={() => complete(task.id)}>{text('منجز', 'Complete')}</button></li>)}</ul>
    </div>}
    {home && <>
      <div className="flex items-center justify-between gap-2"><h2 className="text-xl font-extrabold text-[#0b4767]">{text('جدول مهامي', 'My tasks')}</h2><button type="button" data-task-compose className="min-h-[44px] rounded-lg bg-[#1f6fc5] px-3 text-sm font-bold text-white" onClick={() => setForm(x => !x)}>{form ? text('إغلاق', 'Close') : text('إضافة مهمة', 'Add task')}</button></div>
      {form && <form data-home-task-form onSubmit={add} className="mt-2 grid gap-2 rounded-xl bg-blue-50 p-3 sm:grid-cols-2">
        <label className="text-sm font-bold">{text('خيارات جاهزة', 'Suggested tasks')}<select data-task-preset className="mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2" value="" onChange={e => setDraft(x => ({ ...x, title: e.target.value }))}><option value="">{text('اختر مهمة جاهزة', 'Choose a suggested task')}</option>{presets.map(pair => <option key={pair[1]} value={pair[en ? 1 : 0]}>{pair[en ? 1 : 0]}</option>)}</select></label>
        <label className="text-sm font-bold">{text('الصف', 'Class')}<select data-task-class className="mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2" value={draft.classId} onChange={e => setDraft(x => ({ ...x, classId: e.target.value }))}><option value="">{text('كل الصفوف', 'All classes')}</option>{classOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="text-sm font-bold">{text('اسم المهمة', 'Task name')}<input data-task-title className="mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2" required maxLength={120} value={draft.title} onChange={e => setDraft(x => ({ ...x, title: e.target.value }))} /></label>
        <label className="min-w-0 text-sm font-bold">{text('التاريخ', 'Date')}<input data-task-date type="date" className="mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2" required value={draft.date} onChange={e => setDraft(x => ({ ...x, date: e.target.value }))} />{validDate(draft.date, '12:00') && <span>{weekday.format(taskDate({ ...draft, time: '12:00' }))}</span>}</label>
        <label className="min-w-0 text-sm font-bold">{text('الوقت', 'Time')}<input data-task-time type="time" className="mt-1 block min-h-[44px] w-full rounded-lg border bg-white px-2" required value={draft.time} onChange={e => setDraft(x => ({ ...x, time: e.target.value }))} /></label>
        <TaskColor text={text} value={draft.color} onChange={color => setDraft(x => ({ ...x, color }))} />
        <button className="min-h-[44px] rounded-lg bg-[#0b4767] px-3 text-sm font-bold text-white">{text('حفظ المهمة', 'Save task')}</button>
      </form>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {sorted.length ? <div className="mt-2 overflow-x-auto"><table className="w-full table-fixed text-start text-sm"><thead className="bg-slate-50 text-xs text-slate-700"><tr><th className="w-[41%] px-1 py-2 text-start">{text('المهمة', 'Task')}</th><th className="w-[32%] px-1 py-2 text-start">{text('الموعد', 'When')}</th><th className="px-1 py-2 text-start">{text('الحالة', 'Status')}</th></tr></thead><tbody>{sorted.map(task => { const isDue = !task.done && taskDate(task).getTime() <= now; const color = taskColor(task.color); return <tr key={task.id} data-home-task-row data-task-state={task.done ? 'done' : isDue ? 'due' : 'upcoming'} className={'border-t ' + (!color && isDue ? 'bg-amber-50 text-amber-950' : '')} style={color ? { backgroundColor: color[3] } : undefined}><td className="break-words px-1 py-2 font-bold" style={color ? { boxShadow: `inset ${en ? '3px' : '-3px'} 0 ${color[4]}` } : undefined}>{task.title}<span data-task-class-label className="block text-xs font-normal text-slate-500">{task.classId && task.className ? task.className : text('كل الصفوف', 'All classes')}</span><TaskColor text={text} value={task.color} title={task.title} onChange={color => save(tasks.map(x => x.id === task.id ? { ...x, color } : x))} /></td><td className="px-1 py-2 text-xs"><span>{weekday.format(taskDate(task))}</span><bdi dir="ltr" className="block">{task.date}</bdi><bdi dir="ltr" className="block">{task.time}</bdi></td><td className="px-1 py-2 text-xs">{task.done ? text('مكتملة', 'Done') : <><strong className={isDue ? 'inline-block rounded bg-amber-100 px-1 text-amber-950' : ''}>{isDue ? text('مستحقة الآن', 'Due now') : text('قادمة', 'Upcoming')}</strong><button type="button" data-task-complete className="mt-1 block rounded-md border bg-white px-2 py-1.5" onClick={() => complete(task.id)}>{text('منجز', 'Complete')}</button></>}</td></tr> })}</tbody></table></div> : <p className="mt-2 text-sm text-slate-600">{text('لا توجد مهام مجدولة.', 'No scheduled tasks.')}</p>}
      <p className="mt-2 text-[11px] text-slate-600">{text('الحفظ في هذا المتصفح. التنبيه أثناء تشغيل التطبيق.', 'Saved in this browser. Alerts while the app is running.')}</p>
    </>}
  </section>
}
