import { useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { update, remove, insert, upsertBy, findBy } from '../lib/store'
import { applyIndicator, setAttendance, setTaskStatus } from '../lib/actions'
import { classIndex, level, fmt, fmtDate, fmtDateTime, todayISO, resizeImage, fileToDataURL, byName, TASK_STATUSES, STATUS, ATTENDANCE, NOTE_KINDS } from '../lib/utils'
import { Drawer, Avatar, Btn, inputCls, Progress, Segmented, Card } from '../components/ui'
import CameraModal from '../components/CameraModal'
import { ContactButtons, WaPdfButton } from './ContactsView'
import { infoOf } from '../lib/contacts'

export default function StudentDrawer({ studentId, onClose, onNavigate, data, classrooms }) {
  const s = studentId ? data.sc_students.get(studentId) : null
  // prev/next across the student's classmates, so an open report can flip to the next student directly
  const nav = useMemo(() => {
    if (!s) return { prev: null, next: null, pos: 0, total: 0 }
    const mates = [...data.sc_students.values()].filter((x) => x.classroom_id === s.classroom_id).sort(byName)
    const i = mates.findIndex((x) => x.id === s.id)
    return { prev: mates[i - 1] || null, next: mates[i + 1] || null, pos: i + 1, total: mates.length }
  }, [s, data.sc_students])
  return (
    <Drawer open={!!s} onClose={onClose} title="ملف الطالب">
      {s && onNavigate && (
        <div className="flex items-center gap-2 px-4 py-2 bg-white border-b border-slate-200 sticky top-0 z-10">
          <Btn size="sm" disabled={!nav.prev} onClick={() => onNavigate(nav.prev.id)} title={nav.prev?.full_name}>← السابق</Btn>
          <span className="text-xs text-slate-400 whitespace-nowrap">{nav.pos}/{nav.total}</span>
          <Btn size="sm" disabled={!nav.next} onClick={() => onNavigate(nav.next.id)} title={nav.next?.full_name}>التالي →</Btn>
          <Btn size="sm" variant="ghost" className="ms-auto" onClick={onClose}>✕ إغلاق</Btn>
        </div>
      )}
      {s && <Profile key={s.id} s={s} data={data} classrooms={classrooms} onClose={onClose} />}
    </Drawer>
  )
}

function Profile({ s, data, classrooms, onClose }) {
  const [tab, setTab] = useState('overview')
  const [cam, setCam] = useState(false)
  const cls = data.sc_classrooms.get(s.classroom_id)
  const idx = useMemo(() => classIndex(data, s.classroom_id), [data, s.classroom_id])
  const stat = idx.stats.get(s.id) || {}
  const lv = level(stat.pct)
  const indicators = useMemo(() => [...data.sc_indicators.values()].sort((a, b) => a.sort - b.sort), [data.sc_indicators])
  const ind = s.indicator_id ? data.sc_indicators.get(s.indicator_id) : null
  const rank = useMemo(() => {
    const list = idx.students.map((x) => idx.stats.get(x.id)?.pct).filter((p) => p != null).sort((a, b) => b - a)
    return stat.pct == null ? null : list.indexOf(stat.pct) + 1
  }, [idx, stat.pct])

  const setPhoto = async (file) => { if (file) update('sc_students', s.id, { photo: await resizeImage(await fileToDataURL(file)) }) }
  const rowLabel = cls?.row_labels?.[s.seat_row] || (s.seat_row != null ? `الصف ${s.seat_row + 1}` : 'بدون مقعد')

  return (
    <div>
      <div className="bg-white px-5 pt-5 pb-3 border-b border-slate-200">
        <div className="flex gap-4 items-start">
          <div className="relative group">
            <Avatar student={s} size={84} className="ring-4" />
            <div className="flex gap-1 mt-2 justify-center">
              <label className="text-xs bg-slate-100 hover:bg-slate-200 rounded px-1.5 py-0.5 cursor-pointer" title="رفع صورة">📁<input type="file" accept="image/*" className="hidden" onChange={(e) => setPhoto(e.target.files[0])} /></label>
              <button className="text-xs bg-slate-100 hover:bg-slate-200 rounded px-1.5 py-0.5" onClick={() => setCam(true)} title="الكاميرا">📷</button>
              {s.photo && <button className="text-xs bg-slate-100 hover:bg-slate-200 rounded px-1.5 py-0.5" onClick={() => update('sc_students', s.id, { photo: null })} title="حذف الصورة">✕</button>}
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <input className="text-xl font-bold text-slate-800 w-full bg-transparent focus:bg-slate-50 rounded px-1 -mx-1" defaultValue={s.full_name} key={'n' + s.full_name}
              onBlur={(e) => e.target.value.trim() && e.target.value !== s.full_name && update('sc_students', s.id, { full_name: e.target.value.trim() })} />
            <button onClick={() => update('sc_students', s.id, { info: { ...(s.info || {}), vip: !s.info?.vip } })} className={'mt-1 px-3 py-1 rounded-full text-sm font-bold border-2 ' + (s.info?.vip ? 'bg-amber-300 border-amber-500 text-amber-950' : 'border-slate-200 text-slate-500')}>{s.info?.vip ? '⭐ VIP (اضغط للإلغاء)' : '☆ تحديد كـ VIP'}</button>
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <span>المعرّف:</span>
              <input className="bg-transparent focus:bg-slate-50 rounded px-1 w-28" defaultValue={s.student_code || ''} key={'c' + s.student_code} placeholder="—"
                onBlur={(e) => e.target.value !== (s.student_code || '') && update('sc_students', s.id, { student_code: e.target.value.trim() || null })} />
            </div>
            <div className="text-xs text-slate-500 mt-1">🏫 {cls?.name} · {rowLabel}{s.seat_col != null && s.seat_row != null ? ` · المقعد ${s.seat_col + 1}` : ''}</div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: lv.color + '18', color: lv.color }}>{lv.label} {stat.pct != null && `· ${fmt(stat.pct)}%`}</span>
              {rank && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">الترتيب {rank} من {idx.students.length}</span>}
              {ind && <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: ind.color + '18', color: ind.color }}>{ind.emoji} {ind.name}</span>}
            </div>
          </div>
        </div>
        <div className="flex gap-1 mt-3 overflow-x-auto scroll-thin pb-1">
          {indicators.map((i) => (
            <button key={i.id} onClick={() => applyIndicator([s.id], i)} title={i.name}
              className={`text-lg w-9 h-9 shrink-0 rounded-full border-2 transition ${s.indicator_id === i.id ? 'scale-110' : 'border-transparent hover:bg-slate-100'}`} style={s.indicator_id === i.id ? { borderColor: i.color, background: i.color + '18' } : {}}>{i.emoji}</button>
          ))}
          <button onClick={() => applyIndicator([s.id], null)} title="الحالة الافتراضية" className="text-xs px-2 shrink-0 rounded-full text-slate-500 hover:bg-slate-100">إعادة</button>
        </div>
        <div className="mt-3 overflow-x-auto scroll-thin">
          <Segmented value={tab} onChange={setTab} options={[
            { value: 'overview', label: 'نظرة عامة' }, { value: 'grades', label: 'الدرجات' }, { value: 'tasks', label: 'المهام' },
            { value: 'notes', label: 'الملاحظات' }, { value: 'attendance', label: 'الحضور' }, { value: 'history', label: 'السجل' }, { value: 'settings', label: 'إدارة' }]} />
        </div>
      </div>
      <div className="p-4 space-y-3">
        {tab === 'overview' && <div><WaPdfButton s={s} data={data} idx={idx} /></div>}
        {tab === 'overview' && <Overview s={s} idx={idx} stat={stat} data={data} />}
        {tab === 'grades' && <Grades s={s} idx={idx} stat={stat} />}
        {tab === 'tasks' && <Tasks s={s} idx={idx} />}
        {tab === 'notes' && <Notes s={s} idx={idx} />}
        {tab === 'attendance' && <Attendance s={s} data={data} />}
        {tab === 'history' && <History s={s} data={data} />}
        {tab === 'settings' && <Manage s={s} idx={idx} classrooms={classrooms} onClose={onClose} />}
      </div>
      <CameraModal open={cam} onClose={() => setCam(false)} onCapture={(p) => update('sc_students', s.id, { photo: p })} />
    </div>
  )
}

