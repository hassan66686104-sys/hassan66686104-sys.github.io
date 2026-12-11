import { Ico } from '../components/Icon'
import { useMemo, useRef, useState } from 'react'
import { Btn, Card, Avatar, inputCls, Empty, Progress } from '../components/ui'
import { phonesOf, showNum, normPhone } from '../lib/contacts'
import { ImportBox } from './ContactsView'
import { level, fmt, byName, fmtDateTime, downloadBlob } from '../lib/utils'
import { gradeRows } from '../lib/exporters'
import { studentPDF, zipPDFs, canShareFiles } from '../lib/pdf'

// WhatsApp cannot truly bulk-send from a web page (that needs the Business API),
// and wa.me links cannot carry file attachments. So this screen prepares, per
// parent: (1) a real PDF report generated on this device, handed to WhatsApp
// through the phone's share sheet where supported, and (2) a prefilled wa.me
// text message with the parent's number. Nothing is sent automatically: the
// teacher taps send in WhatsApp for each parent.

const TKEY = 'sc-wa-template'
const SKEY = 'sc-wa-sent' // { [classroomId]: { [studentId]: iso } }
const PKEY = 'sc-wa-phone' // { [studentCode]: phoneIndex }
const MKEY = 'sc-wa-meta' // { school, teacher }

const DEFAULT_TEMPLATE = `السلام عليكم ورحمة الله وبركاته،
تقرير الطالب: {الاسم}
الفصل: {الفصل} · المادة: {المادة} · التاريخ: {التاريخ}

• النسبة العامة: {النسبة} ({المستوى})
• المشاركات الصفية: {المشاركات}
• الحضور: {الحضور} · الغياب: {الغياب}
• الحالة الحالية: {المؤشر}

مع خالص التقدير والتحية`

const INC_ITEMS = [['pct', 'chart', 'النسبة العامة'], ['part', 'hand', 'المشاركات'], ['att', 'calendar', 'الحضور والغياب'], ['status', 'alert', 'الحالة'], ['missing', 'clipboard', 'الأعمال الناقصة فقط']]
const DEFAULT_INC = { pct: true, tasks: true, part: true, att: true, status: true, missing: false }
const incKey = (id) => 'sc-wa-inc-' + id, tplKey = (id) => 'sc-wa-tpl-' + id
const genTemplate = (inc) => ['السلام عليكم ورحمة الله وبركاته،', 'تقرير الطالب: {الاسم}', 'الفصل: {الفصل} · المادة: {المادة} · التاريخ: {التاريخ}', '',
  inc.pct && '• النسبة العامة: {النسبة} ({المستوى})', inc.part && '• المشاركات الصفية: {المشاركات}',
  inc.att && '• الحضور: {الحضور} · الغياب: {الغياب}', inc.status && '• الحالة الحالية: {المؤشر}', inc.missing && '• أعمال ناقصة: {الناقص}', '', 'مع خالص التقدير والتحية'].filter((x) => x !== false).join('\n')
const getTpl = (id) => localStorage.getItem(tplKey(id)) || genTemplate(load(incKey(id), DEFAULT_INC))
const PLACEHOLDERS = ['الاسم', 'الفصل', 'المادة', 'التاريخ', 'النسبة', 'المستوى', 'المهام', 'المشاركات', 'الحضور', 'الغياب', 'المؤشر', 'الناقص']

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const store = (k, v) => localStorage.setItem(k, JSON.stringify(v))

function buildMessage(tpl, s, cls, idx, data) {
  const st = idx.stats.get(s.id) || {}
  const att = [...data.sc_attendance.values()].filter((a) => a.student_id === s.id)
  const present = att.filter((a) => a.status === 'present').length
  const late = att.filter((a) => a.status === 'late').length
  const absent = att.filter((a) => a.status === 'absent').length
  const excused = att.filter((a) => a.status === 'excused').length
  const ind = data.sc_indicators.get(s.indicator_id)
  const parts = {
    'الاسم': s.full_name,
    'الفصل': cls.name,
    'المادة': cls.subject || '—',
    'التاريخ': new Date().toLocaleDateString('ar'),
    'النسبة': st.pct == null ? '—' : fmt(st.pct, 0) + '%',
    'المستوى': st.pct == null ? '—' : level(st.pct).label,
    'المهام': st.tasksTotal ? `${st.tasksDone} من ${st.tasksTotal}` : '—',
    'المشاركات': String(st.participation || 0),
    'الحضور': att.length ? `${present} حاضر${late ? `، ${late} متأخر` : ''}` : '—',
    'الغياب': att.length ? `${absent}${excused ? ` (${excused} بعذر)` : ''}` : '—',
    'المؤشر': ind ? `${ind.emoji} ${ind.name}` : '—',
    'الناقص': (() => { try { const sc = gradeRows(idx, [s])[0].scores; const m = idx.columns.filter((c, i) => sc[i] == null).map((c) => c.name.split('‖').pop()); return m.length ? m.join('، ') : 'لا يوجد' } catch { return '—' } })(),
  }
  const out = tpl.replace(/\{([^{}]+)\}/g, (m, k) => (k.trim() in parts ? parts[k.trim()] : m))
  // drop bullet lines that would only say "—" or "0"
  return out.split('\n').filter((l) => !(/^•/.test(l) && /(:\s*(—|0)|\(—\))\s*$/.test(l.replace(/\(—\)/, '(—)')) && /:\s*(—|0)\s*$/.test(l))).join('\n')
}

