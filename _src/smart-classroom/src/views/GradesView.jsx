import { Ico } from '../components/Icon'
import { defaultGradeTiers, gradeRuleKey, gradeRules, saveGradeRule } from '../lib/quickBalance'
import { useMemo, useState, useEffect, useRef, Fragment } from 'react'
import { insert, update, remove, toast, undo, useStore } from '../lib/store'
import { fmt, level, fmtDate, todayISO, byName, jewel, dn, arN, AR_STUDENT } from '../lib/utils'
import { gradeRows, exportGradesExcel, exportGradesPDF } from '../lib/exporters'
import { saveGrade, saveTypedGrade } from './StudentDrawer'
import CellAttach, { useAttachTick } from '../components/CellAttach'
import { cellAttachments } from '../lib/attach'
import { Btn, Modal, Field, inputCls, Avatar, Empty } from '../components/ui'

const SUGGESTED = ['المشاركة الصفية', 'الواجبات', 'الأنشطة', 'الاختبارات القصيرة', 'التعاون', 'الانضباط', 'التفكير الناقد', 'الحفظ والتلاوة', 'المهام الفردية', 'العمل الجماعي']

const TYPES = [
  ['quiz', 'اختبار قصير', 10], ['hw', 'واجب', 10], ['part', 'مشاركة صفية', 10], ['tf', 'صح وخطأ (✔ / ✘)', 1],
  ['mid', 'اختبار فترة', 20], ['fin', 'اختبار نهائي', 50], ['sum', 'مجموع (من 100)', 100],
]
export const splitCat = (n) => { const i = String(n || '').indexOf('‖'); return i < 0 ? ['', n] : [n.slice(0, i).trim(), n.slice(i + 1).trim()] }
const shortName = (n) => { const w = (n || '').trim().split(/\s+/); return w.length > 2 ? w[0] + ' ' + w[w.length - 1] : w.join(' ') }

