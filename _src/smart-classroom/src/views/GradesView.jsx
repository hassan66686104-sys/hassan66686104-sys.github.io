import { useMemo, useState } from 'react'
import { insert, update, remove } from '../lib/store'
import { fmt, level, fmtDate, todayISO, byName, jewel } from '../lib/utils'
import { gradeRows, exportGradesExcel, exportGradesPDF } from '../lib/exporters'
import { saveGrade } from './StudentDrawer'
import { Btn, Modal, Field, inputCls, Avatar, Empty } from '../components/ui'

const SUGGESTED = ['المشاركة الصفية', 'الواجبات', 'الأنشطة', 'الاختبارات القصيرة', 'التعاون', 'الانضباط', 'التفكير الناقد', 'الحفظ والتلاوة', 'المهام الفردية', 'العمل الجماعي']

export default function GradesView({ cls, idx, openStudent }) {
  const [sort, setSort] = useState({ key: 'name', dir: 1 })
  const [colModal, setColModal] = useState(null)
  const [filter, setFilter] = useState('')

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

  const headStyle = { background: 'linear-gradient(#2dd4bf,#0d9488)' }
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

  const toolBtn = 'glossy pressable rounded-xl text-white text-sm font-bold px-3 py-1.5 shadow'
  return (
    <div className="min-h-[calc(100vh-7rem)] p-3 sm:p-5 space-y-3" style={{ background: 'radial-gradient(circle at 20% 0%,#1fa59a,#0f7381 55%,#0b4d66)' }}>
      <div className="gloss-card bg-white rounded-2xl p-2.5 flex flex-wrap items-center gap-2">
        <input className={inputCls + ' !w-36 !py-1.5 !rounded-xl'} placeholder="🔍 بحث" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <span className="text-xs text-slate-500 bg-slate-100 rounded-full px-2.5 py-1.5">متوسط الفصل: <b style={{ color: level(classAvg).color }}>{classAvg == null ? '—' : fmt(classAvg) + '%'}</b></span>
        <div className="flex-1" />
        <button className={toolBtn} style={{ background: jewel('#27ae60') }} onClick={() => exportGradesExcel(cls, idx, rowsData.map((r) => r.s))}>📗 Excel</button>
        <button className={toolBtn} style={{ background: jewel('#ef5f5a') }} onClick={() => exportGradesPDF(cls, idx, rowsData.map((r) => r.s))}>📕 PDF</button>
        <button className={toolBtn} style={{ background: jewel('#f39c12') }} onClick={() => setColModal('new')}>＋ عمود تقييم</button>
      </div>

      {!idx.columns.length && (
        <div className="gloss-card bg-white rounded-2xl p-4">
          <div className="text-sm text-slate-600 mb-2">أضف أعمدة المتابعة التي تحتاجها (بلا حد). اقتراحات سريعة:</div>
          <div className="flex flex-wrap gap-1.5">{SUGGESTED.map((n, i) => <button key={n} onClick={() => insert('sc_grade_columns', { classroom_id: cls.id, name: n, max_score: 10, sort: idx.columns.length + i, taken_on: todayISO() })} className="pressable rounded-full border border-teal-300 bg-teal-50 text-teal-800 text-xs font-bold px-2.5 py-1">＋ {n}</button>)}</div>
        </div>
      )}

      {idx.students.length ? (
        <div className="gloss-card bg-white rounded-2xl overflow-auto scroll-thin max-h-[calc(100vh-190px)]">
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-10">
              <tr>
                <th style={headStyle} className="px-2 py-2 text-white/90 font-bold w-8">#</th>
                {th('name', 'الطالب', 'text-right sticky right-0 min-w-[150px]')}
                {idx.columns.map((c, i) => (
                  <th key={c.id} style={headStyle} className="px-1 py-1.5 font-bold text-white min-w-[92px] align-top">
                    <div className="cursor-pointer hover:text-amber-200" onClick={() => setSort({ key: c.id, dir: sort.key === c.id ? -sort.dir : -1 })}>{c.name}{sort.key === c.id ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</div>
                    <div className="text-[10px] text-white/75 font-normal">من {fmt(c.max_score)} · {fmtDate(c.taken_on)}</div>
                    <div className="flex justify-center gap-1 text-[11px] text-white/80 font-normal">
                      <button onClick={() => moveCol(i, -1)} className="hover:text-amber-200">›</button>
                      <button onClick={() => setColModal(c)} className="hover:text-amber-200">✏️</button>
                      <button onClick={() => moveCol(i, 1)} className="hover:text-amber-200">‹</button>
                    </div>
                  </th>
                ))}
                {th('sum', 'المجموع')}{th('pct', 'النسبة')}{th('avg', 'المتوسط')}<th style={headStyle} className="px-2 py-2 font-bold text-white">المستوى</th>
              </tr>
            </thead>
            <tbody>
              {rowsData.map((r, ri) => {
                const lv = level(r.pct)
                return (
                  <tr key={r.s.id} className="hover:bg-teal-50/60">
                    <td className="px-2 py-1 text-center text-slate-400 border-t border-slate-100">{ri + 1}</td>
                    <td className="px-2 py-1 border-t border-slate-100 sticky right-0 bg-white">
                      <button className="flex items-center gap-2 hover:text-teal-700 text-start" onClick={() => openStudent(r.s.id)}><Avatar student={r.s} size={30} /><span className="text-[13px] font-semibold leading-tight">{r.s.full_name}</span></button>
                    </td>
                    {idx.columns.map((c, ci) => (
                      <td key={c.id} className="px-1 py-1 border-t border-slate-100 text-center">
                        <input type="number" min="0" max={c.max_score} step="0.5" data-r={ri} data-c={ci} onKeyDown={onKey}
                          className={`no-spin w-14 text-center rounded-lg border-2 px-1 py-1 font-bold focus:outline-none focus:ring-2 focus:ring-teal-300 ${r.scores[ci] != null && r.scores[ci] / c.max_score < 0.6 ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 bg-slate-50 focus:bg-white'}`}
                          defaultValue={r.scores[ci] ?? ''} key={c.id + ':' + r.scores[ci]}
                          onFocus={(e) => e.target.select()} onBlur={(e) => saveGrade(c, r.s.id, e.target.value, r.scores[ci])} />
                      </td>
                    ))}
                    <td className="px-2 py-1 border-t border-slate-100 text-center font-semibold whitespace-nowrap">{fmt(r.sum)} <span className="text-slate-400 font-normal text-xs">/ {fmt(r.max)}</span></td>
                    <td className="px-2 py-1 border-t border-slate-100 text-center font-bold" style={{ color: lv.color }}>{r.pct == null ? '—' : fmt(r.pct) + '%'}</td>
                    <td className="px-2 py-1 border-t border-slate-100 text-center text-slate-600">{r.avg == null ? '—' : fmt(r.avg) + '%'}</td>
                    <td className="px-2 py-1 border-t border-slate-100 text-center"><span className="text-xs px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: lv.color + '18', color: lv.color }}>{lv.label}</span></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="sticky bottom-0">
              <tr className="bg-teal-50">
                <td className="bg-teal-50" /><td className="px-2 py-2 font-bold text-teal-900 sticky right-0 bg-teal-50 border-t border-teal-100">متوسط الفصل</td>
                {idx.columns.map((c, ci) => { const a = colAvg(ci); return <td key={c.id} className="text-center font-bold border-t border-teal-100" style={{ color: level(a).color }}>{a == null ? '—' : fmt(a, 0) + '%'}</td> })}
                <td className="border-t border-teal-100" /><td className="text-center font-bold border-t border-teal-100" style={{ color: level(classAvg).color }}>{classAvg == null ? '—' : fmt(classAvg) + '%'}</td><td className="border-t border-teal-100" /><td className="border-t border-teal-100" />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : <Empty icon="🧮" title="لا يوجد طلاب في هذا الفصل" />}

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
