import { useMemo, useState, useEffect, useRef } from 'react'
import { insert, update, remove } from '../lib/store'
import { fmt, level, fmtDate, todayISO, byName, jewel, dn } from '../lib/utils'
import { gradeRows, exportGradesExcel, exportGradesPDF } from '../lib/exporters'
import { saveGrade } from './StudentDrawer'
import CellAttach, { useAttachTick } from '../components/CellAttach'
import { cellAttachments } from '../lib/attach'
import { Btn, Modal, Field, inputCls, Avatar, Empty } from '../components/ui'

const SUGGESTED = ['المشاركة الصفية', 'الواجبات', 'الأنشطة', 'الاختبارات القصيرة', 'التعاون', 'الانضباط', 'التفكير الناقد', 'الحفظ والتلاوة', 'المهام الفردية', 'العمل الجماعي']

const TYPES = [
  ['📝', 'اختبار قصير', 10], ['📚', 'واجب', 10], ['🙋', 'مشاركة صفية', 10], ['✅', 'صح وخطأ (✔ / ✘)', 1],
  ['📄', 'اختبار فترة', 20], ['🏁', 'اختبار نهائي', 50], ['🧮', 'مجموع (من 100)', 100],
]
const shortName = (n) => { const w = (n || '').trim().split(/\s+/); return w.length > 2 ? w[0] + ' ' + w[w.length - 1] : w.join(' ') }