const CAT_SUGGEST = { 'سلوك': ['الأدوات', 'التأخر', 'الحضور', 'الانضباط', 'المشاركة'], 'تدريبات': ['تدريب 1', 'تدريب 2', 'تدريب 3', 'تدريب 4'], 'الواجبات': ['واجب 1', 'واجب 2', 'واجب 3', 'واجب 4'], 'الاختبارات القصيرة': ['اختبار 1', 'اختبار 2', 'اختبار 3', 'اختبار 4', 'اختبار 5'] }
const ZMAX = () => (window.innerWidth < 640 ? 1.5 : 2)
const UserIc = ({ s: sz = 18 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
const CheckIc = ({ s: sz = 18 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></svg>
const DocIc = ({ s: sz = 18 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="6" y="3" width="12" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>
const FlagIc = ({ s: sz = 18 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4" /><path d="M5 4h13l-3 4 3 4H5" /></svg>
const PencilIc = ({ s: sz = 11 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline', verticalAlign: '-1px' }}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
const BoltIc = ({ s: sz = 11 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="currentColor" style={{ display: 'inline', verticalAlign: '-1px' }}><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" /></svg>
const BookIc = ({ s: sz = 13 }) => <svg width={sz} height={sz} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline', verticalAlign: '-2px' }}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>

const TICONS = { quiz: <PencilIc s={18} />, hw: <BookIc s={18} />, part: <UserIc />, tf: <CheckIc />, mid: <DocIc />, fin: <FlagIc />, sum: <span className="font-black text-base">Σ</span> }

const CC_KEY = 'sc-colcol'
const ccRead = () => { try { return JSON.parse(localStorage.getItem(CC_KEY) || '{}') } catch { return {} } }
const ccSet = (id, c) => { const m = ccRead(); if (c) m[id] = c; else delete m[id]; localStorage.setItem(CC_KEY, JSON.stringify(m)); window.dispatchEvent(new Event('sc-colcol')) }
const CC_PAL = ['#2563eb', '#0ea5e9', '#06b6d4', '#14b8a6', '#16a34a', '#65a30d', '#ca8a04', '#f59e0b', '#ea7a1a', '#f97316', '#dc2638', '#e11d48', '#ec4899', '#c026d3', '#7c3aed', '#6366f1', '#1e3a8a', '#0f766e', '#475569', '#78350f']
function ColColor({ id }) {
  const [m, setM] = useState(ccRead())
  useEffect(() => { const f = () => setM(ccRead()); window.addEventListener('sc-colcol', f); return () => window.removeEventListener('sc-colcol', f) }, [])
  return (
    <Field label="لون العمود (ترويسة الدرجات)">
      <div className="flex flex-wrap gap-2 items-center">
        {CC_PAL.map((c) => (<button key={c} type="button" aria-label="لون" onClick={() => ccSet(id, c)} className="pressable rounded-full" style={{ width: 30, height: 30, background: c, border: m[id] === c ? '3px solid #0c2a44' : '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,.35)' }} />))}
        <button type="button" onClick={() => ccSet(id, null)} className="pressable rounded-xl px-2.5 py-1 text-xs font-bold" style={{ background: '#e1eef5', color: '#1a5499' }}>تلقائي</button>
      </div>
    </Field>
  )
}
export default function GradesView({ cls, idx, openStudent, gradeIntent, clearIntent, onTask, onLinkTask }) {
  const [sort, setSort] = useState({ key: 'name', dir: 1 })
  const [colModal, setColModal] = useState(null)
  const [undoChip, setUndoChip] = useState(null)
  const [addCat, setAddCat] = useState('')
  const [quick, setQuick] = useState(null)
  const [taskPrompt, setTaskPrompt] = useState(null)
  const [colType, setColType] = useState(null) // column whose input-type chooser is open (double-tap its header)
  const [cellPicker, setCellPicker] = useState(null) // {c, sid, prev, kind, anchor}
  const [gtypes, setGtypes] = useState(() => { try { return JSON.parse(localStorage.getItem('sc-gtypes') || '{}') } catch { return {} } })
  const colTypeOf = (c) => gtypes[c.id] || (c.max_score === 1 ? 'yn' : 'score')
  const setColTypeOf = (id, t) => setGtypes((m) => { const nx = { ...m, [id]: t }; try { localStorage.setItem('sc-gtypes', JSON.stringify(nx)) } catch {} return nx })
  useEffect(() => {
    if (!gradeIntent || gradeIntent.classId !== cls.id) return
    if (gradeIntent.task) {
      const type = gradeIntent.task.description
      let cat = ''
      try { cat = ({ homework: 'الواجبات', practice: 'التدريبات', project: 'المشاريع' })[JSON.parse(type.slice(type.indexOf(':')+1)).type] || '' } catch {}
      setColModal({ draft: true, name: gradeIntent.task.title, cat, max_score: 10, linkTask: gradeIntent.task })
    } else {
      const col = idx.columns.find(c => c.id === gradeIntent.columnId)
      if (col) setQuick(col)
    }
    clearIntent()
  }, [gradeIntent, cls.id, idx.columns, clearIntent])
  const onHeadTap = (c) => setColType(c) // single tap on a column title opens the input-type chooser (sorting lives inside it)
  const pctOf = (c, v) => (v == null ? '' : fmt(Math.round((Number(v) / Math.max(1e-9, Number(c.max_score))) * 1000) / 10))
  const savePct = (c, sid, raw, prev) => { if (raw === '') return saveGrade(c, sid, '', prev); const n = Number(raw); if (!Number.isFinite(n) || n < 0 || n > 100) { toast('النسبة يجب أن تكون من 0 إلى 100', 'error'); return false }; const pp = Math.round(n); const score = Math.round(Math.max(0, Math.min(100, pp)) * Number(c.max_score)) / 100; saveGrade(c, sid, String(score), prev) }
  const [sugOpen, setSugOpen] = useState(false)
  const SUG = { 'سلوك': ['الأدوات', 'الانضباط', 'التأخر', 'الحضور', 'المشاركة', 'النظافة', 'الاحترام', 'التعاون'], 'تدريبات': ['تدريب الدرس', 'تدريب الكتاب', 'تدريب صفي', 'تدريب منزلي'], 'الواجبات': ['واجب اليوم', 'واجب الكتاب', 'واجب إضافي', 'واجب التسميع'], 'الاختبارات القصيرة': ['اختبار قصير ١', 'اختبار قصير ٢', 'اختبار الوحدة', 'اختبار شفهي'], 'الاختبارات': ['اختبار قصير', 'اختبار الوحدة', 'اختبار منتصف الفصل', 'اختبار نهاية الفصل'], 'الدرجات': ['واجب', 'مشاركة', 'اختبار قصير', 'مشروع', 'نشاط'] }
  const sugFor = (v) => SUG[v] || ['المشاركة', 'الواجب', 'النشاط', 'الاختبار', 'التقييم']
  const addSug = (cat, n) => { const have = new Set(idx.columns.map((c) => c.name)); const name = cat ? cat + '‖' + n : n; if (have.has(name)) { setSugOpen(false); return } setColModal({ draft: true, name: n, cat, max_score: 10 }); setSugOpen(false) }
  const [gz, setGzS] = useState(() => { const v = parseFloat(localStorage.getItem('sc-gzoom')); return v >= 0.5 ? Math.min(v, ZMAX()) : 1.08 })
  const gzRef = useRef(gz); gzRef.current = gz
  const setGz = (v) => { v = Math.max(0.5, Math.min(ZMAX(), Math.round(v * 100) / 100)); setGzS(v); localStorage.setItem('sc-gzoom', String(v)) }
  const boxRef = useRef(null), tblRef = useRef(null)
  const fit = () => { const b = boxRef.current, t = tblRef.current; if (!b || !t) return; const natural = t.scrollWidth / gzRef.current; setGz(Math.min(1.6, (b.clientWidth - 4) / natural)) }
  useEffect(() => {
    const el = boxRef.current; if (!el) return
    let d0 = 0, z0 = 1
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    const ts = (e) => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = gzRef.current } }
    const tm = (e) => { if (e.touches.length === 2 && d0) { e.preventDefault(); const v = Math.max(0.5, Math.min(ZMAX(), z0 * dist(e.touches) / d0)); setGzS(v) } }
    const te = (e) => { if (d0 && e.touches.length < 2) { d0 = 0; localStorage.setItem('sc-gzoom', String(gzRef.current)) } }
    const gs = (e) => e.preventDefault()
    el.addEventListener('touchstart', ts, { passive: true }); el.addEventListener('touchmove', tm, { passive: false }); el.addEventListener('touchend', te); el.addEventListener('gesturestart', gs)
    return () => { el.removeEventListener('touchstart', ts); el.removeEventListener('touchmove', tm); el.removeEventListener('touchend', te); el.removeEventListener('gesturestart', gs) }
  }, [idx.students.length])
  const [filter, setFilter] = useState('')
  const [typeMenu, setTypeMenu] = useState(false)
  const [attCell, setAttCell] = useState(null)
  useAttachTick()
  const ckey = 'sc-gcol-' + (cls?.id || '')
  const [collapsed, setCollapsed] = useState(() => { try { return JSON.parse(localStorage.getItem(ckey) || '[]') } catch { return [] } })
  const toggleCat = (n) => setCollapsed((cur) => { const nx = cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]; localStorage.setItem(ckey, JSON.stringify(nx)); return nx })
  const hasCats = idx.columns.some((c) => splitCat(c.name)[0])
  const [view, setViewS] = useState(() => localStorage.getItem('sc-gview-' + cls.id) || '')
  const setView = (v) => { setViewS(v); localStorage.setItem('sc-gview-' + cls.id, v) }
  // rows share the available height equally; only fonts/avatars shrink, the table itself is never scaled
  useEffect(() => {
    const run = () => {
      const b = boxRef.current, tb = tblRef.current; if (!b || !tb) return
      const n = idx.students.length; if (!n) return
      const th = tb.tHead ? tb.tHead.offsetHeight : 0, tf = tb.tFoot ? tb.tFoot.offsetHeight : 0
      const h = Math.floor((b.clientHeight - th - tf - 2) / n)
      setRh(Math.max(34, Math.min(72, h)))
    }
    const id = setTimeout(run, 60), id2 = setTimeout(run, 600)
    window.addEventListener('resize', run)
    return () => { clearTimeout(id); clearTimeout(id2); window.removeEventListener('resize', run) }
  }, [view, idx.columns.length, idx.students.length, hasCats])
  const [rh, setRh] = useState(0)
  // Android/WebView paint glitch: sticky name column + table body stay blank until the first scroll. Nudge the scroller after layout settles so it repaints.
  useEffect(() => {
    const nudge = () => { const b = boxRef.current; if (!b) return; const l = b.scrollLeft; b.scrollLeft = l - 1; b.scrollLeft = l; const t = tblRef.current; if (t) { t.style.visibility = 'hidden'; void t.offsetHeight; t.style.visibility = '' } }
    // iOS first-paint bug: the sticky names column can stay unpainted until something forces a repaint. Keep nudging for the first seconds and on every wake-up event.
    const ids = [30, 120, 250, 450, 700, 1000, 1500, 2200, 3200, 4500, 6500, 9000].map((ms) => setTimeout(() => requestAnimationFrame(nudge), ms))
    const wake = () => requestAnimationFrame(nudge)
    document.addEventListener('visibilitychange', wake); window.addEventListener('pageshow', wake); window.addEventListener('focus', wake); window.addEventListener('orientationchange', wake)
    const b0 = boxRef.current; b0?.addEventListener('touchstart', wake, { passive: true, once: true })
    return () => { ids.forEach(clearTimeout); document.removeEventListener('visibilitychange', wake); window.removeEventListener('pageshow', wake); window.removeEventListener('focus', wake); window.removeEventListener('orientationchange', wake) }
  }, [view, idx.columns.length, idx.students.length, rh])
  // name column: fixed budget (~40% of screen); the font shrinks so the longest full name always fits inside it
  const nameFit = useMemo(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 390
    const budget = Math.max(118, Math.min(300, Math.round(vw * 0.46)))
    let need = 0
    try {
      const c = document.createElement('canvas').getContext('2d'); c.font = '700 15px Cairo, system-ui, sans-serif'
      for (const st of idx.students) need = Math.max(need, c.measureText(dn(st.full_name)).width)
    } catch { need = 0 }
    const room = budget - 20 - 16 - 24 - 8 // padding + row number + avatar + gaps
    const f = need * 1.06 > room && need > 0 ? Math.max(11, 15 * room / need * 0.94) : 15
    return { budget, f: Math.floor(f * 10) / 10 }
  }, [idx.students.length, idx.students.map((x) => x.full_name).join('|')])
  const [catMenu, setCatMenu] = useState(false)
  const [extraCats, setExtraCats] = useState(() => { try { return JSON.parse(localStorage.getItem('sc-gcats-' + cls.id) || '[]') } catch { return [] } })
  const allGroups = useMemo(() => {
    const m = new Map()
    idx.columns.forEach((c, ci) => { const cat = hasCats ? (splitCat(c.name)[0] || 'عام') : ''; if (!m.has(cat)) m.set(cat, []); m.get(cat).push({ c, ci }) })
    return [...m.entries()].map(([name, cols]) => ({ name, cols, shut: !view && hasCats && collapsed.includes(name), sigma: hasCats && (view ? cols.length > 1 : (collapsed.includes(name) || cols.length > 1)), max: cols.reduce((a, x) => a + Number(x.c.max_score), 0) }))
  }, [idx.columns, hasCats, collapsed, view])
  const groups = useMemo(() => (view ? allGroups.filter((g) => g.name === view) : allGroups), [allGroups, view])
  const catSum = (r, g) => g.cols.reduce((a, x) => a + (r.scores[x.ci] == null ? 0 : Number(r.scores[x.ci])), 0)
  const catHas = (r, g) => g.cols.some((x) => r.scores[x.ci] != null)

  const [renId, setRenId] = useState(null)
  const [colPick, setColPick] = useState(null)
  const [listEd, setListEd] = useState(null)
  const [catPick, setCatPick] = useState(null), [catAll, setCatAll] = useState(true)
  const frozenOrder = useRef({ sig: '', ids: [] })
  const rowsData = useMemo(() => {
    let r = gradeRows(idx, [...idx.students].sort(byName))
    if (view) {
      const vc = idx.columns.map((c, i) => [c, i]).filter(([c]) => (splitCat(c.name)[0] || 'عام') === view)
      r = r.map((x) => { let sum = 0, max = 0, any = false; vc.forEach(([c, i]) => { const v = x.scores[i]; if (v != null) { any = true; sum += Number(v); max += Number(c.max_score) } }); return { ...x, sum, max, pct: any && max ? (sum / max) * 100 : null } })
    }
    if (filter) r = r.filter((x) => x.s.full_name.includes(filter))
    const k = sort.key
    const val = (x) => k === 'name' ? x.s.full_name : k === 'sum' ? x.sum : k === 'pct' ? x.pct ?? -1 : k === 'avg' ? x.avg ?? -1 : x.scores[idx.columns.findIndex((c) => c.id === k)] ?? -1
    // freeze row order between sort changes: editing a cell must not make that student jump to the top
    const sig = [sort.key, sort.dir, filter, view, r.length].join('|')
    const fz = frozenOrder.current
    if (fz.sig === sig && fz.ids.length === r.length && r.every((x) => fz.ids.includes(x.s.id))) {
      const pos = new Map(fz.ids.map((id, i) => [id, i]))
      r.sort((a, b) => pos.get(a.s.id) - pos.get(b.s.id))
    } else {
      r.sort((a, b) => { const va = val(a), vb = val(b); return (typeof va === 'string' ? va.localeCompare(vb, 'ar') : va - vb) * sort.dir })
      frozenOrder.current = { sig, ids: r.map((x) => x.s.id) }
    }
    return r
  }, [idx, sort, filter, view])

  const colAvg = (ci) => {
    const c = idx.columns[ci]
    const vals = rowsData.map((r) => r.scores[ci]).filter((v) => v != null)
    return vals.length ? (vals.reduce((a, b) => a + Number(b), 0) / vals.length / c.max_score) * 100 : null
  }
  const pcts = rowsData.map((r) => r.pct).filter((v) => v != null)
  const classAvg = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null

  const PAL = ['#2a7bd2', '#6fb0e6', '#124e8c', '#4f9ae0', '#1a62b4', '#8cc0ee', '#0f3a6e', '#3b82d6']
  const FIXED = { 'سلوك': '#1f6fc5', 'تدريبات': '#3f88d6', 'الواجبات': '#16579f', 'الاختبارات القصيرة': '#5fa4e0', 'الاختبارات': '#0f4480' }
  const [cmap, setCmap] = useState(() => { try { return JSON.parse(localStorage.getItem('sc-gccol2-' + cls.id) || '{}') } catch { return {} } })
  const catColor = (n) => {
    if (!n || n === 'عام') return '#1f6fc5'
    if (cmap[n]) return cmap[n]
    const used = new Set([...Object.values(cmap), ...Object.values(FIXED)])
    const c = FIXED[n] || PAL.find((x) => !used.has(x)) || PAL[Object.keys(cmap).length % PAL.length]
    setTimeout(() => { setCmap((m) => { if (m[n]) return m; const nx = { ...m, [n]: c }; localStorage.setItem('sc-gccol2-' + cls.id, JSON.stringify(nx)); return nx }) }, 0)
    return c
  }
  const darken = (h, f = 0.62) => { const n = parseInt(h.slice(1), 16); const r = Math.round((n >> 16) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f); return `rgb(${r},${g},${b})` }
  const mixW = (h, a) => { const n = parseInt(h.slice(1), 16); const f = (v) => Math.round(255 - (255 - v) * a); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }
  const VIV = ['#2563eb', '#16a34a', '#ea7a1a', '#7c3aed', '#dc2638', '#0891b2', '#c026d3']
  const vivid = typeof document !== 'undefined' && document.body.classList.contains('th-vivid')
  const [ccm, setCcm] = useState(ccRead())
  useEffect(() => { const f = () => setCcm(ccRead()); window.addEventListener('sc-colcol', f); return () => window.removeEventListener('sc-colcol', f) }, [])
  const colHead = (cc, n) => { const k = ccm[cc.id]; return k ? { background: `linear-gradient(${k},${darken(k, 0.8)})`, borderBottom: '3px solid rgba(255,255,255,.85)', borderLeft: '1px solid rgba(255,255,255,.35)' } : catHead(n) }
  const catHead = (n) => { let h = 0; for (const ch of String(n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const c = ccm['cat:' + n] || (vivid ? VIV[h % VIV.length] : catColor(n)); return { background: `linear-gradient(${c},${darken(c, 0.8)})`, borderBottom: '3px solid rgba(255,255,255,.85)', borderLeft: '1px solid rgba(255,255,255,.35)' } }
  const headStyle = { background: '#1f6fc5', borderBottom: '3px solid #8db8f0' }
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
    const cat = splitCat(idx.columns[i].name)[0]
    let j = i + d
    while (j >= 0 && j < idx.columns.length && hasCats && splitCat(idx.columns[j].name)[0] !== cat) j += d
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
    <div className="p-1.5 sm:p-4 flex flex-col gap-2 overflow-hidden w-full max-w-full min-w-0 sc-grades" style={{ height: 'calc(100dvh - var(--hdr-h, 4.2rem) - var(--sc-normal-top-inset, 0px))', overscrollBehavior: 'none', background: '#fff' }}>
      {!idx.columns.length && (
        <div className="glass-pane rounded-2xl p-4" style={{ background: '#1f6fc5' }}>
          <div className="text-sm text-slate-600 mb-2">أضف أعمدة المتابعة التي تحتاجها (بلا حد). اقتراحات سريعة:</div>
          <div className="flex flex-wrap gap-1.5">{SUGGESTED.map((n, i) => <button key={n} onClick={() => setColModal({ draft: true, name: n, max_score: 10 })} className="pressable rounded-full glass-chip border text-xs font-bold px-2.5 py-1">＋ {n}</button>)}</div>
        </div>
      )}

      {idx.students.length ? (<>
        <div className="flex items-center gap-1.5 shrink-0 min-w-0 max-w-full" style={{ color: '#1a5499' }}>
          <div className="flex flex-nowrap gap-1.5 overflow-x-auto scroll-thin flex-1 min-w-0 py-0.5" style={{ WebkitOverflowScrolling: 'touch' }}>
            {[['', 'الكل'], ...[...new Set(['سلوك', 'تدريبات', 'الواجبات', 'الاختبارات القصيرة', ...allGroups.map((g) => g.name), ...extraCats])].filter((n) => n && n !== 'عام').map((n) => [n, n])].map(([n, label]) => (
              <button key={n || 'all'} onClick={() => setView(n)} className="pressable shrink-0 h-9 px-3.5 rounded-full text-sm font-extrabold whitespace-nowrap" style={n === '' ? (view === n ? { background: '#1f6fc5', color: '#fff', border: '2px solid #1f6fc5' } : { background: '#fff', color: '#1a5499', border: '2px solid #b9cbd9' }) : (view === n ? { background: ccm['cat:' + n] || catColor(n), color: '#fff', border: '2px solid ' + (ccm['cat:' + n] || catColor(n)) } : { background: '#fff', color: ccm['cat:' + n] || catColor(n), border: '2px solid ' + (ccm['cat:' + n] || catColor(n)) })}>{n === '' ? <span className="inline-flex items-center gap-1"><BookIc />{label}</span> : label}</button>))}
            <button onClick={() => setListEd({ old: null, name: '', color: CC_PAL[0] })} className="pressable shrink-0 h-9 px-3 rounded-full text-sm font-extrabold" style={{ background: '#e1eef5', color: '#1a5499', border: '2px dashed #1f6fc5' }}><Ico n="plus" /> قائمة</button>
            {view && <button onClick={() => setListEd({ old: view, name: view, color: ccm['cat:' + view] || catColor(view) })} title="تعديل القائمة" aria-label="تعديل القائمة" className="pressable shrink-0 h-9 px-3 rounded-full text-sm font-extrabold" style={{ background: '#fff', color: '#1a5499', border: '2px solid #b9cbd9' }}><Ico n="edit" /> تعديل «{view}»</button>}
          </div>
        </div>
        <div ref={boxRef} onTouchStart={onTS} onTouchEnd={onTE} onTouchCancel={onTE} onScroll={onScr} className="gr-white rounded-2xl overflow-auto scroll-thin flex-1 min-h-0 min-w-0 max-w-full" style={{ overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}>
          <table ref={tblRef} style={{ zoom: 1 }} className="min-w-full text-sm border-separate border-spacing-0">
            <thead className="sticky top-0 z-[20]">
              {hasCats && (
                <tr>
                  <th style={{ ...(view ? catHead(view) : headStyle), borderLeft: '2px solid #d4e2f2', boxShadow: '-4px 0 6px -2px rgba(0,0,0,.25)' }} rowSpan={2} className="sticky right-0 z-20 text-right px-2 text-xs font-bold text-white cursor-pointer select-none min-" onClick={() => setSort({ key: 'name', dir: sort.key === 'name' ? -sort.dir : 1 })}>الطالب{sort.key === 'name' ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>
                  {groups.map((g) => { const span = (g.shut ? 0 : g.cols.length) + (g.sigma ? 1 : 0); return (
                    <th key={g.name} style={{ ...catHead(g.name), borderBottom: '2px solid rgba(255,255,255,.7)' }} colSpan={span} className="px-1 py-1 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer select-none" onClick={() => toggleCat(g.name)} title="طيّ / توسيع"><button type="button" title="لون الفئة" aria-label="لون الفئة" onClick={(e) => { e.stopPropagation(); setCatPick(g) }} className="pressable align-middle ms-1 rounded-full" style={{ width: 14, height: 14, background: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)', border: '2px solid #fff' }} />
                      <span className="inline-flex items-center gap-1">{g.shut ? '◀' : '▼'} {g.name}<span className="text-[10px] font-semibold text-white/80">({g.cols.length})</span></span>
                    </th>) })}
                  <th style={view ? catHead(view) : headStyle} rowSpan={2} className="px-1 w-9"><button onClick={() => setSugOpen(true)} title="إضافة عمود" className="pressable w-8 h-8 rounded-full font-black text-lg leading-none" style={{ background: '#ffffff', color: '#1f6fc5' }}>＋</button></th>
                  <th style={view ? catHead(view) : headStyle} rowSpan={2} className="px-1 text-white text-xs font-bold min-w-[48px] cursor-pointer" onClick={() => setSort({ key: 'sum', dir: sort.key === 'sum' ? -sort.dir : -1 })}>الكل{sort.key === 'sum' ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>
                  <th style={view ? catHead(view) : headStyle} rowSpan={2} className="px-1 text-white text-xs font-bold min-w-[44px] cursor-pointer" onClick={() => setSort({ key: 'pct', dir: sort.key === 'pct' ? -sort.dir : -1 })}>%{sort.key === 'pct' ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>
                  
                </tr>
              )}
              <tr>
                {!hasCats && th('name', 'الطالب', 'text-right sticky right-0 z-20 min-w-[128px] text-xs')}
                {groups.map((g) => (
                  <Fragment key={g.name}>
                    {!g.shut && g.cols.map(({ c, ci }) => (
                      <th key={c.id} data-col={c.id} style={colHead(c, g.name)} className="px-0.5 py-1 font-extrabold text-white min-w-[58px] align-top text-[11px] leading-tight">
                        {renId === c.id ? (
                          <input autoFocus defaultValue={splitCat(c.name)[1]} onClick={(e) => e.stopPropagation()} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.dataset.cancel = '1'; e.currentTarget.blur() } }} onBlur={(e) => { const v = e.target.value.trim().replace(/‖/g, ''); setRenId(null); if (e.target.dataset.cancel || !v || v === splitCat(c.name)[1]) return; const cat = splitCat(c.name)[0]; update('sc_grade_columns', c.id, { name: (cat ? cat + '‖' : '') + v }); toast('تم تغيير اسم العمود', 'success') }} className="w-full rounded-md px-1 py-0.5 text-center text-[11px] font-extrabold text-slate-800" style={{ background: '#fff', minWidth: 54 }} />
                        ) : (
                          <div className="cursor-pointer hover:text-blue-200 break-words" style={{ overflowWrap: 'anywhere' }} onClick={() => onHeadTap(c)}>{splitCat(c.name)[1]}{sort.key === c.id ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}
                            <span className="inline-flex gap-1 align-middle ms-1" data-ondark>
                              <button type="button" title="تعديل اسم العمود" aria-label="تعديل اسم العمود" onClick={(e) => { e.stopPropagation(); setRenId(c.id) }} className="pressable rounded-full grid place-items-center" style={{ width: 16, height: 16, background: 'rgba(255,255,255,.9)', color: '#1a5499' }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg></button>
                            </span>
                          </div>
                        )}
                        <div className="flex justify-center items-center gap-1.5 text-[11px] text-white/85 font-semibold whitespace-nowrap">
                          <button onClick={() => moveCol(ci, 1)} aria-label="نقل العمود يسارًا" className="hover:text-blue-200 px-0.5">›</button>
                          <button onClick={() => setColType(c)} className="hover:text-blue-200">{colTypeOf(c) === 'pct' ? '٪' : `من ${fmt(c.max_score)}`} <PencilIc /></button>
                          <button onClick={() => setColType(c)} title="تعبئة العمود كله" aria-label="تعبئة العمود كله" className="hover:text-blue-200 px-0.5"><BoltIc /></button>
                          <button onClick={() => moveCol(ci, -1)} aria-label="نقل العمود يمينًا" className="hover:text-blue-200 px-0.5">‹</button>
                        </div>
                      </th>
                    ))}
                    {g.sigma && <th style={{ ...catHead(g.name) }} className="px-1 text-white text-[11px] font-extrabold min-w-[46px]">Σ<div className="text-[10px] font-semibold text-white/85">من {fmt(g.max)}</div></th>}
                  </Fragment>
                ))}
                {!hasCats && <><th style={view ? catHead(view) : headStyle} rowSpan={2} className="px-1 w-9"><button onClick={() => setSugOpen(true)} title="إضافة عمود" className="pressable w-8 h-8 rounded-full font-black text-lg leading-none" style={{ background: '#ffffff', color: '#1f6fc5' }}>＋</button></th>{th('sum', 'الكل', 'text-xs min-w-[48px]')}{th('pct', '%', 'text-xs min-w-[44px]')}</>}
              </tr>
            </thead>
            <tbody>
              {rowsData.map((r, ri) => {
                const lv = level(r.pct)
                return (
                  <tr key={r.s.id} data-stu={r.s.id} style={rh ? { height: rh } : undefined}>
                                        <td className="px-2 py-0.5 border-t border-slate-100 sticky right-0 z-[15] name-cell min-w-[120px]" style={{ width: nameFit.budget, minWidth: nameFit.budget, maxWidth: nameFit.budget, paddingInlineEnd: 10, paddingInlineStart: 10, boxShadow: '-4px 0 6px -2px rgba(15,46,56,.18)', borderLeft: '2px solid #d4e2f2', '--ncol': view ? mixW(catColor(view), 0.16) : undefined }}>
                      <div className="flex items-center gap-1"><button title={r.s.full_name} className="flex items-center gap-1 hover:text-brand-700 text-start w-full min-w-0 overflow-hidden" onClick={() => openStudent(r.s.id)}><span className="text-[10px] text-slate-400 w-4 text-center shrink-0">{ri + 1}</span><Avatar student={r.s} size={rh ? Math.max(14, Math.min(30, rh - 8)) : 24} /><span className="font-bold leading-tight truncate" style={{ fontSize: Math.min(nameFit.f, rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15) }}>{dn(r.s.full_name)}</span></button></div>
                    </td>
                    {groups.map((g) => (<Fragment key={g.name}>{!g.shut && g.cols.map(({ c, ci }) => (
                      <td key={c.id} data-col={c.id} style={{ background: ccm[c.id] ? `linear-gradient(180deg,${mixW(ccm[c.id], 0.34)},${mixW(ccm[c.id], 0.2)})` : catColor(g.name) + '14' }} className="px-0.5 py-0.5 border-t border-slate-100 text-center">
                        <div className="relative inline-block">{(() => { const it = colTypeOf(c), v0 = r.scores[ci], mx = Number(c.max_score), full = v0 != null && Number(v0) >= mx - 1e-9, zero = v0 != null && !full && Number(v0) === 0, ch = rh ? Math.max(16, Math.min(34, rh - 6)) : 32, cf = rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15; const half = (x) => Math.round(x * 2) / 2;
                          const pw = it === 'done' ? ['منجز', 'غير منجز'] : ['حاضر', 'غائب'], LV = [['ممتاز', 1], ['جيد', .75], ['مقبول', .5], ['ضعيف', .25]], LC = ['border-emerald-300 bg-emerald-50 text-emerald-600', 'border-sky-300 bg-sky-50 text-sky-600', 'border-amber-300 bg-amber-50 text-amber-700', 'border-red-300 bg-red-50 text-red-600'];
                          const curL = v0 == null ? -1 : LV.findIndex((x) => Math.abs(x[1] * mx - Number(v0)) <= 0.25), nxL = v0 == null || curL < 0 ? 0 : curL + 1;
                          const EMO = ['😀', '🙂', '😐', '🙁'], EF = [1, .75, .5, .25], curE = v0 == null ? -1 : EF.findIndex((f2) => Math.abs(f2 * mx - Number(v0)) <= 0.25), nxE = v0 == null || curE < 0 ? 0 : curE + 1;
                          const sv = v0 == null ? 0 : Math.round((Number(v0) / mx) * 5), ok5 = v0 != null && sv >= 1 && sv <= 5 && Math.abs((sv / 5) * mx - Number(v0)) <= 0.26, nv5 = v0 == null || !ok5 ? 1 : sv >= 5 ? 0 : sv + 1;
                          return it === 'yn' ? (
                          <button key={c.id + ':yn:' + v0} onClick={() => saveGrade(c, r.s.id, v0 == null ? String(c.max_score) : full ? '0' : zero ? '' : String(c.max_score), v0)} style={{ height: rh ? Math.max(16, Math.min(34, rh - 6)) : 32, fontSize: v0 != null && !full && !zero ? Math.max(9, (rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15) - 2) : rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15 }} className={`pressable w-9 sm:w-12 rounded-lg border font-black ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : full ? 'border-emerald-300 bg-emerald-50 text-emerald-600' : zero ? 'border-red-300 bg-red-50 text-red-600' : 'border-amber-300 bg-amber-50 text-amber-700'}`}>{v0 == null ? '·' : full ? '✔' : zero ? '✘' : fmt(Number(v0))}</button>
                        ) : it === 'done' || it === 'att' ? (
                          <button key={c.id + ':' + it + ':' + v0} onClick={() => saveGrade(c, r.s.id, v0 == null ? String(mx) : full ? '0' : zero ? '' : String(mx), v0)} style={{ height: ch, fontSize: 9 }} className={`pressable w-14 sm:w-16 rounded-lg border font-black ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : full ? 'border-emerald-300 bg-emerald-50 text-emerald-600' : zero ? 'border-red-300 bg-red-50 text-red-600' : 'border-amber-300 bg-amber-50 text-amber-700'}`}>{v0 == null ? '·' : full ? pw[0] : zero ? pw[1] : fmt(Number(v0))}</button>
                        ) : it === 'lvl' ? (
                          <button key={c.id + ':lvl:' + v0} onClick={() => saveGrade(c, r.s.id, nxL > 3 ? '' : String(half(LV[nxL][1] * mx)), v0)} style={{ height: ch, fontSize: 9 }} className={`pressable w-11 sm:w-14 rounded-lg border font-black ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : curL < 0 ? 'border-amber-300 bg-amber-50 text-amber-700' : LC[curL]}`}>{v0 == null ? '·' : curL < 0 ? fmt(Number(v0)) : LV[curL][0]}</button>
                        ) : it === 's5' ? (
                          <button key={c.id + ':s5:' + v0} onClick={() => saveGrade(c, r.s.id, nv5 === 0 ? '' : String(half((nv5 / 5) * mx)), v0)} style={{ height: ch, fontSize: cf }} className={`pressable w-9 sm:w-12 rounded-lg border font-black ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : !ok5 ? 'border-amber-300 bg-amber-50 text-amber-700' : sv <= 2 ? 'border-red-300 bg-red-50 text-red-600' : sv === 3 ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-emerald-300 bg-emerald-50 text-emerald-600'}`}>{v0 == null ? '·' : ok5 ? String(sv) : fmt(Number(v0))}</button>
                        ) : it === 'gn' ? (
                          <button key={c.id + ':gn:' + v0} onClick={() => saveGrade(c, r.s.id, v0 == null ? String(mx) : full ? '0' : zero ? '' : String(mx), v0)} style={{ height: ch, fontSize: cf }} className={`pressable w-9 sm:w-12 rounded-lg border font-black ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : full ? 'border-emerald-500 bg-emerald-500 text-white' : zero ? 'border-red-500 bg-red-500 text-white' : 'border-amber-300 bg-amber-50 text-amber-700'}`}>{v0 == null ? '·' : full ? '✔' : zero ? '✘' : fmt(Number(v0))}</button>
                        ) : it === 'emo' ? (
                          <button key={c.id + ':emo:' + v0} onClick={() => saveGrade(c, r.s.id, nxE > 3 ? '' : String(half(EF[nxE] * mx)), v0)} style={{ height: ch, fontSize: 15 }} className={`pressable w-9 sm:w-12 rounded-lg border ${v0 == null ? 'border-slate-200 bg-slate-50 text-slate-300' : curE < 0 ? 'border-amber-300 bg-amber-50 text-amber-700 font-black text-[11px]' : 'border-slate-200 bg-white'}`}>{v0 == null ? '·' : curE < 0 ? fmt(Number(v0)) : EMO[curE]}</button>
                        ) : it === 'pct' ? (<div key={c.id + ':pctw:' + v0} className="inline-flex items-center gap-0.5" data-grade-stepper>
                          <button type="button" aria-label="قائمة درجات العمود" className="pressable w-6 h-7 rounded-md bg-white border border-slate-300 text-brand-800 font-black" onClick={(e) => { e.stopPropagation(); setCellPicker({ c, sid: r.s.id, prev: v0, kind: 'pct', anchor: e.currentTarget.getBoundingClientRect() }) }}>▾</button>
                          <button type="button" aria-label="إنقاص الدرجة" tabIndex={-1} className="pressable w-6 h-7 rounded-md bg-slate-100 text-slate-700 font-black" onClick={() => { const nv = Math.max(0, (v0 == null ? 0 : Math.round(Number(v0) / c.max_score * 100) - 1)); savePct(c, r.s.id, String(nv), v0) }}>−</button>
                          <input type="number" min="0" max="100" step="1" data-r={ri} data-c={ci} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click() } else onKey(e) }}
                          style={{ height: rh ? Math.max(16, Math.min(34, rh - 6)) : 32, fontSize: rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15 }} className={`no-spin w-9 sm:w-12 text-center rounded-lg border px-0 py-0 font-bold focus:outline-none focus:ring-2 focus:ring-brand-300 ${v0 != null && v0 / c.max_score < 0.6 ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-300 bg-white focus:bg-white'}`}
                          defaultValue={pctOf(c, v0)} key={c.id + ':pct:' + v0} placeholder="٪"
                          readOnly inputMode="none" aria-label="قائمة درجات العمود" aria-haspopup="listbox"
                          onClick={(e) => { e.stopPropagation(); setCellPicker({ c, sid: r.s.id, prev: v0, kind: 'pct', anchor: e.currentTarget.getBoundingClientRect() }) }} />
                          <button type="button" aria-label="زيادة الدرجة" tabIndex={-1} className="pressable w-6 h-7 rounded-md bg-brand-50 text-brand-800 font-black" onClick={() => { const nv = Math.min(100, (v0 == null ? 0 : Math.round(Number(v0) / c.max_score * 100)) + 1); savePct(c, r.s.id, String(nv), v0) }}>+</button></div>
                        ) : (<div key={c.id + ':scorew:' + v0} className="inline-flex items-center gap-0.5" data-grade-stepper>
                          <button type="button" aria-label="قائمة درجات العمود" className="pressable w-6 h-7 rounded-md bg-white border border-slate-300 text-brand-800 font-black" onClick={(e) => { e.stopPropagation(); setCellPicker({ c, sid: r.s.id, prev: v0, kind: 'score', anchor: e.currentTarget.getBoundingClientRect() }) }}>▾</button>
                          <button type="button" aria-label="إنقاص الدرجة" tabIndex={-1} className="pressable w-6 h-7 rounded-md bg-slate-100 text-slate-700 font-black" onClick={() => { const nv = Math.max(0, Math.round(((v0 == null ? 0 : Number(v0)) - 0.5) * 2) / 2); saveTypedGrade(c, r.s.id, String(nv), v0) }}>−</button>
                          <input type="number" min="0" max={c.max_score} step="0.5" data-r={ri} data-c={ci} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click() } else onKey(e) }}
                          style={{ height: rh ? Math.max(16, Math.min(34, rh - 6)) : 32, fontSize: rh ? Math.max(14, Math.min(17, rh * 0.4)) : 15 }} className={`no-spin w-9 sm:w-12 text-center rounded-lg border px-0 py-0 font-bold focus:outline-none focus:ring-2 focus:ring-brand-300 ${v0 != null && v0 / c.max_score < 0.6 ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-300 bg-white focus:bg-white'}`}
                          defaultValue={v0 ?? ''} key={c.id + ':score:' + v0}
                          readOnly inputMode="none" aria-label="قائمة درجات العمود" aria-haspopup="listbox"
                          onClick={(e) => { e.stopPropagation(); setCellPicker({ c, sid: r.s.id, prev: v0, kind: 'score', anchor: e.currentTarget.getBoundingClientRect() }) }} />
                          <button type="button" aria-label="زيادة الدرجة" tabIndex={-1} className="pressable w-6 h-7 rounded-md bg-brand-50 text-brand-800 font-black" onClick={() => { const nv = Math.min(Number(c.max_score), Math.round(((v0 == null ? 0 : Number(v0)) + 0.5) * 2) / 2); saveTypedGrade(c, r.s.id, String(nv), v0) }}>+</button></div>) })()}
                        {(() => { const n = cellAttachments(c.id, r.s.id).length; return <button onClick={() => setAttCell({ col: c, stu: r.s })} title="مرفقات" aria-label={n ? `المرفقات (${n})` : "مرفقات"} className={`absolute top-0 -left-1 inline-flex items-center gap-px leading-none rounded-full text-[10px] z-[1] ${n ? 'bg-amber-400 text-amber-950 px-1 py-px font-black shadow' : 'bg-white/90 border border-slate-200 px-px opacity-70 ' + (r.scores[ci] == null ? 'hidden' : '')}`}><Ico n="clip" size="1em" />{n > 0 && <span>{n}</span>}</button> })()}</div>
                      </td>
                    ))}
                    {g.sigma && <td className="px-1 border-t border-slate-100 text-center font-extrabold text-xs" style={{ background: 'rgba(14,116,144,.08)' }}>{catHas(r, g) ? fmt(catSum(r, g)) : '·'}</td>}</Fragment>))}
                    <td className="border-t border-slate-100" />
                    <td style={view ? { background: mixW(catColor(view), 0.1) } : undefined} className="px-1 py-0.5 border-t border-slate-100 text-center font-semibold whitespace-nowrap text-xs sm:text-sm">{fmt(r.sum)}<span className="text-slate-400 font-normal text-[10px] hidden sm:inline"> / {fmt(r.max)}</span></td>
                    <td style={view ? { background: mixW(catColor(view), 0.1) } : undefined} className="px-1 py-0.5 border-t border-slate-100 text-center font-bold text-xs sm:text-sm" ><span className="pct-pill" style={r.pct == null ? undefined : { background: lv.color }}>{r.pct == null ? '—' : fmt(r.pct) + '%'}</span></td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot className="sticky bottom-0 z-[20]">
              <tr className="avg-row">
                <td className="px-1 py-1.5 text-xs font-bold text-white sticky right-0 z-[15] border-t border-white/30">متوسط الفصل</td>
                {groups.map((g) => (
                  <Fragment key={g.name}>
                    {!g.shut && g.cols.map(({ c, ci }) => { const a = colAvg(ci); return <td key={c.id} className="text-center font-bold border-t border-brand-100" ><span className="pct-pill" style={a == null ? undefined : { background: level(a).color }}>{a == null ? '—' : fmt(a, 0) + '%'}</span></td> })}
                    {g.sigma && <td className="border-t border-brand-100" />}
                  </Fragment>
                ))}
                <td className="border-t border-brand-100" /><td className="border-t border-brand-100" /><td className="text-center font-bold border-t border-brand-100 text-xs" ><span className="pct-pill" style={classAvg == null ? undefined : { background: level(classAvg).color }}>{classAvg == null ? '—' : fmt(classAvg, 0) + '%'}</span></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </>) : <Empty icon={<Ico n="table" size="2.5rem" />} title="لا يوجد طلاب في هذا الفصل"><button onClick={() => window.dispatchEvent(new Event('sc-add-students'))} className="rounded-xl bg-brand-700 text-white font-bold px-5 py-3">＋ إضافة طلاب</button></Empty>}

      {catPick && <Modal open onClose={() => setCatPick(null)} title={`لون الفئة «${catPick.name}»`} footer={<Btn onClick={() => setCatPick(null)}>تم</Btn>}>
        <div className="flex gap-2 mb-3">
          {[[false, 'المربع فقط'], [true, 'المربع وكل الأعمدة تحته']].map(([v, t]) => <button key={t} type="button" onClick={() => setCatAll(v)} className="pressable flex-1 rounded-xl px-2 py-2 text-sm font-bold" style={{ background: catAll === v ? '#1f6fc5' : '#e1eef5', color: catAll === v ? '#fff' : '#1a5499' }}>{t}</button>)}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {CC_PAL.map((c) => (<button key={c} type="button" aria-label="لون" onClick={() => { ccSet('cat:' + catPick.name, c); if (catAll) catPick.cols.forEach((x) => ccSet(x.c.id, c)) }} className="pressable rounded-full" style={{ width: 30, height: 30, background: c, border: ccm['cat:' + catPick.name] === c ? '3px solid #0c2a44' : '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,.35)' }} />))}
          <button type="button" onClick={() => { ccSet('cat:' + catPick.name, null); if (catAll) catPick.cols.forEach((x) => ccSet(x.c.id, null)) }} className="pressable rounded-xl px-2.5 py-1 text-xs font-bold" style={{ background: '#e1eef5', color: '#1a5499' }}>تلقائي</button>
        </div>
      </Modal>}
      {listEd && (() => {
        const isNew = listEd.old == null, g0 = allGroups.find((g) => g.name === listEd.old), hasCols = !!(g0 && g0.cols.length), isExtra = extraCats.includes(listEd.old)
        const save = () => {
          const n = (listEd.name || '').trim().replace(/‖/g, ''); if (!n) return
          let l = [...extraCats]
          if (isNew) { l = [...new Set([...l, n])] } else if (n !== listEd.old && !hasCols) { l = l.map((x) => (x === listEd.old ? n : x)); ccSet('cat:' + listEd.old, null) }
          const fin = isNew || (n !== listEd.old && !hasCols) ? n : listEd.old
          setExtraCats(l); localStorage.setItem('sc-gcats-' + cls.id, JSON.stringify(l)); ccSet('cat:' + fin, listEd.color); setView(fin); setListEd(null)
        }
        const del = () => { if (!confirm('حذف القائمة؟ (الأعمدة داخلها لا تُحذف)')) return; const l = extraCats.filter((x) => x !== listEd.old); setExtraCats(l); localStorage.setItem('sc-gcats-' + cls.id, JSON.stringify(l)); ccSet('cat:' + listEd.old, null); setView(''); setListEd(null) }
        return <Modal open onClose={() => setListEd(null)} title={isNew ? 'قائمة جديدة' : `تعديل القائمة «${listEd.old}»`} footer={<div className="flex gap-2"><Btn onClick={save}>حفظ</Btn>{!isNew && isExtra && !hasCols && <Btn onClick={del}>حذف</Btn>}</div>}>
          <Field label="اسم القائمة"><input autoFocus disabled={!isNew && hasCols} className={inputCls} value={listEd.name} onChange={(e) => setListEd({ ...listEd, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') save() }} /></Field>
          {!isNew && hasCols && <div className="text-xs text-slate-500 mb-2">الاسم ثابت لأن فيها أعمدة، ويمكن تغيير اللون.</div>}
          <Field label="لون القائمة"><div className="flex flex-wrap gap-2 items-center">{CC_PAL.map((c) => (<button key={c} type="button" aria-label="لون" onClick={() => setListEd({ ...listEd, color: c })} className="pressable rounded-full" style={{ width: 30, height: 30, background: c, border: listEd.color === c ? '3px solid #0c2a44' : '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,.35)' }} />))}</div></Field>
        </Modal>
      })()}
      {colPick && <Modal open onClose={() => setColPick(null)} title={`لون العمود «${splitCat(colPick.name)[1]}»`} footer={<Btn onClick={() => setColPick(null)}>تم</Btn>}><ColColor id={colPick.id} /></Modal>}
      {cellPicker && <GradeValuePicker key={cellPicker.c.id + cellPicker.sid} c={cellPicker.c} kind={cellPicker.kind} anchor={cellPicker.anchor} onPick={(v) => { const { c, sid, prev, kind } = cellPicker; setCellPicker(null); if (kind === 'pct') savePct(c, sid, v, prev); else saveTypedGrade(c, sid, v, prev) }} onClose={() => setCellPicker(null)} />}
      {colType && <ColumnSheet onQuick={() => { setQuick(colType); setColType(null) }} c={colType} ci={idx.columns.findIndex((x) => x.id === colType.id)} rowsData={rowsData} cur={colTypeOf(colType)} onType={(v) => setColTypeOf(colType.id, v)} onSort={(dir) => { setSort({ key: colType.id, dir }); setColType(null) }} onClose={() => setColType(null)} setUndoChip={setUndoChip} cls={cls} cats={[...allGroups.map((g) => g.name), ...extraCats, 'سلوك', 'تدريبات', 'الواجبات', 'الاختبارات القصيرة'].filter((n) => n && n !== 'عام')} />}
      <Modal open={sugOpen} onClose={() => setSugOpen(false)} title={'＋ عمود' + (view ? ' في ' + view : '')}>
        <div className="flex flex-wrap gap-2 pb-2">{sugFor(view).map((n) => <button key={n} onClick={() => addSug(view, n)} className="pressable rounded-full border-2 border-brand-200 bg-brand-50 text-brand-900 font-bold text-sm px-3.5 py-2">＋ {n}</button>)}</div>
        {view && <div className="py-2 border-t border-slate-100"><div className="text-xs font-bold text-slate-500 mb-1.5">لون «{view}»</div><div className="flex flex-wrap gap-2">{CC_PAL.map((c) => <button key={c} onClick={() => { const nx = { ...cmap, [view]: c }; setCmap(nx); localStorage.setItem('sc-gccol2-' + cls.id, JSON.stringify(nx)); ccSet('cat:' + view, c) }} className="w-9 h-9 rounded-full pressable" style={{ background: c, border: (ccm['cat:' + view] || catColor(view)) === c ? '4px solid #0f172a' : '3px solid #fff', boxShadow: '0 0 0 1px #cbd5e1' }} />)}</div></div>}
        <button className="w-full flex items-center gap-3 py-3 text-start border-t border-slate-100" onClick={() => { setSugOpen(false); setAddCat(view); setColModal('new') }}><span className="w-9 grid place-items-center" style={{ color: '#1f6fc5' }}><PencilIc s={18} /></span><span className="flex-1 font-bold">عمود مخصص</span></button>
      </Modal>
      <Modal open={typeMenu} onClose={() => setTypeMenu(false)} title="＋ إضافة عمود">
        <div className="divide-y divide-slate-100 -my-2">
          {TYPES.map(([ic, name, max]) => (
            <button key={name} className="w-full flex items-center gap-3 py-3 text-start" onClick={() => { setColModal({ draft: true, name: name.replace(' (✔ / ✘)', '').replace(' (من 100)', ''), max_score: max }); setTypeMenu(false) }}>
              <span className="w-9 grid place-items-center" style={{ color: '#1f6fc5' }}>{TICONS[ic]}</span><span className="flex-1 font-semibold">{name}</span><span className="text-xs text-slate-400">{max === 1 ? 'اضغط للتبديل' : 'من ' + max}</span>
            </button>))}
          <button className="w-full flex items-center gap-3 py-3 text-start" onClick={() => { setTypeMenu(false); setColModal('new') }}><span className="w-9 grid place-items-center" style={{ color: '#1f6fc5' }}><PencilIc s={18} /></span><span className="flex-1 font-semibold">عمود مخصص (اسم ودرجة من اختيارك)</span></button>
          <div className="text-xs text-slate-500 py-2">المجموع والنسبة المئوية والمتوسط تُحسب تلقائيًا في آخر الجدول.</div>
        </div>
      </Modal>
      {attCell && <CellAttach cell={attCell} onClose={() => setAttCell(null)} />}

      {undoChip && <div className="sc-grade-undo fixed bottom-4 inset-x-4 z-[80] flex justify-center no-print"><button onClick={() => { undo(); setUndoChip(null) }} className="glossy pressable rounded-full px-5 py-3 text-white font-bold shadow-xl" style={{ background: '#1f6fc5' }}><Ico n="undo" /> تراجع · {undoChip}</button></div>}

      {quick && <section className="fixed inset-0 z-[89] bg-white overflow-auto p-4 sm:p-8" aria-label="إدخال سريع" dir="rtl"><div className="max-w-3xl mx-auto">
        <div className="sticky top-0 bg-white border-b mb-4 py-3 flex justify-between gap-2"><h2 className="text-xl font-extrabold text-brand-900">إدخال سريع: {splitCat(quick.name)[1]} (من {quick.max_score})</h2><Btn onClick={()=>setQuick(null)}>إغلاق</Btn></div>
        {idx.students.map(s=>{const score=idx.grades.get(s.id)?.get(quick.id)?.score;return <label key={s.id} className="flex items-center justify-between gap-3 border-b py-2 font-bold">{s.full_name}<input type="number" className="text-xl border rounded-lg py-2 px-3 w-28" inputMode="decimal" aria-label={'درجة '+s.full_name} defaultValue={score??''} onBlur={e=>{const raw=e.target.value;if(raw!==''&&(!Number.isFinite(+raw)||+raw<0||+raw>+quick.max_score)){toast(`الدرجة يجب أن تكون من 0 إلى ${quick.max_score}`, 'error');e.target.value=score??'';return}saveGrade(quick,s.id,raw,score)}} onKeyDown={e=>{if(e.key==='Enter'){e.currentTarget.blur()}}}/></label>})}
      </div></section>}
      {taskPrompt && <Modal open title="ربط العمود بمهمة؟" onClose={() => setTaskPrompt(null)} footer={<><Btn onClick={() => setTaskPrompt(null)}>ليس الآن</Btn><Btn variant="primary" onClick={() => { onTask?.(cls, taskPrompt.c, taskPrompt.type); setTaskPrompt(null) }}>إنشاء مهمة مرتبطة</Btn></>}>العمود محفوظ. يمكنك إنشاء مهمة مرتبطة به، أو استخدامه وحده.</Modal>}
      <ColumnModal onNewColumn={(c, v) => { if (!onTask) return; if (v?.linkTask) { onLinkTask?.(c, v.linkTask); return } const category = (c.name.split('‖')[0] || ''); const type = /واجب/.test(category) ? 'homework' : /تدريب/.test(category) ? 'practice' : /مشروع|مشاريع/.test(category) ? 'project' : null; if (type) setTaskPrompt({ c, type }) }} defaultCat={addCat || view} value={colModal} onClose={() => { setColModal(null); setAddCat('') }} cls={cls} count={idx.columns.length} cats={[...allGroups.map((g) => g.name), ...extraCats, 'سلوك', 'تدريبات', 'الواجبات', 'الاختبارات القصيرة'].filter((n) => n && n !== 'عام')} />
    </div>
  )
}

function RuleFields({ rule, onChange }) {
  const tiers = rule?.tiers || defaultGradeTiers
  return <fieldset className="border border-blue-200 rounded-xl p-3 space-y-2">
    <legend className="font-bold text-blue-900 px-1">تحويل الدرجات إلى رصيد</legend>
    <label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={!!rule?.enabled} onChange={e => onChange({ enabled: e.target.checked, tiers })} />يتحول إلى رصيد</label>
    {rule?.enabled ? <>
      <p className="text-xs text-slate-600">تُحسب أعلى نسبة بلغها الطالب. عند تعديل الدرجة تتغيّر مساهمة العمود، ولا تتكرر. إيقاف التحويل يلغي مساهمة العمود فقط.</p>
      {tiers.map((row, i) => <div className="flex items-end gap-2" key={i}>
        <label className="flex-1 text-xs">من نسبة ٪<input aria-label={'نسبة ' + (i + 1)} type="number" min="0" max="100" value={row.pct} className={inputCls} onChange={e => onChange({ ...rule, tiers: tiers.map((r, j) => j === i ? { ...r, pct: e.target.value } : r) })} /></label>
        <label className="flex-1 text-xs">إلى رصيد<input aria-label={'رصيد ' + (i + 1)} type="number" min="0" max="9999" value={row.points} className={inputCls} onChange={e => onChange({ ...rule, tiers: tiers.map((r, j) => j === i ? { ...r, points: e.target.value } : r) })} /></label>
        <button type="button" disabled={tiers.length < 2} aria-label={'حذف مستوى ' + (i + 1)} className="p-2 font-bold text-rose-800 disabled:opacity-40" onClick={() => onChange({ ...rule, tiers: tiers.filter((_, j) => j !== i) })}>✕</button>
      </div>)}
      <button type="button" disabled={tiers.length >= 10} className="text-blue-800 text-sm font-bold disabled:opacity-40" onClick={() => onChange({ ...rule, tiers: [...tiers, { pct: '', points: '' }] })}>+ مستوى جديد</button>
    </> : <p className="text-xs text-slate-600">درجات فقط، بدون رصيد.</p>}
  </fieldset>
}
function cleanRule(rule) {
  if (!rule) return null
  if (!rule.enabled) return { enabled: false, tiers: defaultGradeTiers }
  const seen = new Set()
  const tiers = rule.tiers.map(({ pct, points }) => {
    const p = Number(pct), n = Number(points)
    if (pct === '' || points === '' || !Number.isFinite(p) || p < 0 || p > 100 || seen.has(p) || !Number.isInteger(n) || n < 0 || n > 9999) throw new Error('invalid tiers')
    seen.add(p); return { pct: p, points: n }
  })
  return { enabled: true, tiers }
}
function GradeValuePicker({ c, kind, anchor, onPick, onClose }) {
  const max = kind === 'pct' ? 100 : Number(c.max_score), step = kind === 'pct' ? 1 : 0.5
  const values = []
  for (let v = 0; v <= max + 1e-9; v += step) values.push(Math.round(v * 10) / 10)
  if (Number.isFinite(max) && max > 0 && values.at(-1) !== max) values.push(max)
  const top = Math.max(8, anchor.top - 320), left = Math.max(8, Math.min(innerWidth - 172, anchor.left - 60))
  return <div className="fixed inset-0 z-[120]" style={{ background: 'rgba(15,23,42,.25)' }} onClick={onClose}>
    <div role="listbox" aria-label="درجات العمود" onClick={(e) => e.stopPropagation()} className="absolute grid grid-cols-5 gap-1 overflow-y-auto rounded-2xl border-2 border-brand-700 bg-white p-2 shadow-2xl" style={{ top, left, maxHeight: 320, width: 164 }} dir="rtl">
      <button type="button" className="col-span-5 rounded-lg bg-slate-100 py-1.5 text-xs font-bold text-slate-700" onClick={() => onPick('')}>مسح الخانة</button>
      {values.map((v) => <button key={v} type="button" role="option" className="rounded-lg border border-slate-200 py-1.5 text-sm font-extrabold text-slate-800 hover:bg-brand-50" onClick={() => onPick(String(v))}>{fmt(v)}</button>)}
    </div>
  </div>
}

function useRuleEditor(cls) {
  const {user, demo} = useStore(), key = gradeRuleKey(user?.id, cls.id, demo)
  return { read: id => gradeRules(key, demo)[id], save: (id, rule) => saveGradeRule(key, demo, id, rule) }
}

function ColumnModal({ value, onClose, cls, count, cats = [], defaultCat = '', onNewColumn }) {
  const isNew = value === 'new' || value?.draft
  const ruleEditor = useRuleEditor(cls)
  const [f, setF] = useState(null)
  if (!value) { if (f) setF(null); return null }
  const cur = f || (isNew ? { cat: value.cat ?? defaultCat, name: value.name || '', max_score: value.max_score || 10, taken_on: todayISO() } : { cat: splitCat(value.name)[0], name: splitCat(value.name)[1], max_score: value.max_score, taken_on: value.taken_on, rule: ruleEditor.read(value.id) })
  const save = async () => {
    if (!cur.name.trim() || !(+cur.max_score > 0)) return
    const v = { name: (cur.cat?.trim() ? cur.cat.trim().replace(/‖/g, '') + '‖' : '') + cur.name.trim().replace(/‖/g, ''), max_score: +cur.max_score, taken_on: cur.taken_on || todayISO() }
    let rule
    try { rule = cleanRule(cur.rule) } catch { toast('تحقق من النسب والنقاط، ولا تكرر النسبة.', 'error'); return }
    const col = isNew ? insert('sc_grade_columns', { ...v, classroom_id: cls.id, sort: count }) : value
    try { if (rule) await ruleEditor.save(col.id, rule) } catch { toast('تعذّر حفظ تحويل الرصيد. تحقق من الاتصال ثم جرّب من تعديل العمود.', 'error'); if (isNew) { setF(null); onClose() }; return }
    if (!isNew) update('sc_grade_columns', value.id, v)
    setF(null); onClose(); if (isNew && col) onNewColumn?.(col, value)
  }
  return (
    <Modal open onClose={() => { setF(null); onClose() }} title={isNew ? 'عمود تقييم جديد' : 'تعديل عمود التقييم'}
      footer={<>{!isNew && <Btn variant="danger" className="ml-auto" onClick={() => { if (confirm(`حذف العمود «${value.name}» وكل درجاته؟`)) { remove('sc_grade_columns', value.id); setF(null); onClose() } }}>حذف العمود</Btn>}<Btn onClick={() => { setF(null); onClose() }}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ</Btn></>}>
      <Field label="الفئة (اختياري): سلوك، تحصيل، تدريبات…"><input list="sc-cat-suggest" className={inputCls} placeholder="مثال: السلوك" value={cur.cat || ''} onChange={(e) => setF({ ...cur, cat: e.target.value })} /><datalist id="sc-cat-suggest">{['السلوك', 'التحصيل', 'التدريبات', ...cats].filter((x, i, a) => a.indexOf(x) === i).map((x) => <option key={x} value={x} />)}</datalist></Field>
      <Field label="اسم العمود"><input autoFocus list="sc-col-suggest" className={inputCls} value={cur.name} onChange={(e) => setF({ ...cur, name: e.target.value })} /></Field>
      <datalist id="sc-col-suggest">{SUGGESTED.map((s) => <option key={s} value={s} />)}</datalist>
      <div className="grid grid-cols-2 gap-3">
        <Field label="الدرجة القصوى"><input type="number" min="0.5" step="0.5" className={inputCls} value={cur.max_score} onChange={(e) => setF({ ...cur, max_score: e.target.value })} /></Field>
        <Field label="التاريخ" hint="يُستخدم في رسم تطور الأداء"><input type="date" className={inputCls} value={cur.taken_on} onChange={(e) => setF({ ...cur, taken_on: e.target.value })} /></Field>
      </div>
      <RuleFields rule={cur.rule} onChange={rule => setF({ ...cur, rule })} />
    </Modal>
  )
}

function ColumnSheet({ onQuick, c, ci, rowsData, cur, onType, onSort, onClose, setUndoChip, cls, cats = [] }) {
  const [f, setF] = useState(null)
  const ruleEditor = useRuleEditor(cls)
  const [fillVal, setFillVal] = useState('')
  const [onlyEmpty, setOnlyEmpty] = useState(true)
  const list = rowsData
  const filled = list.filter((r) => r.scores[ci] != null).length
  const targets = (v) => list.filter((r) => (v === '' ? r.scores[ci] != null : (!onlyEmpty || r.scores[ci] == null)))
  const run = (raw, label) => {
    const t = targets(raw)
    if (!t.length) { toast('لا توجد خانات تنطبق عليها التعبئة', 'info'); return }
    t.forEach((r) => saveGrade(c, r.s.id, raw === '' ? '' : String(raw), r.scores[ci]))
    setUndoChip(`${label}: ${arN(t.length, AR_STUDENT)}`); setTimeout(() => setUndoChip(null), 9000); onClose()
  }
  const num = Number(fillVal), bad = fillVal === '' || isNaN(num) || num < 0 || num > Number(c.max_score)
  const M = fmt(c.max_score)
  const opts = [
    ['score', `الدرجة من ${M}`, 'كتابة الدرجة رقمًا'],
    ['yn', 'صح وخطأ', '✔ كاملة / ✘ صفر'],
    ['pct', 'نسبة مئوية', 'رقم صحيح 0–100'],
    ['done', 'منجز / غير منجز', 'كاملة / صفر'],
    ['att', 'حاضر / غائب', 'كاملة / صفر'],
    ['lvl', 'تقدير بالمستويات', 'ممتاز…ضعيف (100–25٪)'],
    ['s5', 'مقياس من 1 إلى 5', 'محوَّل إلى السلّم'],
    ['gn', 'أخضر / أحمر', 'خضراء كاملة / حمراء صفر'],
    ['emo', 'إيموجي', 'من الدرجة الكاملة إلى ربع الدرجة'],
  ]
  const ef = f || { cat: splitCat(c.name)[0], name: splitCat(c.name)[1], max_score: c.max_score, taken_on: c.taken_on, rule: ruleEditor.read(c.id) }
  const saveEdit = async () => {
    if (!ef.name.trim() || !(+ef.max_score > 0)) return
    let rule
    try { rule = cleanRule(ef.rule) } catch { toast('تحقق من النسب والنقاط، ولا تكرر النسبة.', 'error'); return }
    try { if (rule) await ruleEditor.save(c.id, rule) } catch { toast('تعذّر حفظ تحويل الرصيد. تحقق من الاتصال ثم جرّب من تعديل العمود.', 'error'); return }
    update('sc_grade_columns', c.id, { name: (ef.cat?.trim() ? ef.cat.trim().replace(/‖/g, '') + '‖' : '') + ef.name.trim().replace(/‖/g, ''), max_score: +ef.max_score, taken_on: ef.taken_on || todayISO() })
    setF(null); toast('تم حفظ تعديلات العمود', 'success')
  }
  const sec = (t) => <div className="text-xs font-extrabold mb-1.5" style={{ color: '#1f6fc5' }}>{t}</div>
  return (
    <Modal open onClose={onClose} title={`عمود «${splitCat(c.name)[1]}»`} footer={<Btn onClick={onClose}>إغلاق</Btn>}>
      <div className="space-y-4">
        <div className="text-xs text-slate-500 -mt-1">الدرجة من {M} · المعبأ حاليًا: {filled} من {list.length}</div>
        <div>{sec('طريقة إدخال الدرجات')}
          <div className="grid grid-cols-2 gap-1.5">
            {opts.map(([v, t, d]) => (
              <button key={v} aria-pressed={cur === v} onClick={() => { onType(v); toast('تم تغيير طريقة الإدخال', 'success') }} className="rounded-xl border-2 px-2 py-1.5 text-right pressable" style={cur === v ? { borderColor: '#1f6fc5', background: '#e8f0fc' } : { borderColor: '#e2e8f0', background: '#fff' }}>
                <div className="font-extrabold text-[13px]" style={{ color: cur === v ? '#1f6fc5' : '#0c2a44' }}>{t}</div>
                <div className="text-[11px] text-slate-600 leading-tight">{d}</div>
              </button>))}
          </div>
        </div>
        <Btn variant="primary" onClick={onQuick}>إدخال سريع لهذا العمود</Btn>
        <div>{sec('فرز الطلاب حسب هذا العمود')}
          <div className="flex gap-2">
            <button onClick={() => onSort(-1)} className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 pressable">▼ الأعلى أولاً</button>
            <button onClick={() => onSort(1)} className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 pressable">▲ الأقل أولاً</button>
          </div>
        </div>
        <div>{sec('تعبئة سريعة')}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[13px] font-semibold"><input type="checkbox" checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} /> تعبئة الخانات الفارغة فقط (لا أغيّر الدرجات الموجودة)</label>
            <div className="flex gap-2">
              <input type="number" inputMode="decimal" min="0" max={c.max_score} className={inputCls} placeholder={'اكتب درجة من ' + M} value={fillVal} onChange={(e) => setFillVal(e.target.value)} />
              <Btn variant="primary" disabled={bad} onClick={() => { const n = targets(num).length; if (!onlyEmpty && n && !confirm(`ستُستبدل درجات ${arN(n, AR_STUDENT)} في هذا العمود. متابعة؟`)) return; run(num, `تمت تعبئة ${fmt(num)}`) }}>تعبئة</Btn>
            </div>
            <div className="flex gap-2">
              <Btn className="flex-1" onClick={() => { const n = targets(Number(c.max_score)).length; if (!onlyEmpty && n && !confirm(`ستُستبدل درجات ${arN(n, AR_STUDENT)} بالدرجة الكاملة. متابعة؟`)) return; run(Number(c.max_score), 'الدرجة الكاملة') }}><Ico n="star" /> الكاملة ({M}) للجميع</Btn>
              <Btn className="flex-1" disabled={!filled} onClick={() => { if (confirm(`مسح درجات ${arN(filled, AR_STUDENT)} من هذا العمود؟`)) run('', 'تم مسح العمود') }}><Ico n="trash" /> مسح العمود</Btn>
            </div>
          </div>
        </div>
        <div>{sec('تعديل العمود')}
          <div className="space-y-2">
            <Field label="الفئة (اختياري): سلوك، تحصيل، تدريبات…"><input list="sc-cat-sh" className={inputCls} placeholder="مثال: السلوك" value={ef.cat || ''} onChange={(e) => setF({ ...ef, cat: e.target.value })} /><datalist id="sc-cat-sh">{cats.map((x) => <option key={x} value={x} />)}</datalist></Field>
            <Field label="اسم العمود"><input list="sc-col-sh" className={inputCls} value={ef.name} onChange={(e) => setF({ ...ef, name: e.target.value })} /><datalist id="sc-col-sh">{SUGGESTED.map((x) => <option key={x} value={x} />)}</datalist></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="الدرجة القصوى"><input type="number" min="0.5" step="0.5" className={inputCls} value={ef.max_score} onChange={(e) => setF({ ...ef, max_score: e.target.value })} /></Field>
              <Field label="التاريخ" hint="يُستخدم في رسم تطور الأداء"><input type="date" className={inputCls} value={ef.taken_on} onChange={(e) => setF({ ...ef, taken_on: e.target.value })} /></Field>
            </div>
            <RuleFields rule={ef.rule} onChange={rule => setF({ ...ef, rule })} />
            <ColColor id={c.id} />
            <div className="flex gap-2">
              <Btn variant="primary" className="flex-1" onClick={saveEdit}>حفظ التعديلات</Btn>
              <Btn variant="danger" onClick={() => { if (confirm(`حذف العمود «${c.name}» وكل درجاته؟`)) { remove('sc_grade_columns', c.id); onClose() } }}>حذف العمود</Btn>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
