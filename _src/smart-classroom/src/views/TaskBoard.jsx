import { useMemo, useState } from 'react'
import { insert, remove, update, toast } from '../lib/store'
import { todayISO, classIndex } from '../lib/utils'
import { boardMeta, columnProgress, dueAt, encodeBoardMeta, TASK_TYPES, taskLane } from '../lib/taskBoard'
import { Btn, inputCls } from '../components/ui'
import { Ico } from '../components/Icon'
const LANES = [['today', 'اليوم'], ['week', 'هذا الأسبوع'], ['done', 'تم']]
export default function TaskBoard({ classrooms, data, cls, openColumn, startColumn, taskSeed }) {
  const [title, setTitle] = useState(taskSeed?.title || '')
  const [cid, setCid] = useState(taskSeed?.classId || cls?.id || '')
  const [date, setDate] = useState(todayISO())
  const [type, setType] = useState(taskSeed?.type || 'homework')
  const [linked, setLinked] = useState(taskSeed?.columnId || '')
  const byClass = useMemo(() => new Map(classrooms.map(c => [c.id, classIndex(data, c.id)])), [classrooms, data])
  const current = byClass.get(cid)
  const tasks = [...data.sc_tasks.values()].filter(t => byClass.has(t.classroom_id) && boardMeta(t)).sort((a,b) => (a.due_at || '9999').localeCompare(b.due_at || '9999') || (a.created_at || '').localeCompare(b.created_at || ''))
  const add = (e) => {
    e.preventDefault(); if (!title.trim() || !current) return
    const columnId = current.columns.some(x=>x.id===linked) ? linked : null
    insert('sc_tasks', { classroom_id: cid, title: title.trim(), due_at: dueAt(date), starts_at: new Date().toISOString(), max_score: 10, difficulty: 'easy', description: encodeBoardMeta({type, columnId, lane: date && date <= todayISO() ? 'today' : 'week', done: false}) })
    setTitle(''); setLinked(''); toast('أُضيفت المهمة', 'success')
  }
  const move = (task, lane) => {
    const meta = boardMeta(task); if (!meta) return
    if (lane === 'week' && task.due_at?.slice(0,10) <= todayISO()) { toast('المهمة المستحقة أو المتأخرة تبقى في اليوم.', 'error'); return }
    update('sc_tasks', task.id, { description: encodeBoardMeta({...meta, done: lane === 'done', completedAt: lane === 'done' ? new Date().toISOString() : null, lane: lane === 'done' ? meta.lane : lane}) })
  }
  return <section className="max-w-6xl mx-auto p-4 sm:p-6 pb-24" dir="rtl" aria-label="لوحة المهام">
    <h1 className="text-2xl sm:text-3xl font-extrabold mb-3 text-[#0b4767]">لوحة المهام</h1>
    <form onSubmit={add} className="bg-white border rounded-2xl shadow-sm p-3 mb-5 grid sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2 items-end" aria-label="إضافة مهمة">
      <label className="text-sm font-bold">عنوان المهمة<input className={inputCls} value={title} onChange={e=>setTitle(e.target.value)} required maxLength={120}/></label>
      <label className="text-sm font-bold">الصف<select className={inputCls} value={cid} onChange={e=>{setCid(e.target.value);setLinked('')}} required>{!current && <option value="">اختر الصف</option>}{classrooms.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="text-sm font-bold">الاستحقاق<input type="date" className={inputCls} value={date} onChange={e=>setDate(e.target.value)}/></label>
      <label className="text-sm font-bold">النوع<select className={inputCls} value={type} onChange={e=>setType(e.target.value)}>{Object.entries(TASK_TYPES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <Btn type="submit" variant="primary" disabled={!current}>إضافة</Btn>
      {current?.columns?.length>0 && <label className="text-sm sm:col-span-3 text-slate-700">ربط بعمود درجات (اختياري)<select className={inputCls} value={linked} onChange={e=>setLinked(e.target.value)}><option value="">بلا ربط</option>{current.columns.map(c=><option value={c.id} key={c.id}>{c.name.replace('‖',' · ')}</option>)}</select></label>}
    </form>
    <div className="grid gap-3 md:grid-cols-3">{LANES.map(([lane,label])=><section key={lane} className="rounded-2xl bg-slate-100 p-3 min-h-32" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const t=tasks.find(x=>x.id===e.dataTransfer.getData('text/plain'));if(t)move(t,lane)}} aria-label={label}>
      <h2 className="font-extrabold text-lg text-[#0b4767] mb-2">{label}</h2>{!tasks.some(t=>taskLane(t)===lane)&&<p className="text-sm text-slate-600">لا مهام في هذه القائمة.</p>}
      {tasks.filter(t=>taskLane(t)===lane).map(t=>{const m=boardMeta(t), progress=columnProgress(byClass.get(t.classroom_id),m.columnId), date=t.due_at?.slice(0,10);return <article draggable={window.matchMedia('(pointer:fine)').matches} onDragStart={e=>e.dataTransfer.setData('text/plain',t.id)} key={t.id} className="bg-white rounded-xl border shadow-sm p-3 mb-2 space-y-2">
        <div className="flex justify-between items-start gap-2"><h3 className="font-bold break-words">{t.title}</h3>{date && date<todayISO() && lane!=='done'&&<span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full shrink-0">متأخرة</span>}</div>
        <p className="text-sm text-slate-700">{classrooms.find(c=>c.id===t.classroom_id)?.name} · {TASK_TYPES[m.type] || TASK_TYPES.teacher}{date&&` · ${date}`}</p>
        {progress?.percent!=null&&<p className="text-sm text-brand-800">الرصد: {progress.marked}/{progress.total} ({progress.percent}٪)</p>}
        <div className="flex flex-wrap gap-2"><Btn onClick={()=>move(t,lane==='done'?'today':'done')}>{lane==='done'?'إعادة فتح':'إنجاز'}</Btn>{progress&&<Btn onClick={()=>openColumn(t.classroom_id,m.columnId)}>افتح الرصد</Btn>}{!progress&&m.type!=='teacher'&&<Btn onClick={()=>startColumn(t)}>إنشاء عمود درجات</Btn>}
        <Btn variant="danger" aria-label={'حذف مهمة '+t.title} onClick={()=>{if(confirm(`حذف مهمة «${t.title}»؟ لن تُحذف درجات الطلاب أو العمود المرتبط.`))remove('sc_tasks',t.id)}}><Ico n="trash" /></Btn></div>
      </article>})}</section>)}</div>
  </section>
}
