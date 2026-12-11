import { Ico } from '../components/Icon'
import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts'
import { classIndex, level, fmt, fmtDate, todayISO, DONE, STATUS, ATTENDANCE, NOTE_KINDS, esc, printHTML, byName } from '../lib/utils'
import { avgPct } from '../lib/exporters'
import { toast } from '../lib/store'
import { Stat, Card, Avatar, Btn, inputCls, Progress } from '../components/ui'

const LEVELS = [['ممتاز', '#16a34a'], ['جيد جدًا', '#2563eb'], ['جيد', '#0891b2'], ['مقبول', '#ca8a04'], ['يحتاج دعمًا', '#dc2626']]

export default function ReportsView({ cls, idx, data, openStudent, classrooms }) {
  const [studentId, setStudentId] = useState('')
  const pcts = idx.students.map((s) => idx.stats.get(s.id)?.pct).filter((v) => v != null)
  const classAvg = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null
  const allAs = [...idx.assignmentsByTask.values()].flat()
  const taskRate = allAs.length ? (allAs.filter((a) => DONE.has(a.status)).length / allAs.length) * 100 : null
  const participation = idx.students.reduce((a, s) => a + (idx.stats.get(s.id)?.participation || 0), 0)
  const today = todayISO()
  const studentSet = new Set(idx.students.map((s) => s.id))
  const attAll = [...data.sc_attendance.values()].filter((a) => studentSet.has(a.student_id))
  const attRate = attAll.length ? (attAll.filter((a) => a.status === 'present' || a.status === 'late').length / attAll.length) * 100 : null
  const todayAbsent = attAll.filter((a) => a.day === today && a.status === 'absent').length

  const ranked = useMemo(() => idx.students.filter((s) => idx.stats.get(s.id)?.pct != null).sort((a, b) => idx.stats.get(b.id).pct - idx.stats.get(a.id).pct), [idx])
  const rankedAll = useMemo(() => [...idx.students].sort((a, b) => (idx.stats.get(b.id)?.pct ?? -1) - (idx.stats.get(a.id)?.pct ?? -1) || byName(a, b)), [idx])
  const attention = useMemo(() => idx.students.map((s) => {
    const st = idx.stats.get(s.id)
    const ind = data.sc_indicators.get(s.indicator_id)
    const reasons = []
    if (st.pct != null && st.pct < 60) reasons.push(`درجات ${fmt(st.pct, 0)}%`)
    if (st.help) reasons.push('طلب مساعدة')
    if (st.taskPct != null && st.taskPct < 50 && st.tasksTotal >= 2) reasons.push(`أنجز ${st.tasksDone}/${st.tasksTotal} مهام`)
    if (ind && /يحتاج|لم ينجز|تدخل/.test(ind.name)) reasons.push(`${ind.emoji} ${ind.name}`)
    if (st.improve > st.positive && st.improve > 0) reasons.push('ملاحظات تحتاج تحسين')
    return { s, reasons }
  }).filter((x) => x.reasons.length).sort((a, b) => b.reasons.length - a.reasons.length), [idx, data.sc_indicators])

  const levels = LEVELS.map(([name, color]) => ({ name, color, value: pcts.filter((p) => level(p).label === name).length })).filter((x) => x.value)
  const timeline = useMemo(() => [...idx.columns].sort((a, b) => (a.taken_on || '').localeCompare(b.taken_on || '') || a.sort - b.sort).map((c) => {
    const vals = idx.students.map((s) => idx.grades.get(s.id)?.get(c.id)?.score).filter((v) => v != null)
    return { name: c.name, date: fmtDate(c.taken_on), 'متوسط الفصل %': vals.length ? +((vals.reduce((a, b) => a + Number(b), 0) / vals.length / c.max_score) * 100).toFixed(1) : null }
  }).filter((x) => x['متوسط الفصل %'] != null), [idx])
  const taskChart = idx.tasks.slice(0, 12).reverse().map((t) => {
    const as = idx.assignmentsByTask.get(t.id) || []
    return { name: t.title.slice(0, 18), 'الإنجاز %': as.length ? +((as.filter((a) => DONE.has(a.status)).length / as.length) * 100).toFixed(0) : 0 }
  })
  const compare = useMemo(() => classrooms.map((c) => {
    const ci = c.id === cls.id ? idx : classIndex(data, c.id)
    const p = ci.students.map((s) => ci.stats.get(s.id)?.pct).filter((v) => v != null)
    const as = [...ci.assignmentsByTask.values()].flat()
    return { name: c.name, 'متوسط الدرجات %': p.length ? +(p.reduce((a, b) => a + b, 0) / p.length).toFixed(1) : 0, 'إنجاز المهام %': as.length ? +((as.filter((a) => DONE.has(a.status)).length / as.length) * 100).toFixed(1) : 0, 'عدد الطلاب': ci.students.length }
  }), [classrooms, data, idx, cls.id])
  const topPart = [...idx.students].sort((a, b) => (idx.stats.get(b.id)?.participation || 0) - (idx.stats.get(a.id)?.participation || 0)).slice(0, 5).filter((s) => idx.stats.get(s.id)?.participation)

  const classHTML = () => {
    const html = `<h1>تقرير الفصل: ${esc(cls.name)}</h1><div class="muted">${new Date().toLocaleDateString('ar')}</div>
    <div class="kpis"><div class="kpi">عدد الطلاب<b>${idx.students.length}</b></div><div class="kpi">متوسط الفصل<b>${classAvg == null ? '—' : fmt(classAvg) + '%'}</b></div><div class="kpi">إنجاز المهام<b>${taskRate == null ? '—' : fmt(taskRate) + '%'}</b></div><div class="kpi">المشاركات<b>${participation}</b></div><div class="kpi">نسبة الحضور<b>${attRate == null ? '—' : fmt(attRate) + '%'}</b></div></div>
    <h2>ترتيب الطلاب</h2><table><tr><th>#</th><th>الطالب</th><th>النسبة</th><th>المستوى</th><th>المهام</th><th>المشاركات</th></tr>${rankedAll.map((s, i) => { const st = idx.stats.get(s.id); return `<tr><td>${i + 1}</td><td class="name">${esc(s.full_name)}</td><td>${st.pct == null ? '—' : fmt(st.pct) + '%'}</td><td>${level(st.pct).label}</td><td>${st.tasksDone}/${st.tasksTotal}</td><td>${st.participation}</td></tr>` }).join('')}</table>
    <h2>طلاب يحتاجون إلى متابعة</h2><table><tr><th>الطالب</th><th>الأسباب</th></tr>${attention.map((x) => `<tr><td class="name">${esc(x.s.full_name)}</td><td>${esc(x.reasons.join('، '))}</td></tr>`).join('') || '<tr><td colspan=2>لا يوجد</td></tr>'}</table>`
    return html
  }
  const printClass = () => printHTML('تقرير الفصل', classHTML())

  const printWeekly = () => {
    const since = Date.now() - 7 * 864e5
    const weekISO = new Date(since).toISOString().slice(0, 10)
    const att = [...data.sc_attendance.values()].filter((a) => studentSet.has(a.student_id) && a.day >= weekISO)
    const attOf = (sid) => { const r = att.filter((a) => a.student_id === sid); return { p: r.filter((a) => a.status === 'present').length, l: r.filter((a) => a.status === 'late').length, a: r.filter((a) => a.status === 'absent').length } }
    const rowsHtml = [...idx.students].sort(byName).map((s, i) => {
      const notes = (idx.notesByStudent.get(s.id) || []).filter((n) => new Date(n.created_at).getTime() >= since)
      const pts = notes.reduce((a, n) => a + (n.points || 0), 0)
      const badges = notes.filter((n) => n.kind === 'positive' && String(n.body || '').startsWith('شارة'))
      const st = idx.stats.get(s.id)
      const at = attOf(s.id)
      const g = idx.groups.find((x) => x.id === s.group_id)
      return `<tr><td>${i + 1}</td><td class="name">${esc(s.full_name)}</td><td>${esc(g?.name || '—')}</td><td>${at.p}</td><td>${at.l}</td><td>${at.a}</td><td>${pts}</td><td>${badges.length ? badges.map((b) => esc(String(b.body).replace('شارة ', ''))).join('، ') : '—'}</td><td>${st.pct == null ? '—' : fmt(st.pct) + '%'}</td><td>${st.taskPct == null ? '—' : fmt(st.taskPct, 0) + '%'}</td></tr>`
    }).join('')
    const gRows = idx.groups.map((g) => {
      const mem = idx.students.filter((s) => s.group_id === g.id)
      const pcts = mem.map((s) => idx.stats.get(s.id)?.pct).filter((v) => v != null)
      return `<tr><td class="name">${esc(g.name)}</td><td>${mem.length}</td><td>${g.points || 0}</td><td>${pcts.length ? fmt(pcts.reduce((a, b) => a + b, 0) / pcts.length) + '%' : '—'}</td></tr>`
    }).join('')
    const from = new Date(since).toLocaleDateString('ar'), to = new Date().toLocaleDateString('ar')
    printHTML('التقرير الأسبوعي', `<h1>التقرير الأسبوعي: ${esc(cls.name)}${cls.subject ? ' – ' + esc(cls.subject) : ''}</h1><div class="muted">الفترة: ${from} – ${to}</div>
    <h2>الطلاب</h2><table><tr><th>#</th><th>الطالب</th><th>المجموعة</th><th>حاضر</th><th>متأخر</th><th>غائب</th><th>نقاط الأسبوع</th><th>الشارات</th><th>الدرجات</th><th>إنجاز المهام</th></tr>${rowsHtml}</table>
    <h2>المجموعات</h2><table><tr><th>المجموعة</th><th>الأعضاء</th><th>نقاط المجموعة</th><th>متوسط الدرجات</th></tr>${gRows}</table>`)
  }

  return (
    <div className="p-3 sm:p-5 space-y-4 max-w-7xl mx-auto">
      <div className="sc-report-actions flex flex-wrap gap-2 items-center">
        <h2 className="font-bold text-slate-700"><Ico n="chart" /> تحليلات {cls.name}</h2>
        <div className="flex-1" />
        <Btn size="sm" onClick={printWeekly}><Ico n="calendar" /> التقرير الأسبوعي</Btn>
        <Btn size="sm" onClick={printClass}><Ico n="file" /> تقرير الفصل PDF</Btn>
        <ImgBtns name={'تقرير-' + cls.name} getHtml={classHTML} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat icon={<Ico n="cap" size="1.25rem" />} label="عدد الطلاب" value={idx.students.length} sub={`${idx.groups.length} مجموعات`} />
        <Stat icon={<Ico n="chart" size="1.25rem" />} label="متوسط درجات الفصل" value={classAvg == null ? '—' : fmt(classAvg) + '%'} sub={level(classAvg).label} color={level(classAvg).color} />
        <Stat icon={<Ico n="hand" size="1.25rem" />} label="مستوى المشاركة" value={participation} sub={idx.students.length ? `${fmt(participation / idx.students.length)} لكل طالب` : ''} color="#0284c7" />
        <Stat icon={<Ico n="calendar" size="1.25rem" />} label="نسبة الحضور" value={attRate == null ? '—' : fmt(attRate, 0) + '%'} sub={todayAbsent ? `غائبون اليوم: ${todayAbsent}` : 'سجل الحضور'} color="#16a34a" />
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        <Card title="تطور أداء الفصل عبر الزمن" className="lg:col-span-2">
          {timeline.length > 1 ? (
            <div className="h-64" dir="ltr"><ResponsiveContainer><LineChart data={timeline}><CartesianGrid stroke="#f1f5f9" /><XAxis dataKey="name" tick={{ fontSize: 11 }} reversed /><YAxis domain={[0, 100]} orientation="right" width={32} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="متوسط الفصل %" stroke="#1f6fc5" strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div>
          ) : <NoData />}
        </Card>
        <Card title="توزيع المستويات">
          {levels.length ? (
            <div className="h-64" dir="ltr"><ResponsiveContainer><PieChart><Pie data={levels} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>{levels.map((l) => <Cell key={l.name} fill={l.color} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer></div>
          ) : <NoData />}
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-3">
        <Card title={<><Ico n="trophy" /> أعلى الطلاب أداءً</>}>
          {ranked.slice(0, 7).map((s, i) => <PersonRow key={s.id} s={s} onOpen={openStudent} badge={i < 3 ? <span className="sc-report-rank" data-rank={i + 1}>{i + 1}</span> : i + 1} right={`${fmt(idx.stats.get(s.id).pct)}%`} color={level(idx.stats.get(s.id).pct).color} />)}
          {!ranked.length && <NoData />}
        </Card>
        <Card title={<><Ico n="alert" /> {`يحتاجون إلى متابعة (${attention.length})`}</>}>
          <div className="max-h-80 overflow-y-auto scroll-thin">
            {attention.map(({ s, reasons }) => (
              <button key={s.id} onClick={() => openStudent(s.id)} className="flex items-start gap-2 w-full text-right py-2 border-b border-slate-50 hover:bg-slate-50 rounded">
                <Avatar student={s} size={30} /><div className="min-w-0"><div className="text-sm font-semibold">{s.full_name}</div><div className="text-xs text-red-600">{reasons.join(' · ')}</div></div>
              </button>
            ))}
            {!attention.length && <div className="text-sm text-emerald-600 py-4 text-center"><Ico n="check" /> لا يوجد طلاب يحتاجون متابعة خاصة</div>}
          </div>
        </Card>
        <Card title="✋ الأكثر مشاركة">
          {topPart.map((s) => <PersonRow key={s.id} s={s} onOpen={openStudent} right={`${idx.stats.get(s.id).participation} مشاركة`} color="#0284c7" />)}
          {!topPart.length && <div className="text-sm text-slate-400">سجّل المشاركات من ملف الطالب (+1 مشاركة).</div>}
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-3">
        <Card title="مقارنة أداء الفصول">
          {compare.length > 0 ? <div className="h-64" dir="ltr"><ResponsiveContainer><BarChart data={compare}><CartesianGrid stroke="#f1f5f9" /><XAxis dataKey="name" tick={{ fontSize: 11 }} reversed /><YAxis orientation="right" width={32} tick={{ fontSize: 11 }} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="متوسط الدرجات %" fill="#1f6fc5" radius={[6, 6, 0, 0]} /><Bar dataKey="إنجاز المهام %" fill="#f59e0b" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div> : <NoData />}
        </Card>
      </div>

      <Card title={<><Ico n="file" /> تقرير تفصيلي لطالب</>}>
        <div className="flex flex-wrap gap-2">
          <select className={inputCls + ' !w-auto flex-1 min-w-[200px]'} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">اختر الطالب…</option>
            {[...idx.students].sort(byName).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
          </select>
          <Btn disabled={!studentId} onClick={() => openStudent(studentId)}><Ico n="eye" /> عرض الملف</Btn>
          <Btn variant="primary" disabled={!studentId} onClick={() => printStudent(data.sc_students.get(studentId), cls, idx, data)}><Ico n="file" /> تقرير PDF</Btn>
          <ImgBtns disabled={!studentId} name={'تقرير-' + (data.sc_students.get(studentId)?.full_name || '').trim().split(/\s+/).slice(0, 3).join('-')} getHtml={() => studentHTML(data.sc_students.get(studentId), cls, idx, data)} />
          <Btn onClick={() => { const list = [...idx.students].sort(byName); if (list.length && confirm(`طباعة تقارير ${list.length} طالب في ملف واحد؟`)) printStudents(list, cls, idx, data) }}><Ico n="book" /> تقارير كل الطلاب</Btn>
        </div>
        {studentId && <StudentSummary s={data.sc_students.get(studentId)} idx={idx} />}
      </Card>
    </div>
  )
}

const NoData = () => <div className="text-sm text-slate-400 py-8 text-center">لا توجد بيانات كافية بعد.</div>

function PersonRow({ s, onOpen, badge, right, color }) {
  return (
    <button onClick={() => onOpen(s.id)} className="flex items-center gap-2 w-full py-1.5 hover:bg-slate-50 rounded text-right">
      {badge != null && <span className="w-6 text-center text-sm">{badge}</span>}
      <Avatar student={s} size={28} /><span className="flex-1 text-sm truncate">{s.full_name}</span><span className="text-sm font-bold" style={{ color }}>{right}</span>
    </button>
  )
}

function StudentSummary({ s, idx }) {
  if (!s) return null
  const st = idx.stats.get(s.id)
  return (
    <div className="grid sm:grid-cols-4 gap-2 mt-3">
      <div className="bg-slate-50 rounded-xl p-3"><div className="text-xs text-slate-500">النسبة</div><div className="text-xl font-bold" style={{ color: level(st.pct).color }}>{st.pct == null ? '—' : fmt(st.pct) + '%'}</div></div>
      <div className="bg-slate-50 rounded-xl p-3"><div className="text-xs text-slate-500">المستوى</div><div className="text-xl font-bold" style={{ color: level(st.pct).color }}>{level(st.pct).label}</div></div>
      <div className="bg-slate-50 rounded-xl p-3"><div className="text-xs text-slate-500">ملاحظات +/−</div><div className="text-xl font-bold"><span className="text-emerald-600">{st.positive}</span> / <span className="text-orange-600">{st.improve}</span></div></div>
    </div>
  )
}

export function studentHTML(s, cls, idx, data) {
  const st = idx.stats.get(s.id)
  const g = idx.grades.get(s.id)
  const as = idx.assignmentsByStudent.get(s.id) || []
  const tasks = new Map(idx.tasks.map((t) => [t.id, t]))
  const notes = (idx.notesByStudent.get(s.id) || []).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const att = [...data.sc_attendance.values()].filter((a) => a.student_id === s.id)
  const ind = data.sc_indicators.get(s.indicator_id)
  const avg = avgPct(idx, s.id)
  return `<div style="page-break-after:always">
  <div style="display:flex;gap:14px;align-items:center">${s.photo ? `<img src="${s.photo}" style="width:70px;height:70px;border-radius:50%;object-fit:cover">` : ''}<div><h1>${esc(s.full_name)}</h1><div class="muted">${esc(cls.name)} · المعرّف: ${esc(s.student_code || '—')} · ${new Date().toLocaleDateString('ar')}</div></div></div>
  <div class="kpis"><div class="kpi">النسبة العامة<b>${st.pct == null ? '—' : fmt(st.pct) + '%'}</b></div><div class="kpi">المتوسط<b>${avg == null ? '—' : fmt(avg) + '%'}</b></div><div class="kpi">المستوى<b>${level(st.pct).label}</b></div><div class="kpi">المهام المنجزة<b>${st.tasksDone}/${st.tasksTotal}</b></div><div class="kpi">المشاركات<b>${st.participation}</b></div><div class="kpi">الحالة الحالية<b>${ind ? ind.emoji + ' ' + esc(ind.name) : '—'}</b></div></div>
  <h2>الدرجات</h2><table><tr><th>التقييم</th><th>التاريخ</th><th>الدرجة</th><th>من</th></tr>${idx.columns.map((c) => `<tr><td class="name">${esc(c.name)}</td><td>${fmtDate(c.taken_on)}</td><td>${g?.get(c.id)?.score ?? '—'}</td><td>${fmt(c.max_score)}</td></tr>`).join('')}<tr><th colspan=2>المجموع</th><th>${fmt(st.sum)}</th><th>${fmt(st.max)}</th></tr></table>
  <h2>الحضور</h2><div>${Object.entries(ATTENDANCE).map(([k, v]) => `${v.label}: <b>${att.filter((a) => a.status === k).length}</b>`).join(' &nbsp;·&nbsp; ')}</div>
  <h2>الملاحظات</h2><table><tr><th>النوع</th><th>الملاحظة</th><th>التاريخ</th></tr>${notes.map((n) => `<tr><td>${NOTE_KINDS[n.kind].label}</td><td class="name">${esc(n.body)}</td><td>${fmtDate(n.created_at)}</td></tr>`).join('') || '<tr><td colspan=3>لا توجد</td></tr>'}</table></div>`
}
function printStudent(s, cls, idx, data) { if (s) printHTML('تقرير ' + s.full_name, studentHTML(s, cls, idx, data)) }
function printStudents(list, cls, idx, data) { printHTML('تقارير الطلاب', list.map((s) => studentHTML(s, cls, idx, data)).join('')) }

const IcoDown = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 11l5 5 5-5M4 20h16" /></svg>
const IcoCopy = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
// report as an image: download PNG / copy to clipboard (built on the device, nothing is uploaded)
export function ImgBtns({ getHtml, name, disabled, plain }) {
  const [busy, setBusy] = useState('')
  const mk = async () => { const { reportImageBlob } = await import('../lib/pdf'); return reportImageBlob(getHtml(), plain ? {} : { school: 'مدرسة قطر للعلوم والتكنولوجيا', teacher: 'معلم التربية الإسلامية: الحسن علي' }) }
  const down = async () => {
    setBusy('d')
    try { const b = await mk(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name + '.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('تم تنزيل صورة التقرير', 'success') } catch { toast('تعذّر إنشاء الصورة') }
    setBusy('')
  }
  const copy = async () => {
    setBusy('c')
    try {
      if (!navigator.clipboard?.write || !window.ClipboardItem) throw new Error('nocopy')
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': mk() })])
      toast('تم نسخ صورة التقرير، الصقها أينما تريد', 'success')
    } catch { toast('النسخ غير مدعوم هنا، استخدم زر التنزيل') }
    setBusy('')
  }
  const st = { background: '#1f6fc5', color: '#fff', border: '1.5px solid #1a5499', touchAction: 'manipulation' }
  const cls = 'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[13px] font-bold disabled:opacity-40 active:scale-95'
  return (
    <>
      <button disabled={disabled || !!busy} onClick={down} className={cls} style={st}><IcoDown />{busy === 'd' ? '...' : 'صورة PNG'}</button>
      <button disabled={disabled || !!busy} onClick={copy} className={cls} style={st}><IcoCopy />{busy === 'c' ? '...' : 'نسخ الصورة'}</button>
    </>
  )
}

// Official grades-only report (no behaviour / participation / notes). Built on the device only.
export function gradesHTML(s, cls, idx) {
  const g = idx.grades.get(s.id)
  // Grades only: behaviour columns (category «سلوك») are excluded from rows AND from totals/percentage/level.
  const cols = idx.columns.filter((c) => { const k = String(c.name || '').indexOf('‖'); return k < 0 || !/سلوك/.test(String(c.name).slice(0, k)) })
  let tSum = 0, tMax = 0
  for (const c of cols) { const v = g?.get(c.id)?.score; if (v != null && v !== '') { tSum += Number(v); tMax += Number(c.max_score) } }
  const st = { sum: tSum, max: tMax, pct: tMax ? (tSum / tMax) * 100 : null }
  const rows = cols.map((c, i) => {
    const sc = g?.get(c.id)?.score
    const has = sc != null && sc !== ''
    const pc = has && c.max_score ? (Number(sc) / Number(c.max_score)) * 100 : null
    const k = String(c.name || '').indexOf('‖'), cat = k < 0 ? '' : c.name.slice(0, k).trim(), nm = k < 0 ? c.name : c.name.slice(k + 1).trim()
    const d = c.taken_on ? new Date(c.taken_on) : null
    const ds = d && !isNaN(d) ? `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}` : '—'
    return `<tr><td>${i + 1}</td><td class="n">${cat ? `<small style="color:#1f6fc5;font-weight:700">${esc(cat)}</small><br>` : ''}${esc(nm)}</td><td style="white-space:nowrap;direction:ltr">${ds}</td><td><b>${has ? fmt(sc) : '—'}</b></td><td>${fmt(c.max_score)}</td><td>${pc == null ? '—' : fmt(pc, 0) + '%'}</td></tr>`
  }).join('') || '<tr><td colspan=6>لا توجد درجات مسجّلة</td></tr>'
  const lv = level(st.pct)
  const today = new Date().toLocaleDateString('ar-QA', { day: 'numeric', month: 'long', year: 'numeric' })
  return `<style>.og{font-family:'IBM Plex Sans Arabic',Tahoma,sans-serif;color:#0f172a;border:3px double #1f6fc5;padding:22px 24px;background:#fff}
.og .top{text-align:center;border-bottom:3px solid #1f6fc5;padding-bottom:12px}.og .top .m{font-size:13px;color:#475569;font-weight:600}.og .top .sc{font-size:20px;font-weight:700;color:#1f6fc5;margin:4px 0}
.og .ttl{background:#1f6fc5;color:#fff;text-align:center;font-size:18px;font-weight:700;border-radius:8px;padding:9px;margin:14px 0;border-bottom:3px solid #1f6fc5}
.og .info{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;margin-bottom:14px;font-size:14px}.og .info div{border-bottom:1px dotted #94a3b8;padding:4px 2px}.og .info span{color:#64748b;margin-left:6px}.og .info b{color:#1f6fc5}
.og table{border-collapse:collapse;width:100%;font-size:13px}.og th{background:#1f6fc5;color:#fff;border:1px solid #1f6fc5;padding:7px 6px}.og td{border:1px solid #cbd5e1;padding:6px;text-align:center}.og td.n{text-align:right}
.og tbody tr:nth-child(even) td{background:#f4f8fb}.og tfoot td{background:#fff6d6;font-weight:700;border-top:2px solid #1f6fc5;font-size:14px}
.og .sum{display:flex;gap:10px;margin:14px 0}.og .sum div{flex:1;text-align:center;border:1.5px solid #1f6fc5;border-radius:8px;padding:8px}.og .sum b{display:block;font-size:20px;color:#1f6fc5}.og .sum small{color:#64748b;font-size:12px}
.og .sig{display:flex;justify-content:space-between;gap:20px;margin-top:38px;text-align:center;font-size:13px}.og .sig div{flex:1;border-top:1.5px solid #0f172a;padding-top:6px}.og .ft{margin-top:18px;text-align:center;font-size:11px;color:#64748b}</style>
<div class="og"><div class="top"><div class="m">دولة قطر · وزارة التربية والتعليم والتعليم العالي</div><div class="sc">مدرسة قطر للعلوم والتكنولوجيا</div></div>
<div class="ttl">كشف الدرجات الرسمي</div>
<div class="info"><div><span>اسم الطالب:</span><b>${esc(s.full_name)}</b></div><div><span>المادة:</span><b>${esc(cls.subject || 'التربية الإسلامية')}</b></div><div><span>الفصل / الشعبة:</span><b>${esc(cls.name)}</b></div><div><span>رقم الطالب:</span><b>${esc(s.student_code || '—')}</b></div><div><span>المعلم:</span><b>الحسن علي</b></div><div><span>تاريخ الإصدار:</span><b>${today}</b></div></div>
<table><thead><tr><th>#</th><th>التقييم</th><th>التاريخ</th><th>الدرجة</th><th>من</th><th>النسبة</th></tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan=3>المجموع</td><td>${fmt(st.sum)}</td><td>${fmt(st.max)}</td><td>${st.pct == null ? '—' : fmt(st.pct) + '%'}</td></tr></tfoot></table>
<div class="sum"><div><b>${st.pct == null ? '—' : fmt(st.pct) + '%'}</b><small>النسبة الإجمالية</small></div><div><b>${lv.label}</b><small>التقدير</small></div></div>
<div class="sig"><div>توقيع المعلم</div><div>مدير المدرسة</div><div>الختم</div></div>
<div class="ft">صادر من منصة الفصل الذكي · للدرجات المسجّلة فقط</div></div>`
}