function Overview({ s, idx, stat, data }) {
  const att = [...data.sc_attendance.values()].filter((a) => a.student_id === s.id)
  const present = att.filter((a) => a.status === 'present' || a.status === 'late').length
  const chart = perfSeries(s, idx)
  const notes = (idx.notesByStudent.get(s.id) || []).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4)
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Mini label="المعدل العام" value={stat.pct == null ? '—' : fmt(stat.pct) + '%'} color={level(stat.pct).color} />
        <Mini label="إنجاز المهام" value={stat.tasksTotal ? `${stat.tasksDone}/${stat.tasksTotal}` : '—'} color="#348780" bar={stat.taskPct} />
        <Mini label="المشاركات" value={stat.participation} color="#2563eb" />
        <Mini label="الحضور" value={att.length ? `${present}/${att.length}` : '—'} color="#16a34a" />
      </div>
      <Card title="تطور الأداء">
        {chart.length > 1 ? (
          <div className="h-44" dir="ltr">
            <ResponsiveContainer><LineChart data={chart}><CartesianGrid stroke="#f1f5f9" /><XAxis dataKey="name" tick={{ fontSize: 10 }} reversed /><YAxis domain={[0, 100]} tick={{ fontSize: 10 }} orientation="right" width={30} /><Tooltip formatter={(v) => fmt(v) + '%'} /><Line dataKey="pct" stroke="#348780" strokeWidth={2.5} dot={{ r: 3 }} name="النسبة" /><Line dataKey="cumulative" stroke="#94a3b8" strokeDasharray="4 3" dot={false} name="التراكمي" /></LineChart></ResponsiveContainer>
          </div>
        ) : <div className="text-sm text-slate-400">ستظهر الرسوم بعد إدخال درجتين على الأقل.</div>}
      </Card>
      <Card title="أحدث الملاحظات">
        {notes.length ? notes.map((n) => <NoteRow key={n.id} n={n} />) : <div className="text-sm text-slate-400">لا توجد ملاحظات.</div>}
      </Card>
    </>
  )
}