// One-shot: build this student's PDF, copy the parent's number, open the iOS share sheet with the file.
export async function shareStudentPdf(s, cls, idx, data, pick = 0) {
  const tpl = getTpl(cls.id), meta = load(MKEY, { school: '', teacher: '' })
  const ph = phonesOf(s); const num = ph[Math.min(pick, ph.length - 1)]?.num
  const msg = buildMessage(tpl, s, cls, idx, data)
  const { blob, name } = await studentPDF(s, cls, idx, data, meta)
  try { if (num) await navigator.clipboard.writeText('+' + normPhone(num)) } catch { /* clipboard blocked */ }
  const file = new File([blob], name, { type: 'application/pdf' })
  if (canShareFiles()) { await navigator.share({ files: [file], text: msg }); return { num, shared: true } }
  downloadBlob(blob, name)
  if (num) window.open(`https://wa.me/${normPhone(num)}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener')
  return { num, shared: false }
}

export default function SendReportsView({ cls, idx, data, openStudent }) {
  const [tpl, setTpl] = useState(() => getTpl(cls.id))
  const [inc, setIncS] = useState(() => load(incKey(cls.id), DEFAULT_INC))
  const setInc = (k) => { const v = { ...inc, [k]: !inc[k] }; setIncS(v); store(incKey(cls.id), v); localStorage.removeItem(tplKey(cls.id)); setTpl(genTemplate(v)) }
  const [sent, setSent] = useState(() => load(SKEY, {}))
  const [picks, setPicks] = useState(() => load(PKEY, {}))
  const [meta, setMeta] = useState(() => load(MKEY, { school: '', teacher: '' }))
  const [editTpl, setEditTpl] = useState(false)
  const [editMsg, setEditMsg] = useState(false)
  const [busy, setBusy] = useState('') // student id or 'zip'
  const [zipProg, setZipProg] = useState('')
  const [opened, setOpened] = useState('') // student id whose WhatsApp/share is currently open
  const waWin = useRef(null)
  const shareOk = useMemo(canShareFiles, [])

  const list = useMemo(() => [...idx.students].sort(byName), [idx])
  const withPhones = list.filter((s) => phonesOf(s).length)
  const without = list.filter((s) => !phonesOf(s).length)
  const sentMap = sent[cls.id] || {}
  const queue = withPhones.filter((s) => !sentMap[s.id])
  const next = queue[0]
  const doneCount = withPhones.length - queue.length

  const phoneOf = (s) => {
    const ph = phonesOf(s)
    const i = Math.min(picks[s.student_code] ?? 0, ph.length - 1)
    return { ph, i, num: ph[i]?.num }
  }
  const mark = (sid, val) => {
    const all = { ...sent, [cls.id]: { ...(sent[cls.id] || {}) } }
    if (val) all[cls.id][sid] = new Date().toISOString(); else delete all[cls.id][sid]
    setSent(all); store(SKEY, all)
  }
  const msgOf = (s) => buildMessage(tpl, s, cls, idx, data)
  const pdfOf = (s) => studentPDF(s, cls, idx, data, meta)
  const saveTpl = (v) => { setTpl(v); localStorage.setItem(tplKey(cls.id), v) }
  const saveMeta = (patch) => { const m = { ...meta, ...patch }; setMeta(m); store(MKEY, m) }

  const openWaText = (s) => {
    const { num } = phoneOf(s)
    if (!num) return
    waWin.current = window.open(`https://wa.me/${normPhone(num)}?text=${encodeURIComponent(msgOf(s))}`, '_blank', 'noopener')
    setOpened(s.id)
  }

  // «تم، إغلاق والتالي»: the teacher sent the message in WhatsApp - close its tab, mark sent, advance.
  const closeNext = (s) => {
    try { waWin.current?.close?.() } catch { /* cross-origin or already closed */ }
    waWin.current = null
    mark(s.id, true)
    setOpened('')
  }

  const sharePdf = async (s) => {
    setBusy(s.id)
    try {
      const { blob, name } = await pdfOf(s)
      const file = new File([blob], name, { type: 'application/pdf' })
      try { const n = phoneOf(s).num; if (n) await navigator.clipboard.writeText('+' + normPhone(n)) } catch { /* clipboard blocked */ }
      await navigator.share({ files: [file], text: msgOf(s) })
      setOpened(s.id) // he confirms with «تم، إغلاق والتالي» after sending in WhatsApp
    } catch (e) {
      if (e?.name !== 'AbortError') alert('تعذّرت المشاركة: ' + e.message)
    } finally { setBusy('') }
  }

  const downloadPdf = async (s) => {
    setBusy(s.id)
    try { const { blob, name } = await pdfOf(s); downloadBlob(blob, name) }
    catch (e) { alert('تعذّر إنشاء PDF: ' + e.message) }
    finally { setBusy('') }
  }

  const downloadZip = async () => {
    setBusy('zip')
    try {
      const items = []
      for (let i = 0; i < list.length; i++) {
        setZipProg(`${i + 1}/${list.length}`)
        items.push(await pdfOf(list[i]))
      }
      const blob = await zipPDFs(items, `تقارير-${cls.name}.zip`)
      downloadBlob(blob, `تقارير-${cls.name}.zip`)
    } catch (e) { alert('تعذّر إنشاء الملف المضغوط: ' + e.message) }
    finally { setBusy(''); setZipProg('') }
  }

  return (
    <div className="p-3 sm:p-5 pb-28 max-w-3xl mx-auto space-y-3">
      <div className="sc-report-actions flex items-center gap-2 flex-wrap">
        <h2 className="font-bold text-lg text-slate-700"><Ico n="send" /> إرسال التقارير لأولياء الأمور · {cls.name}</h2>
        <span className="text-sm text-slate-500">{doneCount}/{withPhones.length} أُرسل</span>
        <Btn size="sm" className="ms-auto" disabled={!!busy} onClick={downloadZip}><Ico n={busy === 'zip' ? 'hourglass' : 'download'} /> {busy === 'zip' ? `جارٍ الإنشاء ${zipProg}` : 'تحميل كل التقارير PDF'}</Btn>
      </div>

      <div className="rounded-xl px-3 py-2 text-xs" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#78350f' }}>واتساب لا يرسل تلقائيًا: نجهّز لك الرسالة وملف PDF، وتضغط «إرسال» لكل ولي أمر.</div>
      <div className="rounded-xl p-2.5" style={{ background: '#f0fafa', border: '1px solid #b9cbd9' }}>
        <div className="text-xs font-bold mb-1.5" style={{ color: '#1a5499' }}>ما يدخل في الرسالة (يُحفظ لهذا الفصل)</div>
        <div className="flex flex-wrap gap-1.5">{INC_ITEMS.map(([k, n, t]) => <button key={k} aria-pressed={!!inc[k]} onClick={() => setInc(k)} className="pressable rounded-full px-3 py-1.5 text-xs font-bold" style={inc[k] ? { background: '#1f6fc5', color: '#fff', border: '1.5px solid #1f6fc5' } : { background: '#fff', color: '#64748b', border: '1.5px solid #cbd5e1' }}><Ico n={n} /> {t}</button>)}
          <button onClick={() => setEditMsg(!editMsg)} className="pressable rounded-full px-3 py-1.5 text-xs font-bold" style={{ background: '#fef3c7', border: '1.5px solid #f59e0b', color: '#78350f' }}><Ico n="edit" /> تعديل النص</button></div>
        {editMsg && <div className="mt-2"><textarea rows={9} className={inputCls + ' font-[inherit] leading-relaxed'} value={tpl} onChange={(e) => saveTpl(e.target.value)} />
          <div className="text-[11px] text-slate-500 mt-1">الكلمات بين {'{ }'} تُستبدل لكل طالب. تغيير الخيارات أعلاه يعيد بناء النص.</div></div>}
      </div>

      {!withPhones.length && (
        <Empty icon={<Ico n="book" size="2.5rem" />} title="لا توجد أرقام أولياء أمور لهذا الفصل">
          <p>استورد قائمة المدرسة (الطلاب والأرقام) من هنا مباشرة.</p><ImportBox />
        </Empty>
      )}

      {withPhones.length > 0 && (
        <>
          <div className="glass-pane rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <b className="text-sm">التقدم</b>
              {doneCount > 0 && <button className="text-xs text-red-600 hover:underline" onClick={() => { if (confirm('مسح علامات الإرسال لهذا الفصل والبدء من جديد؟')) { const all = { ...sent }; delete all[cls.id]; setSent(all); store(SKEY, all) } }}>إعادة البدء</button>}
            </div>
            <div className="text-center text-sm font-extrabold mb-1" style={{ color: '#1a5499' }}>{doneCount} / {withPhones.length}</div>
            <Progress value={withPhones.length ? (doneCount / withPhones.length) * 100 : 0} color="#16a34a" />
            {next ? (
              <div className="mt-4">
                <div className="flex items-center gap-3">
                  <Avatar student={next} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">{next.full_name}</div>
                    <PhonePicker s={next} picks={picks} setPicks={setPicks} phoneOf={phoneOf} />
                  </div>
                </div>
                <pre className="mt-2 whitespace-pre-wrap bg-white border border-slate-200 rounded-xl p-2.5 text-[13px] leading-relaxed font-[inherit]" style={{ maxHeight: 170, overflow: 'auto' }}>{msgOf(next)}</pre>
                {opened === next.id ? (
                  <Btn variant="primary" className="w-full mt-3 !py-3 !text-base" onClick={() => closeNext(next)}>
                    ✓ تم الإرسال — إغلاق والتالي ({doneCount + 1}/{withPhones.length})
                  </Btn>
                ) : shareOk ? (
                  <>
                  <button className="glossy pressable sticky bottom-3 z-10 w-full mt-3 py-4 rounded-2xl bg-emerald-600 text-white text-lg font-bold shadow-lg disabled:opacity-60" disabled={!!busy} onClick={() => sharePdf(next)}>
                    <Ico n={busy === next.id ? 'hourglass' : 'chat'} /> {busy === next.id ? 'جارٍ إنشاء PDF…' : `إرسال PDF للولي عبر واتساب (${doneCount + 1}/${withPhones.length})`}
                  </button>
                  <div className="text-center text-sm mt-2">رقم الولي: <b dir="ltr" className="select-all">{showNum(phoneOf(next).num)}</b> <span className="text-slate-400">(يُنسخ تلقائيًا عند الضغط)</span></div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <Btn disabled={!!busy} onClick={() => downloadPdf(next)}><Ico n={busy === next.id ? 'hourglass' : 'download'} /> {busy === next.id ? '…' : 'تحميل PDF'}</Btn>
                    <Btn variant="primary" disabled={!!busy} onClick={() => openWaText(next)}><Ico n="chat" /> فتح واتساب ({doneCount + 1}/{withPhones.length})</Btn>
                  </div>
                )}
                <div className="flex gap-3 justify-center mt-2 text-xs">
                  {shareOk && <button className="text-slate-500 underline" disabled={!!busy} onClick={() => openWaText(next)}>إرسال نص فقط بدون PDF</button>}
                  <button className="text-slate-500 underline" disabled={!!busy} onClick={() => downloadPdf(next)}>تحميل الPDF</button>
                </div>
                <div className="text-xs text-slate-400 mt-1.5 text-center">
                  {opened === next.id
                    ? 'أرسلت الرسالة في واتساب؟ اضغط الزر الأخضر للانتقال إلى ولي الأمر التالي.'
                    : shareOk
                      ? 'يفتح قائمة المشاركة بملف PDF والرسالة: اختر «واتساب» ثم ولي الأمر (آيفون لا يسمح باختيار واتساب والرقم تلقائيًا) واضغط إرسال، ثم عد هنا واضغط «تم، إغلاق والتالي».'
                      : 'حمّل الPDF ثم افتح واتساب وأرفقه يدويًا وأرسل، ثم عد هنا واضغط «تم، إغلاق والتالي».'}
                </div>
              </div>
            ) : (
              <div className="mt-3 text-center text-emerald-700 font-bold py-2"><Ico n="check" /> تم تجهيز كل الرسائل ({withPhones.length}/{withPhones.length})</div>
            )}
          </div>

          <Card title={`القائمة (${withPhones.length})`} actions={<Btn size="sm" variant="ghost" onClick={() => setEditTpl(!editTpl)}><Ico n={editTpl ? 'x' : 'edit'} /> {editTpl ? 'إخفاء الإعدادات' : 'القالب والترويسة'}</Btn>}>
            {editTpl && (
              <div className="mb-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input className={inputCls} placeholder="اسم المدرسة (ترويسة PDF)" value={meta.school} onChange={(e) => saveMeta({ school: e.target.value })} />
                  <input className={inputCls} placeholder="اسم المعلم (ترويسة PDF)" value={meta.teacher} onChange={(e) => saveMeta({ teacher: e.target.value })} />
                </div>
                <textarea rows={10} className={inputCls + ' font-[inherit] leading-relaxed'} value={tpl} onChange={(e) => saveTpl(e.target.value)} />
                <div className="flex flex-wrap gap-1.5 items-center">
                  <span className="text-xs text-slate-400">تُستبدل تلقائيًا لكل طالب:</span>
                  {PLACEHOLDERS.map((p) => <code key={p} className="text-xs bg-slate-100 rounded px-1.5 py-0.5 cursor-pointer hover:bg-brand-100" onClick={() => saveTpl(tpl + `{${p}}`)}>{`{${p}}`}</code>)}
                  <button className="text-xs text-slate-500 underline mr-auto" onClick={() => { localStorage.removeItem(tplKey(cls.id)); setTpl(genTemplate(inc)) }}>استعادة الافتراضي</button>
                </div>
              </div>
            )}
            <div className="divide-y divide-slate-50">
              {withPhones.map((s, i) => {
                const sentAt = sentMap[s.id]
                return (
                  <div key={s.id} className="py-2 flex items-center gap-2">
                    <span className="text-xs text-slate-400 w-5">{i + 1}</span>
                    <button onClick={() => openStudent(s.id)} className="flex items-center gap-2 min-w-0 flex-1 text-start">
                      <Avatar student={s} size={30} />
                      <span className={`text-sm truncate ${sentAt ? 'text-slate-400 line-through' : 'font-semibold'}`}>{s.full_name}</span>
                    </button>
                    {sentAt ? (
                      <span className="flex items-center gap-2">
                        <span className="text-xs text-emerald-700 whitespace-nowrap" title={fmtDateTime(sentAt)}>✓ أُرسل</span>
                        <button className="text-xs text-slate-400 hover:text-red-600" title="تراجع" onClick={() => mark(s.id, false)}><Ico n="undo" /></button>
                      </span>
                    ) : opened === s.id ? (
                      <Btn size="sm" variant="primary" onClick={() => closeNext(s)}>✓ تم، التالي</Btn>
                    ) : (
                      <span className="flex gap-1.5">
                        {shareOk
                          ? <Btn size="sm" disabled={!!busy} onClick={() => sharePdf(s)}><Ico n={busy === s.id ? 'hourglass' : 'share'} /> PDF</Btn>
                          : <Btn size="sm" disabled={!!busy} onClick={() => downloadPdf(s)}><Ico n={busy === s.id ? 'hourglass' : 'download'} /> PDF</Btn>}
                        <Btn size="sm" disabled={!!busy} onClick={() => openWaText(s)} aria-label="فتح واتساب"><Ico n="chat" /></Btn>
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          {without.length > 0 && (
            <Card title={`بدون أرقام (${without.length})`}>
              <div className="text-sm text-slate-500 leading-7">{without.map((s) => s.full_name).join(' · ')}</div>
            </Card>
          )}
        </>
      )}
      <p className="text-xs text-slate-400">الأرقام والقالب وعلامات الإرسال محفوظة على هذا الجهاز فقط، ولا يُرفع أي ملف إلى الخادم. الPDF يُنشأ في متصفحك مباشرة.</p>
    </div>
  )
}

function PhonePicker({ s, picks, setPicks, phoneOf }) {
  const { ph, i } = phoneOf(s)
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {ph.map((p, k) => (
        <button key={k} onClick={() => { const m = { ...picks, [s.student_code]: k }; setPicks(m); store(PKEY, m) }}
          className={`text-xs rounded-lg px-2 py-1 border ${k === i ? 'bg-emerald-600 text-white border-emerald-600 font-bold' : 'bg-white text-slate-600 border-slate-200'}`}>
          {p.label} <span dir="ltr">{showNum(p.num)}</span>
        </button>
      ))}
    </div>
  )
}