export default function GradesView({ cls, idx, openStudent }) {
  const [sort, setSort] = useState({ key: 'name', dir: 1 })
  const [colModal, setColModal] = useState(null)
  const [filter, setFilter] = useState('')
  const [typeMenu, setTypeMenu] = useState(false)
  const [attCell, setAttCell] = useState(null)
  useAttachTick()

  const rowsData = useMemo(() => {
    let r = gradeRows(idx, [...idx.students].sort(byName))
    if (filter) r = r.filter((x) => x.s.full_name.includes(filter))
    const k = sort.key
    const val = (x) => k === 'name' ? x.s.full_name : k === 'sum' ? x.sum : k === 'pct' ? x.pct ?? -1 : k === 'avg' ? x.avg ?? -1 : x.scores[idx.columns.findIndex((c) => c.id === k)] ?? -1
    r.sort((a, b) => { const va = val(a), vb = val(b); return (typeof va === 'string' ? va.localeCompare(vb, 'ar') : va - vb) * sort.dir })
    return r
  }, [idx, sort, filter])

  const colAvg = (ci) => {
    const c = idx.columns[ci]
    const vals = rowsData.map((r) => r.scores[ci]).filter((v) => v != null)
    return vals.length ? (vals.reduce((a, b) => a + Number(b), 0) / vals.length / c.max_score) * 100 : null
  }
  const pcts = rowsData.map((r) => r.pct).filter((v) => v != null)
  const classAvg = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null

  const headStyle = { background: 'linear-gradient(#0b5a70,#073a4c)', borderBottom: '3px solid #2dd4bf' }
  const th = (key, label, extra = '') => (
    <th style={headStyle} className={`px-2 py-2 font-bold text-white cursor-pointer select-none whitespace-nowrap ${extra}`} onClick={() => setSort({ key, dir: sort.key === key ? -sort.dir : key === 'name' ? 1 : -1 })}>
      {label}{sort.key === key ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}
    </th>
  )
  const onKey = (e) => {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const r = +e.target.dataset.r + (e.key === 'ArrowUp' ? -1 : 1)
    const next = document.querySelector(`input[data-r="${r}"][data-c="${e.target.dataset.c}"]`)
    if (next) { next.focus(); next.select() } else e.target.blur()
  }
  const moveCol = (i, d) => {
    const j = i + d
    if (j < 0 || j >= idx.columns.length) return
    idx.columns.forEach((c, k) => { const s = k === i ? j : k === j ? i : k; if (c.sort !== s) update('sc_grade_columns', c.id, { sort: s }) })
  }

  const exp = useRef({})
  exp.current = { excel: () => exportGradesExcel(cls, idx, rowsData.map((r) => r.s)), pdf: () => exportGradesPDF(cls, idx, rowsData.map((r) => r.s)), newcol: () => setTypeMenu(true), search: () => { const q = prompt('بحث عن طالب (اتركه فارغًا لإظهار الكل)', filter); if (q !== null) setFilter(q.trim()) } }
  useEffect(() => { const f = (e) => exp.current[e.detail]?.(); window.addEventListener('sc-grades', f); return () => window.removeEventListener('sc-grades', f) }, [])
  // axis lock: one direction per gesture, no diagonal drift
  const lock = useRef({ on: false, l: 0, t: 0, axis: null, tm: 0 })
  const onTS = (e) => { const el = e.currentTarget; clearTimeout(lock.current.tm); lock.current = { on: true, touching: true, l: el.scrollLeft, t: el.scrollTop, axis: null, tm: 0 } }
  const onScr = (e) => {
    const k = lock.current; if (!k.on) return
    const el = e.currentTarget; const dl = Math.abs(el.scrollLeft - k.l), dt = Math.abs(el.scrollTop - k.t)
    if (!k.axis && Math.max(dl, dt) > 3) k.axis = dl > dt ? 'x' : 'y'
    if (k.axis === 'x') el.scrollTop = k.t; else if (k.axis === 'y') el.scrollLeft = k.l
    clearTimeout(k.tm); if (!k.touching) k.tm = setTimeout(() => { k.on = false }, 220)
  }
  const onTE = () => { const k = lock.current; k.touching = false; clearTimeout(k.tm); k.tm = setTimeout(() => { k.on = false }, 450) }
  return (
    <div className="p-1.5 sm:p-4 flex flex-col gap-2 overflow-hidden" style={{ height: 'calc(100dvh - 4.2rem)', overscrollBehavior: 'none', background: '#fff' }}>
      {!idx.columns.length && (
        <div className="glass-pane rounded-2xl p-4" style={{ background: 'radial-gradient(circle at 20% 0%,#1fa59a,#0f7381 55%,#0b4d66)' }}>
          <div className="text-sm text-slate-600 mb-2">أضف أعمدة المتابعة التي تحتاجها (بلا حد). اقتراحات سريعة:</div>
          <div className="flex flex-wrap gap-1.5">{SUGGESTED.map((n, i) => <button key={n} onClick={() => insert('sc_grade_columns', { classroom_id: cls.id, name: n, max_score: 10, sort: idx.columns.length + i, taken_on: todayISO() })} className="pressable rounded-full glass-chip border text-xs font-bold px-2.5 py-1">＋ {n}</button>)}</div>
        </div>
      )}

      {idx.students.length ? (
        <div onTouchStart={onTS} onTouchEnd={onTE} onTouchCancel={onTE} onScroll={onScr} className="gr-white rounded-2xl overflow-auto scroll-thin max-h-full min-h-0" style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
          <table className="min-w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-10">
              <tr>
                                {th('name', 'الطالب', 'text-right sticky right-0 z-20 min-w-[112px] text-xs')}
                {idx.columns.map((c, i) => (
                  <th key={c.id} style={headStyle} className="px-0.5 py-1 font-extrabold text-white min-w-[62px] sm:min-w-[92px] align-top text-xs sm:text-sm leading-tight">
                    <div className="cursor-pointer hover:text-amber-200" onClick={() => setSort({ key: c.id, dir: sort.key === c.id ? -sort.dir : -1 })}>{c.name}{sort.key === c.id ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</div>
                    <div className="text-[10px] text-white/90 font-semibold">/{fmt(c.max_score)}<span className="hidden sm:inline"> · {fmtDate(c.taken_on)}</span></div>
                    <div className="flex justify-center gap-1 text-[11px] text-white/80 font-normal">
                      <button onClick={() => moveCol(i, -1)} className="hover:text-amber-200">›</button>
                      <button onClick={() => setColModal(c)} className="hover:text-amber-200">✏️</button>
                      <button onClick={() => moveCol(i, 1)} className="hover:text-amber-200">‹</button>
                    </div>
                  </th>
                ))}
                {th('sum', 'المجموع', 'text-xs sm:text-sm min-w-[72px]')}{th('pct', 'النسبة', 'text-xs sm:text-sm min-w-[64px]')}{th('avg', 'المتوسط', 'hidden sm:table-cell')}<th style={headStyle} className="px-2 py-2 font-bold text-white hidden sm:table-cell">المستوى</th>
                <th style={headStyle} className="px-1 w-9"><button onClick={() => setTypeMenu(true)} className="pressable w-8 h-8 rounded-lg bg-amber-400 text-amber-950 text-xl font-black leading-none shadow" title="إضافة عمود">＋</button></th>
              </tr>
            </thead>
            <tbody>
              {rowsData.map((r, ri) => {
                const lv = level(r.pct)
                return (
                  <tr key={r.s.id} className="">
                                        <td className="px-1 py-0.5 border-t border-slate-100 sticky right-0 name-cell max-w-[110px] sm:max-w-none">
                      <button title={r.s.full_name} className="flex items-center gap-1 hover:text-teal-700 text-start" onClick={() => openStudent(r.s.id)}><span className="text-[10px] text-slate-400 w-4 text-center shrink-0">{ri + 1}</span><Avatar student={r.s} size={24} /><span className="text-[11px] sm:text-[13px] font-semibold leading-tight"><span className="sm:hidden">{shortName(r.s.full_name)}</span><span className="hidden sm:inline">{dn(r.s.full_name)}</span></span></button>
                    </td>
                    {idx.columns.map((c, ci) => (
                      <td key={c.id} className="px-0.5 py-0.5 border-t border-slate-100 text-center">
                        <div className="relative inline-block">{c.max_score === 1 ? (
                          <button onClick={() => { const v = r.scores[ci]; saveGrade(c, r.s.id, v == null ? '1' : Number(v) === 1 ? '0' : '', v) }} className={`pressable w-11 sm:w-14 h-9 rounded-lg border text-base font-black ${r.scores[ci] == null ? 'border-slate-200 bg-slate-50 text-slate-300' : Number(r.scores[ci]) === 1 ? 'border-emerald-300 bg-emerald-50 text-emerald-600' : 'border-red-300 bg-red-50 text-red-600'}`}>{r.scores[ci] == null ? '·' : Number(r.scores[ci]) === 1 ? '✔' : '✘'}</button>
                        ) : (<input type="number" min="0" max={c.max_score} step="0.5" data-r={ri} data-c={ci} onKeyDown={onKey}
                          className={`no-spin w-11 sm:w-14 h-9 text-center rounded-lg border px-0 py-1 text-[14px] font-bold focus:outline-none focus:ring-2 focus:ring-teal-300 ${r.scores[ci] != null && r.scores[ci] / c.max_score < 0.6 ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-300 bg-white focus:bg-white'}`}
                          defaultValue={r.scores[ci] ?? ''} key={c.id + ':' + r.scores[ci]}
                          onFocus={(e) => e.target.select()} onBlur={(e) => saveGrade(c, r.s.id, e.target.value, r.scores[ci])} />)}
                        {(() => { const n = cellAttachments(c.id, r.s.id).length; return <button onClick={() => setAttCell({ col: c, stu: r.s })} title="مرفقات" className={`absolute -top-1.5 -left-1.5 leading-none rounded-full text-[10px] shadow ${n ? 'bg-amber-400 text-amber-950 px-1 py-0.5 font-black' : 'bg-white border border-slate-200 px-0.5 py-0.5 ' + (r.scores[ci] == null ? 'hidden' : '')}`}>{n ? '📎' + n : '📎'}</button> })()}</div>
                      </td>
                    ))}
                    <td className="px-1 py-0.5 border-t border-slate-100 text-center font-semibold whitespace-nowrap text-xs sm:text-sm">{fmt(r.sum)}<span className="text-slate-400 font-normal text-[10px] hidden sm:inline"> / {fmt(r.max)}</span></td>
                    <td className="px-1 py-0.5 border-t border-slate-100 text-center font-bold text-xs sm:text-sm" ><span className="pct-pill" style={r.pct == null ? undefined : { background: lv.color }}>{r.pct == null ? '—' : fmt(r.pct) + '%'}</span></td>
                    <td className="px-2 py-1 border-t border-slate-100 text-center text-slate-600 hidden sm:table-cell">{r.avg == null ? '—' : fmt(r.avg) + '%'}</td>
                    <td className="px-2 py-1 border-t border-slate-100 text-center hidden sm:table-cell"><span className="text-xs px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: lv.color, color: '#fff', fontWeight: 800 }}>{lv.label}</span></td>
                    <td className="border-t border-slate-100" />
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="sticky bottom-0">
              <tr className="avg-row">
                <td className="px-1 py-1.5 text-xs font-bold text-white sticky right-0 border-t border-white/30">متوسط الفصل</td>
                {idx.columns.map((c, ci) => { const a = colAvg(ci); return <td key={c.id} className="text-center font-bold border-t border-teal-100" ><span className="pct-pill" style={a == null ? undefined : { background: level(a).color }}>{a == null ? '—' : fmt(a, 0) + '%'}</span></td> })}
                <td className="border-t border-teal-100" /><td className="text-center font-bold border-t border-teal-100 text-xs" ><span className="pct-pill" style={classAvg == null ? undefined : { background: level(classAvg).color }}>{classAvg == null ? '—' : fmt(classAvg) + '%'}</span></td><td className="border-t border-teal-100 hidden sm:table-cell" /><td className="border-t border-teal-100 hidden sm:table-cell" /><td className="sticky left-0 name-cell border-t border-white/30" />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : <Empty icon="🧮" title="لا يوجد طلاب في هذا الفصل" />}

      <Modal open={typeMenu} onClose={() => setTypeMenu(false)} title="＋ إضافة عمود">
        <div className="divide-y divide-slate-100 -my-2">
          {TYPES.map(([ic, name, max]) => (
            <button key={name} className="w-full flex items-center gap-3 py-3 text-start" onClick={() => { insert('sc_grade_columns', { classroom_id: cls.id, name: name.replace(' (✔ / ✘)', '').replace(' (من 100)', ''), max_score: max, sort: idx.columns.length, taken_on: todayISO() }); setTypeMenu(false) }}>
              <span className="text-2xl w-9 text-center">{ic}</span><span className="flex-1 font-semibold">{name}</span><span className="text-xs text-slate-400">{max === 1 ? 'اضغط للتبديل' : 'من ' + max}</span>
            </button>))}
          <button className="w-full flex items-center gap-3 py-3 text-start" onClick={() => { setTypeMenu(false); setColModal('new') }}><span className="text-2xl w-9 text-center">✏️</span><span className="flex-1 font-semibold">عمود مخصص (اسم ودرجة من اختيارك)</span></button>
          <div className="text-xs text-slate-500 py-2">المجموع والنسبة المئوية والمتوسط تُحسب تلقائيًا في آخر الجدول.</div>
        </div>
      </Modal>
      {attCell && <CellAttach cell={attCell} onClose={() => setAttCell(null)} />}
      <ColumnModal value={colModal} onClose={() => setColModal(null)} cls={cls} count={idx.columns.length} />
    </div>
  )
}

function ColumnModal({ value, onClose, cls, count }) {
  const isNew = value === 'new'
  const [f, setF] = useState(null)
  if (!value) { if (f) setF(null); return null }
  const cur = f || (isNew ? { name: '', max_score: 10, taken_on: todayISO() } : { name: value.name, max_score: value.max_score, taken_on: value.taken_on })
  const save = () => {
    if (!cur.name.trim() || !(+cur.max_score > 0)) return
    const v = { name: cur.name.trim(), max_score: +cur.max_score, taken_on: cur.taken_on || todayISO() }
    if (isNew) insert('sc_grade_columns', { ...v, classroom_id: cls.id, sort: count }); else update('sc_grade_columns', value.id, v)
    setF(null); onClose()
  }
  return (
    <Modal open onClose={() => { setF(null); onClose() }} title={isNew ? 'عمود تقييم جديد' : 'تعديل عمود التقييم'}
      footer={<>{!isNew && <Btn variant="danger" className="ml-auto" onClick={() => { if (confirm(`حذف العمود «${value.name}» وكل درجاته؟`)) { remove('sc_grade_columns', value.id); setF(null); onClose() } }}>حذف العمود</Btn>}<Btn onClick={() => { setF(null); onClose() }}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ</Btn></>}>
      <Field label="اسم العمود"><input autoFocus list="sc-col-suggest" className={inputCls} value={cur.name} onChange={(e) => setF({ ...cur, name: e.target.value })} /></Field>
      <datalist id="sc-col-suggest">{SUGGESTED.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="grid grid-cols-2 gap-3">
        <Field label="الدرجة القصوى"><input type="number" min="0.5" step="0.5" className={inputCls} value={cur.max_score} onChange={(e) => setF({ ...cur, max_score: e.target.value })} /></Field>
        <Field label="التاريخ" hint="يُستخدم في رسم تطور الأداء"><input type="date" className={inputCls} value={cur.taken_on} onChange={(e) => setF({ ...cur, taken_on: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}