export function perfSeries(s, idx) {
  const g = idx.grades.get(s.id)
  if (!g) return []
  let sum = 0, max = 0
  return [...idx.columns].sort((a, b) => (a.taken_on || '').localeCompare(b.taken_on || '') || a.sort - b.sort)
    .filter((c) => g.get(c.id)?.score != null)
    .map((c) => { const v = Number(g.get(c.id).score); sum += v; max += Number(c.max_score); return { name: c.name, pct: (v / c.max_score) * 100, cumulative: (sum / max) * 100 } })
}

function Mini({ label, value, color, bar }) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-3 shadow-card">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-xl font-bold" style={{ color }}>{value}</div>
      {bar != null && <Progress value={bar} h={5} />}
    </div>
  )
}

function Grades({ s, idx, stat }) {
  const g = idx.grades.get(s.id)
  if (!idx.columns.length) return <div className="text-sm text-slate-400 text-center py-6">لا توجد أعمدة تقييم بعد. أضفها من صفحة الدرجات.</div>
  return (
    <Card title={`الدرجات — المجموع ${fmt(stat.sum)} من ${fmt(stat.max)}`}>
      <div className="divide-y divide-slate-100">
        {idx.columns.map((c) => {
          const v = g?.get(c.id)?.score
          return (
            <div key={c.id} className="flex items-center gap-2 py-2">
              <div className="flex-1 text-sm">{c.name}<div className="text-xs text-slate-400">{fmtDate(c.taken_on)}</div></div>
              <input type="number" min="0" max={c.max_score} step="0.5" className={inputCls + ' !w-20 text-center'} defaultValue={v ?? ''} key={c.id + String(v)}
                onBlur={(e) => saveGrade(c, s.id, e.target.value, v)} />
              <span className="text-xs text-slate-400 w-10">/ {fmt(c.max_score)}</span>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
export function saveGrade(col, studentId, raw, prev) {
  const v = raw === '' ? null : Math.max(0, Math.min(Number(col.max_score), Number(raw)))
  if (v === (prev ?? null) || (raw !== '' && isNaN(v))) return
  upsertBy('sc_grades', { column_id: col.id, student_id: studentId }, { score: v })
}

function Tasks({ s, idx }) {
  const as = idx.assignmentsByStudent.get(s.id) || []
  const tasks = new Map(idx.tasks.map((t) => [t.id, t]))
  if (!as.length) return <div className="text-sm text-slate-400 text-center py-6">لم تُسند للطالب مهام بعد.</div>
  return (
    <div className="space-y-2">
      {as.map((a) => tasks.get(a.task_id) && { a, t: tasks.get(a.task_id) }).filter(Boolean).sort((x, y) => y.t.created_at.localeCompare(x.t.created_at)).map(({ a, t }) => (
        <div key={a.id} className="bg-white rounded-xl border border-slate-100 shadow-card p-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 font-semibold text-sm">{t.title}</div>
            <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ background: STATUS[a.status].color }}>{STATUS[a.status].label}</span>
          </div>
          <div className="text-xs text-slate-400 mt-0.5">التسليم: {fmtDateTime(t.due_at)}</div>
          <div className="flex items-center gap-2 mt-2">
            <select className={inputCls + ' !py-1 text-xs'} value={a.status} onChange={(e) => setTaskStatus(t.id, s.id, e.target.value)}>
              {TASK_STATUSES.map((x) => <option key={x.key} value={x.key}>{x.icon} {x.label}</option>)}
            </select>
            <input type="number" placeholder="الدرجة" className={inputCls + ' !w-20 !py-1 text-xs text-center'} defaultValue={a.score ?? ''} key={a.id + String(a.score)}
              onBlur={(e) => { const v = e.target.value === '' ? null : Math.min(Number(t.max_score), Number(e.target.value)); if (v !== a.score) setTaskStatus(t.id, s.id, v != null ? 'graded' : a.status, { score: v }) }} />
            <span className="text-xs text-slate-400">/ {fmt(t.max_score)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function NoteRow({ n, onDelete }) {
  const k = NOTE_KINDS[n.kind]
  return (
    <div className="flex gap-2 py-2 border-b border-slate-50 last:border-0 text-sm">
      <span>{k.icon}</span>
      <div className="flex-1"><div style={{ color: k.color }} className="text-xs font-semibold">{k.label}</div>{n.body}<div className="text-[11px] text-slate-400">{fmtDateTime(n.created_at)}</div></div>
      {onDelete && <button onClick={onDelete} className="text-slate-300 hover:text-red-500 text-xs">🗑</button>}
    </div>
  )
}

function Notes({ s, idx }) {
  const [kind, setKind] = useState('positive')
  const [body, setBody] = useState('')
  const notes = (idx.notesByStudent.get(s.id) || []).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const add = (k = kind, b = body) => { if (!b.trim() && k !== 'participation') return; insert('sc_notes', { student_id: s.id, kind: k, body: b.trim() || 'مشاركة صفية', points: k === 'participation' ? 1 : 0 }); setBody('') }
  return (
    <>
      <Card>
        <div className="flex gap-2 mb-2">
          <Btn size="sm" variant="primary" onClick={() => add('participation', '')}>✋ +1 مشاركة</Btn>
          <Btn size="sm" onClick={() => add('positive', 'أحسنت! عمل رائع')}>👏 ثناء سريع</Btn>
        </div>
        <select className={inputCls + ' mb-2'} value={kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(NOTE_KINDS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
        </select>
        <textarea rows={2} className={inputCls} placeholder="اكتب الملاحظة..." value={body} onChange={(e) => setBody(e.target.value)} />
        <Btn variant="primary" size="sm" className="mt-2" onClick={() => add()}>إضافة الملاحظة</Btn>
      </Card>
      {['positive', 'improve', 'participation', 'general'].map((k) => {
        const list = notes.filter((n) => n.kind === k)
        if (!list.length) return null
        return <Card key={k} title={`${NOTE_KINDS[k].icon} ${NOTE_KINDS[k].label} (${list.length})`}>{list.map((n) => <NoteRow key={n.id} n={n} onDelete={() => remove('sc_notes', n.id)} />)}</Card>
      })}
    </>
  )
}

function Attendance({ s, data }) {
  const [day, setDay] = useState(todayISO())
  const list = [...data.sc_attendance.values()].filter((a) => a.student_id === s.id).sort((a, b) => b.day.localeCompare(a.day))
  const cur = findBy('sc_attendance', { student_id: s.id, day })
  const counts = Object.fromEntries(Object.keys(ATTENDANCE).map((k) => [k, list.filter((a) => a.status === k).length]))
  return (
    <>
      <Card title="تسجيل الحضور">
        <input type="date" className={inputCls + ' mb-2'} value={day} onChange={(e) => setDay(e.target.value)} />
        <div className="grid grid-cols-4 gap-1.5">
          {Object.entries(ATTENDANCE).map(([k, v]) => (
            <button key={k} onClick={() => setAttendance([s.id], k, day)} className="rounded-lg py-2 text-sm border-2 transition"
              style={cur?.status === k ? { background: v.color, color: '#fff', borderColor: v.color } : { borderColor: v.color + '55', color: v.color }}>{v.label}</button>
          ))}
        </div>
        {cur && <button className="text-xs text-slate-400 mt-2" onClick={() => remove('sc_attendance', cur.id)}>مسح تسجيل هذا اليوم</button>}
      </Card>
      <div className="grid grid-cols-4 gap-2">{Object.entries(ATTENDANCE).map(([k, v]) => <Mini key={k} label={v.label} value={counts[k]} color={v.color} />)}</div>
      <Card title="السجل">
        {list.length ? list.map((a) => (
          <div key={a.id} className="flex justify-between text-sm py-1.5 border-b border-slate-50"><span>{fmtDate(a.day)}</span><span style={{ color: ATTENDANCE[a.status].color }}>{ATTENDANCE[a.status].label}</span></div>
        )) : <div className="text-sm text-slate-400">لا يوجد سجل.</div>}
      </Card>
    </>
  )
}

function History({ s, data }) {
  const hist = [...data.sc_indicator_history.values()].filter((h) => h.student_id === s.id).sort((a, b) => b.created_at.localeCompare(a.created_at))
  return (
    <Card title="تاريخ تغيّر المؤشرات">
      {hist.length ? (
        <ol className="relative border-r-2 border-slate-100 pr-4 space-y-3">
          {hist.map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -right-[25px] top-0.5 w-4 h-4 rounded-full border-2 border-white" style={{ background: h.indicator_color }} />
              <div className="text-sm"><span className="ml-1">{h.indicator_emoji}</span><b style={{ color: h.indicator_color }}>{h.indicator_name}</b></div>
              <div className="text-xs text-slate-400">{fmtDateTime(h.created_at)}</div>
            </li>
          ))}
        </ol>
      ) : <div className="text-sm text-slate-400">لم تتغير مؤشرات الطالب بعد.</div>}
    </Card>
  )
}

function Manage({ s, idx, classrooms, onClose }) {
  const [target, setTarget] = useState('')
  const move = () => {
    if (!target) return
    update('sc_students', s.id, { classroom_id: target, seat_row: null, seat_col: null, group_id: null })
    onClose()
  }
  const del = () => { if (confirm(`حذف الطالب «${s.full_name}» وكل درجاته وسجلاته نهائيًا؟`)) { remove('sc_students', s.id); onClose() } }
  return (
    <>
      <Card title="المجموعة">
        <select className={inputCls} value={s.group_id || ''} onChange={(e) => update('sc_students', s.id, { group_id: e.target.value || null })}>
          <option value="">بدون مجموعة</option>
          {idx.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </Card>
      <Card title="نقل إلى فصل آخر">
        <div className="flex gap-2">
          <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">اختر الفصل…</option>
            {classrooms.filter((c) => c.id !== s.classroom_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Btn variant="primary" onClick={move} disabled={!target}>نقل</Btn>
        </div>
        <p className="text-xs text-slate-400 mt-2">يظهر الطالب في منطقة الانتظار بالفصل الجديد. الدرجات المرتبطة بأعمدة الفصل القديم لن تظهر هناك.</p>
      </Card>
      <Card title="📞 التواصل (واتساب)">
        <ContactButtons s={s} />
        {infoOf(s)?.nameEn && <p className="text-xs text-slate-400 mt-2" dir="ltr">{infoOf(s).nameEn}{infoOf(s).bdate ? ` · ${infoOf(s).bdate}` : ''}{infoOf(s).email ? ` · ${infoOf(s).email}` : ''}</p>}
      </Card>
      <Card title="ملاحظات إدارية">
        <textarea rows={3} className={inputCls} defaultValue={s.info?.notes || ''} placeholder="ولي الأمر، رقم التواصل، ملاحظات صحية..." onBlur={(e) => e.target.value !== (s.info?.notes || '') && update('sc_students', s.id, { info: { ...(s.info || {}), notes: e.target.value } })} />
      </Card>
      <Btn variant="danger" className="w-full" onClick={del}>🗑 حذف الطالب</Btn>
    </>
  )
}
