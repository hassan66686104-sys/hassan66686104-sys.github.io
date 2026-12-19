import ClassRaceDraw from '../components/ClassRaceDraw'
import BoardBubbleDraw from '../components/BoardBubbleDraw'
import { useSystemReducedMotion, useTrioMotion } from '../lib/trioMotion'
import QuickCoin from '../components/QuickCoin'
import { classGradeCredit, gradeRuleKey, gradeRules, loadQuick, quickKey, quickValue, resetGradeRules, subscribeQuick } from '../lib/quickBalance'
// "Classroom Teammates" style screens: class list, teams board, tools menu, stage wheel.
import { ROLES, roleRank } from '../lib/studentdata'
import { Icon, Ico, emo, clsSvg } from '../components/Icon'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { insert, update, toast, undo, syncParticipation } from '../lib/store'
import { setAttendance } from '../lib/actions'
import { byName, todayISO, initials, jewel, dn, fmt, arN, AR_STUDENT, AR_POINT } from '../lib/utils'
import Stage from '../components/Stage'
import WheelSettings from '../components/WheelSettings'
import { usePrefs, PALETTES } from '../lib/prefs'
import { sfx, speakName, isMuted, setMuted, playPoints } from '../lib/sound'
import { photoSrc } from '../components/ui'
import CertificateModal from '../components/Certificate'
import ParentMessage from '../components/ParentMessage'

const CLS_COLORS = ['#1f6fc5', '#1f6fc5', '#2a7bd2', '#1a62b4', '#2f84dd', '#16579f', '#3b8ce0', '#124e8c']
const CLS_ICONS = ['❄️', '💪', '🎯', '🚀', '🦁', '⭐', '📘', '🌙', '🏆', '🔥', '🌿', '🧠']
const STU_ICONS = ['👓', '⭐', '🔥', '💡', '🏅', '❤️', '🎯', '🙋', '🌟', '⚠️', '📌', '🎖️']
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const lsSet = (k, v) => localStorage.setItem(k, JSON.stringify(v))
const darken = (hex) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, v - 40); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})` }

/* ================= class list (home) ================= */
export function useClassMeta() {
  const [meta, setMeta] = useState(() => lsGet('sc-clsmeta', {}))
  const set = (id, patch) => setMeta((m) => { const n = { ...m, [id]: { ...(m[id] || {}), ...patch } }; lsSet('sc-clsmeta', n); return n })
  const get = (c, i) => ({ icon: meta[c.id]?.icon || CLS_ICONS[i % CLS_ICONS.length], color: CLS_COLORS.includes(meta[c.id]?.color) ? meta[c.id].color : CLS_COLORS[i % CLS_COLORS.length], size: meta[c.id]?.size || 's' })
  return { get, set }
}

export function ClassesView({ classrooms, data, classId, setClassId, setTab, onNew, onEdit, meta }) {
  const [menu, setMenu] = useState(null)
  const [pick, setPick] = useState(null) // pending section waiting for a class choice
  const SECTIONS = [['grades', 'm_grades', 'الدرجات'], ['teams', 'm_teams', 'الفرق والنقاط'], ['reports', 'm_reports', 'التقارير'], ['class', 'm_seat', 'جلسة الطلاب']]
  const counts = useMemo(() => { const m = {}; for (const s of data.sc_students.values()) m[s.classroom_id] = (m[s.classroom_id] || 0) + 1; return m }, [data.sc_students])
  const Row = ({ icon, color, title, sub, onClick, onMore, textDark }) => (
    <div className="relative">
      <button onClick={onClick} className="glossy pressable row-sweep relative w-full flex items-stretch rounded-xl overflow-hidden shadow-md border text-start" style={{ background: jewel(color), height: 64, borderColor: '#1f6fc5' }}>
        <div className="bg-white/95 grid place-items-center text-3xl shrink-0" style={{ width: 84, clipPath: 'polygon(0 0,100% 0,78% 100%,0 100%)', color: '#1f6fc5' }}>{typeof icon === 'string' ? <Ico n={clsSvg(icon)} size="2rem" /> : icon}</div>
        <div className="flex-1 px-3 flex flex-col justify-center" style={{ color: textDark ? '#3b3b3b' : '#fff' }}>
          <div className="text-xl font-semibold leading-tight">{title}</div>
          {sub && <div className="text-xs opacity-90">{sub}</div>}
        </div>
      </button>
      {onMore && <button onClick={onMore} className="absolute top-1/2 -translate-y-1/2 left-2 text-2xl px-2 leading-none" style={{ color: textDark ? '#555' : '#fff' }}>⋮</button>}
    </div>
  )
  // free placement: positions saved as fractions of the canvas so they adapt to phone, tablet and laptop
  const cv = useRef(null)
  const [box, setBox] = useState({ w: 360, h: 600 })
  const [arr, setArr] = useState(false)
  const [pos, setPos] = useState(() => lsGet('sc-clspos', {}))
  const [drag, setDrag] = useState(null)
  useEffect(() => {
    const f = () => cv.current && setBox({ w: cv.current.clientWidth, h: cv.current.clientHeight })
    f(); window.addEventListener('resize', f); const t = setTimeout(f, 300)
    return () => { window.removeEventListener('resize', f); clearTimeout(t) }
  }, [])
  const CH = 64, GAP = 14
  const wide = true
  const TS = box.w >= 1000 ? 168 : box.w >= 700 ? 160 : Math.max(120, Math.min(160, Math.floor((box.w - 32 - 14) / 2)))
  const CW = box.w < 520 ? box.w - 32 : Math.min(400, box.w - 64)
  const n = classrooms.length
  const blockH = n * CH + Math.max(0, n - 1) * GAP
  const place = (c, i) => {
    const sp = pos[c.id]
    if (sp) return { x: sp.fx * Math.max(0, box.w - CW), y: sp.fy * Math.max(0, box.h - CH) }
    return { x: (box.w - CW) / 2, y: Math.max(8, (box.h - blockH) / 2) + i * (CH + GAP) }
  }
  useEffect(() => { const f = () => setPos({}); window.addEventListener('sc-clspos-reset', f); return () => window.removeEventListener('sc-clspos-reset', f) }, [])
  const lp = useRef(null)
  const beginDrag = (el, pid, cx, cy, c, i) => { try { el.setPointerCapture(pid) } catch {} const o = place(c, i); const r = cv.current.getBoundingClientRect(); setDrag({ id: c.id, dx: cx - r.left - o.x, dy: cy - r.top - o.y, x: o.x, y: o.y }) }
  const onDown = (e, c, i) => {
    if (arr) { e.preventDefault(); beginDrag(e.currentTarget, e.pointerId, e.clientX, e.clientY, c, i); return }
    // long press (about 0.5s) enters move mode and starts dragging this card
    const el = e.currentTarget, pid = e.pointerId, cx = e.clientX, cy = e.clientY
    clearTimeout(lp.current); lp.current = { sx: cx, sy: cy, t: setTimeout(() => { lp.current = null; setArr(true); if (navigator.vibrate) navigator.vibrate(30); beginDrag(el, pid, cx, cy, c, i); window.__lpfired = Date.now() }, 500) }
  }
  const cancelLp = () => { if (lp.current) { clearTimeout(lp.current.t); lp.current = null } }
  const onMove = (e) => {
    if (lp.current && Math.hypot(e.clientX - lp.current.sx, e.clientY - lp.current.sy) > 10) cancelLp()
    if (drag) { const r = cv.current.getBoundingClientRect(); setDrag({ ...drag, x: Math.max(0, Math.min(box.w - CW, e.clientX - r.left - drag.dx)), y: Math.max(0, Math.min(box.h - CH, e.clientY - r.top - drag.dy)) }) }
  }
  const onUp = () => {
    cancelLp()
    if (!drag) return
    const n2 = { ...pos, [drag.id]: { fx: drag.x / Math.max(1, box.w - CW), fy: drag.y / Math.max(1, box.h - CH) } }
    setPos(n2); lsSet('sc-clspos', n2); setDrag(null)
  }
  return (
    <div className="pg-navy relative">
      {pick && (
        <div className="fixed inset-0 z-[60] bg-black/50 grid place-items-center p-4 fade-in" onClick={() => setPick(null)}>
          <div className="pop-white pop-in rounded-3xl w-full max-w-sm p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div className="font-extrabold text-brand-900 text-lg">اختر الصف: {SECTIONS.find((s) => s[0] === pick)?.[2]}</div>
              <button onClick={() => setPick(null)} aria-label="إغلاق" className="w-9 h-9 rounded-full grid place-items-center text-lg font-bold pressable" style={{ background: '#e1eef5', color: '#1a5499' }}>✕</button>
            </div>
            <div className="max-h-[60dvh] overflow-y-auto rounded-2xl" style={{ background: 'rgba(221,235,251,.92)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1px solid rgba(31,111,197,.35)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.7)' }}>
              {classrooms.map((c, i) => { const m = meta.get(c, i); const cur = c.id === classId; return (
                <button key={c.id} data-clsrow onClick={() => { setClassId(c.id); setPick(null); setTab(pick) }} className="pressable w-full flex items-center gap-2.5 px-3 py-2 text-start" style={{ borderBottom: '1px solid rgba(31,111,197,.18)', background: cur ? 'rgba(31,111,197,.14)' : 'transparent' }}>
                  <span className="grid place-items-center rounded-full bg-white shadow-sm shrink-0" style={{ width: 32, height: 32, color: '#1f6fc5' }}><Ico n={clsSvg(m.icon, i)} size="1.15rem" /></span>
                  <span className="flex-1 min-w-0 font-bold truncate" style={{ color: '#123c73' }}>{c.name} <span className="font-normal text-xs text-slate-500">{arN(counts[c.id], AR_STUDENT)}</span></span>
                  {cur && <span className="font-black shrink-0" style={{ color: '#1f6fc5' }}>✓</span>}
                  <span role="button" tabIndex={0} aria-label="إعدادات الفصل" onClick={(e) => { e.stopPropagation(); setPick(null); onEdit(c) }} className="w-7 h-7 rounded-full grid place-items-center text-xs pressable shrink-0" style={{ background: 'rgba(255,255,255,.85)', color: '#1a5499' }}>✎</span>
                </button>
              ) })}
              <button onClick={() => { setPick(null); onNew() }} className="pressable w-full flex items-center justify-center gap-2 px-3 py-2.5 font-extrabold" style={{ color: '#1f6fc5' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M12 4v16M4 12h16" /></svg>
                فصل جديد
              </button>
            </div>
          </div>
        </div>
      )}
      <div ref={cv} onPointerDown={(e) => { if (arr && e.target === e.currentTarget) setArr(false) }} className="relative overflow-hidden mx-auto" style={{ height: 'calc(100dvh - 4.2rem)', minHeight: Math.max(420, blockH + 60) }}>
        {wide && (
          <div className="absolute inset-0 flex flex-wrap content-center justify-center overflow-auto" style={{ gap: 14, padding: 16, paddingBottom: 80 }}>
            <div className="w-full flex justify-center gap-2.5" style={{ maxWidth: 560 }}>
              {SECTIONS.map(([k, ic, lb], i) => { const c = [['#2563eb', '#dbe8ff'], ['#16a34a', '#d8f3e1'], ['#ea7a1a', '#ffe6cc'], ['#7c3aed', '#eadcff']][i % 4]; return (
                <div key={k} className="flex flex-col items-center gap-2" style={{ flex: '1 1 0', minWidth: 0, maxWidth: 128 }}>
                  <button onPointerDown={() => sfx.tap()} onClick={() => setPick(k)} className="pressable w-full rounded-2xl flex flex-col items-center justify-center gap-2 py-3" style={{ height: 132, background: '#fff', border: '2px solid ' + c[0], boxShadow: '0 5px 0 ' + c[1] + ', 0 10px 18px rgba(15,40,90,.15)' }}>
                    <span className="grid place-items-center rounded-full text-white" style={{ width: 52, height: 52, background: c[0], boxShadow: '0 4px 0 rgba(0,0,0,.22)' }}><Ico n={ic} size="1.6rem" /></span>
                    <span className="text-sm font-extrabold leading-tight text-center flex items-center justify-center px-1" style={{ minHeight: 32, color: '#123c73' }}>{lb}</span>
                  </button>
                </div>
              )})}
            </div>

          </div>
        )}
      </div>
    </div>
  )
}

/* ================= teams board ================= */
const MODES = [['badges', 'عرض الفرق كبطاقات', 'grid'], ['small', 'بطاقات صغيرة', 'table'], ['teams', 'قائمة حسب الفريق', 'menu'], ['name', 'قائمة حسب الاسم', 'layout_rows']]

function Photo({ s, size, show }) {
  if (show && s.photo) return <img src={photoSrc(s.photo)} decoding="sync" alt="" style={{ width: size, height: size }} className="rounded-full object-cover shrink-0 border border-white shadow" draggable={false} />
  const hue = [...(s.full_name || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return <div style={{ width: size, height: size, background: `hsl(${hue} 45% 88%)`, color: `hsl(${hue} 45% 30%)`, fontSize: size * 0.34 }} className="rounded-full grid place-items-center font-bold shrink-0">{initials(s.full_name)}</div>
}


// Shrinks its content (CSS zoom) so everything fits the visible height with no vertical scroll.
function FitBox({ children, dep }) {
  const ref = useRef(null), [z, setZ] = useState(1)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const fit = () => {
      const top = el.getBoundingClientRect().top + window.scrollY, avail = window.innerHeight - top - 56 - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--tb')) || 0)
      el.style.zoom = 1
      if (window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches) { setZ(1); return }
      const h = el.scrollHeight
      const nz = h > avail && avail > 120 ? Math.max(0.4, avail / h) : 1; el.style.zoom = nz; setZ(nz)
    }
    fit(); const ro = new ResizeObserver(fit); ro.observe(document.body); window.addEventListener('resize', fit)
    const iv = setInterval(fit, 1500)
    return () => { ro.disconnect(); window.removeEventListener('resize', fit); clearInterval(iv) }
  }, [dep])
  return <div ref={ref} style={{ zoom: z }}>{children}</div>
}
export function TeamsView({ cls, idx, data, openStudent, setTab, meta, classrooms, owner, demo }) {
  const ci = Math.max(0, classrooms.findIndex((c) => c.id === cls.id))
  const color = meta.get(cls, ci).color
  const [mode, setMode] = useState(() => localStorage.getItem('sc-tmode') || 'badges')
  const [photos, setPhotos] = useState(() => localStorage.getItem('sc-tphotos') !== '0')
  const [details, setDetails] = useState(() => localStorage.getItem('sc-tdetails') === '1')
  const [sheet, setSheet] = useState(null) // 'tools' | 'view'
  const [splash, setSplash] = useState(null)
  const [cert, setCert] = useState(null)
  const [pmsg, setPmsg] = useState(null)
  const vipShown = useRef(null)
  const vipTimer = useRef(0)
  useEffect(() => {
    if (vipShown.current === cls.id) return
    const v = idx.students.filter((s) => s.info?.vip)
    if (!v.length) return
    vipShown.current = cls.id
    // short pause after the class page opens, then the ideal-student popup (about 2 s)
    vipTimer.current = setTimeout(() => setSplash({ list: v, out: false }), 2000)
  }, [cls.id, idx.students.length])
  useEffect(() => () => clearTimeout(vipTimer.current), [])
  const hasSplash = !!splash
  const closeSplash = () => setSplash((x) => (x && !x.out ? { ...x, out: true } : x))
  useEffect(() => { if (!hasSplash) return; const a = setTimeout(() => setSplash((x) => x && { ...x, out: true }), 8000); return () => clearTimeout(a) }, [hasSplash])
  useEffect(() => { if (splash?.out) { const c = setTimeout(() => setSplash(null), 450); return () => clearTimeout(c) } }, [splash?.out])
  const act = (a) => window.dispatchEvent(new CustomEvent('sc-act', { detail: a }))
  useEffect(() => { const f = () => setSheet('tools'); window.addEventListener('sc-open-tools', f); return () => window.removeEventListener('sc-open-tools', f) }, [])
  const [stu, setStu] = useState(null)
  useEffect(() => { if (stu) { const f = idx.students.find((x) => x.id === stu.id); if (f && f !== stu) setStu(f) } }, [idx.students])
  const [team, setTeam] = useState(null)
  const [spin, setSpin] = useState(null) // { v, done }
  const spinTm = useRef(0)
  useEffect(() => () => clearTimeout(spinTm.current), [])
  const spinPoints = (tg, apply) => {
    if (spin && !spin.done) return
    const vals = [1, 2, 5], target = Math.floor(Math.random() * 3), total = 18 + target
    let i = 0
    const step = () => {
      const v = vals[i % 3]; setSpin({ v, done: false }); try { sfx.tick(i) } catch {}
      if (i >= total) {
        setSpin({ v, done: true }); (apply ? apply(v) : addTeam(tg, v)); try { sfx.coin(0) } catch {}
        spinTm.current = setTimeout(() => setSpin(null), 2200); return
      }
      i++; spinTm.current = setTimeout(step, 70 + Math.max(0, i - 10) * 28)
    }
    step()
  }
  const [multi, setMulti] = useState(false)
  useEffect(() => { const f = () => setMulti(true); if (sessionStorage.getItem('sc-open-multi')) { sessionStorage.removeItem('sc-open-multi'); setMulti(true) } window.addEventListener('sc-open-multi', f); return () => window.removeEventListener('sc-open-multi', f) }, [])
  const [wheel, setWheel] = useState(null) // 'student' | 'team'
  const [hl, setHl] = useState(null), [pickWin, setPickWin] = useState(null), [pickBusy, setPickBusy] = useState(false)
  const [timed, setTimed] = useState(() => localStorage.getItem('sc-pick-timed') === '1'), [verdict, setVerdict] = useState(null), [left, setLeft] = useState(10)
  const setTimedP = (v) => { setTimed(v); try { localStorage.setItem('sc-pick-timed', v ? '1' : '0') } catch {} }
  const [dur, setDur] = useState(() => { const n = parseInt(localStorage.getItem('sc-pick-dur') || '10', 10); return n >= 3 && n <= 300 ? n : 10 }), [durEd, setDurEd] = useState(false)
  const setDurP = (n) => { n = Math.max(3, Math.min(300, Math.round(+n) || 10)); setDur(n); try { localStorage.setItem('sc-pick-dur', String(n)) } catch {} }
  const livePickClock=useRef(null), livePickSpeech=useRef(null)
  const verdictRef = useRef(null); verdictRef.current = verdict
  const judge = (v, s) => { if (verdictRef.current) return; verdictRef.current = v; setVerdict(v); const d = v === 'ok' ? 1 : -1; if (s.team) { const g = gOf.get(s.id); if (g) addTeam(g, d) } else addPoints(s, d) }
  useEffect(() => {
    setVerdict(null); verdictRef.current = null; setLeft(dur)
    if (!pickWin || !hl || !timed) return
    const st = hl, t0 = Date.now()
    const iv = setInterval(() => { const l = Math.max(0, dur - Math.floor((Date.now() - t0) / 1000)); setLeft(l); if (l <= 0) { clearInterval(iv); judge('time', st) } }, 250)
    livePickClock.current=iv
    return () => {clearInterval(iv);if(livePickClock.current===iv)livePickClock.current=null}
  }, [pickWin, hl && hl.id])
  const pickTm = useRef(0), pickAlive = useRef(true)
  useEffect(() => { pickAlive.current = true; return () => { pickAlive.current = false; clearTimeout(pickTm.current);clearTimeout(livePickSpeech.current) } }, [])
  const [pickChoose, setPickChoose] = useState(false)
  const pickKind = useRef('student')
  const inlinePick = (kind) => {
    if (pickBusy) return
    if (kind === 'team' || kind === 'student') pickKind.current = kind
    setPickChoose(false)
    const list = pickKind.current === 'team'
      ? idx.groups.map((g) => ({ id: g.id, team: true, full_name: g.name, color: g.color || '#1f6fc5' }))
      : idx.students.filter((s) => !(att.get(s.id) === 'absent'))
    if (!list.length) return
    setPickBusy(true); setPickWin(null); setHl(list[0])
    const n = list.length, target = Math.floor(Math.random() * n), total = Math.max(n, 14) + target + 1
    let step = 0, i = -1
    const tick = () => {
      if (!pickAlive.current) return
      i = (i + 1) % n; step++
      setHl(list[i])
      if (!isMuted()) { try { sfx.tick(step) } catch {} }
      if (step >= total) {
        setPickBusy(false); setPickWin(list[i])
        if (!isMuted()) { try { playPoints && sfx.chime(); livePickSpeech.current=setTimeout(() => speakName(list[i].full_name), 600) } catch {} }
        return
      }
      const left = total - step
      pickTm.current = setTimeout(tick, left > 10 ? 70 : 70 + (10 - left) * 45)
    }
    tick()
  }
  const inlineRef = useRef(null); inlineRef.current = inlinePick
  useEffect(() => { const f = () => setPickChoose(true); window.addEventListener('sc-inline-pick', f); return () => window.removeEventListener('sc-inline-pick', f) }, [])
  const closePick = () => { setPickChoose(false); clearTimeout(pickTm.current);clearTimeout(livePickSpeech.current);clearInterval(livePickClock.current); setPickBusy(false); setPickWin(null); setHl(null) }
  useEffect(()=>{
    if(!pickWin||wheel)return
    const dismiss=e=>{if(!e.detail?.handled){e.detail.handled=true;closePick()}}
    window.addEventListener('sc-dismiss-remote-draw',dismiss)
    return()=>window.removeEventListener('sc-dismiss-remote-draw',dismiss)
  },[pickWin,wheel])
  useEffect(() => { const go = () => { if (sessionStorage.getItem('sc-open-wheel')) { sessionStorage.removeItem('sc-open-wheel'); setWheel('student') } }; go(); window.addEventListener('sc-close-wheel', () => setWheel(null)); window.addEventListener('sc-open-wheel', go); return () => window.removeEventListener('sc-open-wheel', go) }, [])
  const [icons, setIcons] = useState(() => lsGet('sc-sicons', {}))
  const [hist, setHist] = useState(() => lsGet('sc-rhist-' + cls.id, { s: [], t: [] }))
  useEffect(() => { setHist(lsGet('sc-rhist-' + cls.id, { s: [], t: [] })) }, [cls.id])
  const saveHist = (h) => { setHist(h); lsSet('sc-rhist-' + cls.id, h) }
  const setM = (m) => { setMode(m); localStorage.setItem('sc-tmode', m) }

  const att = useMemo(() => { const day = todayISO(), m = new Map(); for (const a of data.sc_attendance.values()) if (a.day === day) m.set(a.student_id, a.status); return m }, [data.sc_attendance])
  const pts = useMemo(() => { const m = new Map(); for (const n of data.sc_notes.values()) if (n.points) m.set(n.student_id, (m.get(n.student_id) || 0) + n.points); return m }, [data.sc_notes])
  // Compare the same cumulative points shown by the circles, across this class only.
  const classPointsMax = useMemo(() => idx.students.reduce((max, student) => Math.max(max, pts.get(student.id) || 0), 0), [idx.students, pts])
  const todayPts = useMemo(() => { const t0 = new Date(); t0.setHours(0, 0, 0, 0); const m = new Map(); for (const n of data.sc_notes.values()) if (n.points && new Date(n.created_at) >= t0) m.set(n.student_id, (m.get(n.student_id) || 0) + n.points); return m }, [data.sc_notes])
  // The new default starts with all three visible, even on devices that used the older session defaults.
  const indicatorModeKey = 'sc-team-indicator-mode-v2:' + owner
  const [indicatorMode, setIndicatorMode] = useState(() => {
    const saved = lsGet(indicatorModeKey, 'trio')
    return saved === 'manual' || saved === 'rotate' ? saved : 'trio'
  })
  const showTrio = indicatorMode === 'trio'
  const displayRef = useRef(null)
  const motionKey = 'sc-trio-motion:' + owner
  // Legacy true was indistinguishable from the default, which follows the device.
  const [trioMotionChoice, setTrioMotionChoice] = useState(() => {
    const saved = lsGet(motionKey, 'system')
    return saved === 'on' || saved === 'off' ? saved : saved === false ? 'off' : 'system'
  })
  const reducedMotion = useSystemReducedMotion()
  const animateTrio = trioMotionChoice === 'on' || (trioMotionChoice === 'system' && !reducedMotion)
  useTrioMotion(displayRef, animateTrio, cls.id)
  const chooseTrioMotion = (next) => {
    try { lsSet(motionKey, next) } catch {}
    setTrioMotionChoice(next)
  }
  const toggleTrioMotion = () => chooseTrioMotion(animateTrio ? 'off' : 'on')
  const rotateIndicators = indicatorMode === 'rotate'
  const [rotateIndex, setRotateIndex] = useState(0)
  const ROTATION_MS = 8000
  const rotationKeys = ['grades', 'total', 'coins']
  useEffect(() => {
    if (!rotateIndicators) return
    const timer = window.setInterval(() => setRotateIndex(i => i + 1), ROTATION_MS)
    return () => window.clearInterval(timer)
  }, [rotateIndicators])
  const chooseIndicatorMode = (next) => {
    try { lsSet(indicatorModeKey, next) } catch {}
    setIndicatorMode(next)
    setRotateIndex(0)
    setRevealed(emptyReveal())
    if (!pendingPbar) setSheet(null)
  }
  const toggleRotation = () => chooseIndicatorMode(rotateIndicators ? 'manual' : 'rotate')
  const toggleTrio = () => chooseIndicatorMode(showTrio ? 'manual' : 'trio')
  const displayKeys = ['grades', 'coins', 'total']
  const indicatorOwner = owner || 'local'
  const allIndicatorsKey = 'sc-name-indicators-v1'
  const classIndicatorsKey = `sc-name-indicators-v1:${indicatorOwner}:${cls.id}`
  const indicatorOverridesKey = `sc-name-indicator-overrides:${indicatorOwner}`
  const cleanIndicators = (value) => Array.isArray(value) ? displayKeys.filter(k => value.includes(k)) : null
  const readAllIndicators = () => {
    const saved = cleanIndicators(lsGet(allIndicatorsKey, null))
    if (saved) return saved
    const legacy = localStorage.getItem('sc-pbar')
    return legacy === 'off' ? [] : legacy === 'today' || legacy === 'total' ? ['total'] : legacy === 'coins' ? ['coins'] : legacy === 'grades' ? ['grades'] : ['grades', 'total', 'coins']
  }
  const readClassIndicators = () => cleanIndicators(lsGet(classIndicatorsKey, null))
  const [nameIndicators, setNameIndicators] = useState(() => readClassIndicators() || readAllIndicators())
  const [classIndicatorsSaved, setClassIndicatorsSaved] = useState(() => readClassIndicators() !== null)
  const [pendingPbar, setPendingPbar] = useState(null)
  useEffect(() => {
    const scoped = readClassIndicators()
    setNameIndicators(scoped || readAllIndicators())
    setClassIndicatorsSaved(scoped !== null)
    setPendingPbar(null)
    setSheet(current => current === 'indicator-scope' ? 'view' : current)
  }, [classIndicatorsKey])
  const requestPbar = (v) => {
    const selected = pendingPbar ?? nameIndicators
    const next = v === 'off' ? [] : displayKeys.filter(k => k === v ? !selected.includes(k) : selected.includes(k))
    setPendingPbar(next.length === nameIndicators.length && next.every(k => nameIndicators.includes(k)) ? null : next)
  }
  const finishPbar = () => setSheet(sheet === 'view' && pendingPbar ? 'indicator-scope' : null)
  const applyPbar = (scope) => {
    if (scope === 'cancel') { setPendingPbar(null); setSheet(null); return }
    const next = pendingPbar
    if (!next) return
    if (indicatorMode === 'manual') setRevealed(emptyReveal())
    else setRotateIndex(0)
    setNameIndicators(next)
    if (scope === 'class') {
      localStorage.setItem(classIndicatorsKey, JSON.stringify(next))
      const overrides = new Set(lsGet(indicatorOverridesKey, [])); overrides.add(cls.id); lsSet(indicatorOverridesKey, [...overrides])
      setClassIndicatorsSaved(true)
    } else {
      localStorage.setItem(allIndicatorsKey, JSON.stringify(next))
      localStorage.removeItem(classIndicatorsKey)
      for (const id of lsGet(indicatorOverridesKey, [])) localStorage.removeItem(`sc-name-indicators-v1:${indicatorOwner}:${id}`)
      lsSet(indicatorOverridesKey, [])
      setClassIndicatorsSaved(false)
    }
    setPendingPbar(null)
    setSheet(null)
  }
  const shownOptions = pendingPbar ?? nameIndicators
  const exKey = 'sc-pcols-' + cls.id
  const [exCols, setExCols] = useState(() => { try { return JSON.parse(localStorage.getItem(exKey) || '[]') } catch { return [] } })
  const toggleCol = (id) => { const n = exCols.includes(id) ? exCols.filter((x) => x !== id) : [...exCols, id]; setExCols(n); localStorage.setItem(exKey, JSON.stringify(n)) }
  const setAllCols = (on) => { const n = on ? [] : idx.columns.map((c) => c.id); setExCols(n); localStorage.setItem(exKey, JSON.stringify(n)) }
  const barCols = idx.columns.filter((c) => !exCols.includes(c.id))
  const barColMax = barCols.reduce((a, c) => a + (Number(c.max_score) || 0), 0)
  const barSum = (sid) => { const g = idx.grades.get(sid); let s = 0; if (g) for (const c of barCols) { const v = g.get(c.id)?.score; if (v != null && v !== '') s += Number(v) || 0 } return s }
  const topGrade = idx.students.reduce((max, student) => Math.max(max, barSum(student.id)), 0)
  const balanceKeys = useMemo(() => idx.students.map(student => quickKey(owner, cls.id, student.id, demo)), [idx.students, owner, cls.id, demo])
  const balanceRuleKey = gradeRuleKey(owner, cls.id, demo)
  const subscribeBalances = useCallback(fn => {
    const stops = balanceKeys.map(key => subscribeQuick(key, fn))
    return () => stops.forEach(stop => stop())
  }, [balanceKeys])
  const balanceSnapshot = useSyncExternalStore(subscribeBalances, () => balanceKeys.map(quickValue).join(','))
  const rules = useSyncExternalStore(useCallback(fn => subscribeQuick(balanceRuleKey, fn), [balanceRuleKey]), () => gradeRules(balanceRuleKey, demo))
  useEffect(() => {
    if (!owner) return
    for (const key of balanceKeys) if (quickValue(key) == null) loadQuick(key, demo).catch(() => {})
    if (demo) return
    const refresh = e => { if (e.key === 'sc-balance-grade-rules:' + balanceRuleKey) resetGradeRules(balanceRuleKey) }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [owner, balanceKeys, balanceRuleKey, demo])
  const balanceRank = useMemo(() => {
    const values = balanceSnapshot.split(',')
    if (!idx.students.length || values.some(v => v === '')) return { max: 0, byId: new Map() }
    const credits = classGradeCredit(data, cls.id, rules)
    const byId = new Map(idx.students.map((student, index) => [student.id, Math.max(0, Number(values[index]) + (credits.get(student.id) || 0))]))
    return { max: [...byId.values()].reduce((max, value) => Math.max(max, value), 0), byId }
  }, [balanceSnapshot, idx.students, data, cls.id, rules])
  const emptyReveal = () => ({ step: 0, previous: 0, version: 0 })
  const [revealed, setRevealed] = useState(emptyReveal)
  useEffect(() => { setRevealed(emptyReveal()) }, [cls.id])
  const swipeOrigin = useRef(null)
  const suppressRowClick = useRef(0)
  const activeManual = rotationKeys.filter(k => nameIndicators.includes(k))
  const canReveal = indicatorMode === 'manual' && activeManual.length > 0
  const revealStep = (delta) => setRevealed(current => {
    const step = current.step === 0 ? 1 : Math.max(1, Math.min(activeManual.length, current.step + delta))
    return step === current.step ? current : { step, previous: current.step, version: current.version + 1 }
  })
  const swipeDown = (e, id) => {
    if (!canReveal || !e.isPrimary || e.button !== 0) return
    swipeOrigin.current = { id, pid: e.pointerId, x: e.clientX, y: e.clientY }
  }
  const swipeUp = (e, id) => {
    const start = swipeOrigin.current
    swipeOrigin.current = null
    if (!start || start.id !== id || start.pid !== e.pointerId) return
    const x = e.clientX - start.x, y = e.clientY - start.y
    if (Math.abs(x) < 44 || Math.abs(x) < 1.4 * Math.abs(y)) return
    suppressRowClick.current = performance.now() + 420
    revealStep(x < 0 ? 1 : -1)
  }
  const PBAR = { grades: 'مجموع الدرجات', coins: 'رصيد العملات', total: 'مجموع النقاط', off: 'إخفاء المؤشر' }
  const [top, setTop] = useState(null)
  // students with the most points today (ties are all shown)
  const topToday = () => { let best = 0, list = []; for (const s of idx.students) { const v = todayPts.get(s.id) || 0; if (v > best) { best = v; list = [s] } else if (v === best && v > 0) list.push(s) } return best > 0 ? { list, pts: best } : null }
  const showTop = (fromReset) => { const t = topToday(); if (!t) { if (!fromReset) toast('لا توجد مشاركات مسجلة اليوم بعد'); return false } setTop({ ...t, fromReset }); try { sfx.chime() } catch {} return true }
  useEffect(() => { // one-time: copy existing student points into the participation grade column
    const k = 'sc-partsync5-' + cls.id
    if (localStorage.getItem(k)) return
    localStorage.setItem(k, '1')
    for (const s of idx.students) if (pts.get(s.id) > 0) syncParticipation(s.id)
  }, [cls.id])
  const sorted = useMemo(() => [...idx.students].sort(byName), [idx.students])
  const byGroup = useMemo(() => {
    const m = new Map(idx.groups.map((g) => [g.id, []])); const none = []
    for (const s of sorted) (m.get(s.group_id) || none).push(s)
    for (const l of m.values()) l.sort((a, b) => roleRank(a) - roleRank(b))
    return { m, none }
  }, [sorted, idx.groups])
  const gOf = useMemo(() => new Map(idx.groups.map((g) => [g.id, g])), [idx.groups])

  const addPoints = (s, d, direct = false) => {
    const credit = direct && d === 1 && s.info?.vip ? 2 : d
    insert('sc_notes', { student_id: s.id, kind: d > 0 ? 'participation' : 'improve', body: credit !== d ? 'مشاركة صفية (VIP +2)' : d > 0 ? (d === 1 ? 'مشاركة صفية' : `نقاط تميّز (+${d})`) : 'خصم نقطة', points: credit })
    // A VIP bonus belongs to the student; the existing team scoring rule stays the same.
    const g = gOf.get(s.group_id); if (g) update('sc_groups', g.id, { points: Math.max(0, (g.points || 0) + d) })
    playPoints(credit)
  }
  const addTeam = (g, d) => {
    update('sc_groups', g.id, { points: Math.max(0, (g.points || 0) + d) })
    // team points are also credited to every present member's own points, which feed the participation grade
    if (d > 0) for (const s of idx.students) if (s.group_id === g.id && att.get(s.id) !== 'absent') insert('sc_notes', { student_id: s.id, kind: 'participation', body: d === 1 ? 'مشاركة صفية (نقاط الفريق)' : `نقاط الفريق (+${d})`, points: d })
    playPoints(d)
  }
  const setIcon = (s, ic) => { const n = { ...icons }; if (ic) n[s.id] = ic; else delete n[s.id]; setIcons(n); lsSet('sc-sicons', n) }

  const absent = (s) => att.get(s.id) === 'absent'
  const setRole = (s, role) => update('sc_students', s.id, { info: { ...(s.info || {}), role: role || null } })
  const rolesFor = (gid) => {
    // one update per student: present students cycle through the roles so nobody is left empty
    const all = idx.students.filter((s) => s.group_id === gid)
    const mem = all.filter((s) => att.get(s.id) !== 'absent').sort(() => Math.random() - 0.5)
    const pick = new Map(mem.map((s, i) => [s.id, ROLES[i % ROLES.length][0]]))
    for (const s of all) { const r = pick.get(s.id) || null; setRole(s, r) }
  }
  const rolesAll = () => { for (const g of idx.groups) rolesFor(g.id); toast('🎭 تم توزيع الأدوار عشوائيًا', 'success') }
  const row = (s, big = true) => {
    const step = Math.min(activeManual.length, revealed.step)
    const trioOpen = showTrio && activeManual.length > 0
    const active = showTrio ? null : rotateIndicators ? (rotateIndex > 0 && activeManual.length ? activeManual[(rotateIndex - 1) % activeManual.length] : null) : activeManual[step - 1]
    const prior = showTrio ? null : rotateIndicators ? (rotateIndex > 1 && activeManual.length ? activeManual[(rotateIndex - 2) % activeManual.length] : null) : activeManual[revealed.previous - 1]
    const motionId = rotateIndicators ? `r${rotateIndex}` : `m${revealed.version}`
    const metric = (key, leaving = false) => {
      const kind = key === 'total' ? 'points' : key
      const label = { grades: 'الدرجات', total: 'النقاط', coins: 'رصيد العملات' }[key]
      const sum = key === 'grades' ? barSum(s.id) : 0
      const fraction = barColMax ? Math.max(0, Math.min(1, sum / barColMax)) : 0
      const points = pts.get(s.id) || 0
      const leader = !leaving && (key === 'grades' ? topGrade > 0 && sum === topGrade : key === 'total' ? classPointsMax > 0 && points === classPointsMax : balanceRank.max > 0 && balanceRank.byId.get(s.id) === balanceRank.max)
      const pointsFill = classPointsMax > 0 ? Math.max(0, Math.min(1, points / classPointsMax)) : 0
      const pointsLevel = pointsFill < 1 / 3 ? 'low' : pointsFill < 2 / 3 ? 'middle' : 'high'
      const value = key === 'grades' ? (barColMax ? `${fmt(sum)}/${fmt(barColMax)}` : '—') : fmt(points)
      return <div key={showTrio ? kind : `${motionId}-${leaving ? 'out' : 'in'}`} data-metric-kind={kind}
        data-metric-leader={leader || undefined} data-metric-layer={leaving ? 'out' : 'in'} aria-hidden={leaving || undefined} inert={leaving ? '' : undefined}
        className={`sc-metric-face sc-metric-${kind} ${leaving ? 'sc-metric-leave' : prior ? 'sc-metric-bump' : 'sc-metric-slide'}`}>
        {key === 'coins' ? <QuickCoin student={s} deskStack trioMotion={animateTrio} /> : key === 'total' ? <div className="sc-metric-orb" data-points-level={pointsLevel} data-fill-to={pointsFill * 100}
          style={{ '--sc-points-fill': `${pointsFill * 100}%` }}>
          <span className="sc-metric-points-liquid" aria-hidden="true" />
          {showTrio && <span className="sr-only" dir="ltr">{value}</span>}
          <span className="sc-metric-number" dir="ltr" aria-hidden={showTrio || undefined}><span data-count-to={animateTrio ? points : undefined}>{value}</span></span>
          {showTrio && <span className="sc-metric-label">{label}</span>}
        </div> : <div className="sc-metric-flat">
          {showTrio && <span className="sr-only" dir="ltr">{value}</span>}
          <span className="sc-metric-number" dir="ltr" aria-hidden={showTrio || undefined}>{barColMax ? <><span className="sc-trio-grade-part"><span data-count-to={animateTrio ? sum : undefined}>{fmt(sum)}</span>/</span><wbr /><span className="sc-trio-grade-part">{fmt(barColMax)}</span></> : value}</span>
          {barColMax > 0 && <span className="sc-metric-progress" role="progressbar" aria-label={`${PBAR.grades}: ${s.full_name}`} aria-valuemin={0} aria-valuemax={barColMax} aria-valuenow={Math.max(0, Math.min(barColMax, sum))}><span data-grade-fill={fraction * 100} style={{ '--sc-grade-fill': `${fraction * 100}%`, background: `hsl(${Math.round(fraction * 120)} 78% 44%)` }} /></span>}
          {showTrio && <span className="sc-metric-label">{label}</span>}
        </div>}
        {!showTrio && key !== 'coins' && <span className="sc-metric-label">{label}</span>}
      </div>
    }
    const visible = trioOpen || !!active
    const role = ROLES.find(r => r[0] === s.info?.role)
    return (
    <div key={s.id} data-sid={s.id} role="group" onPointerDown={e => swipeDown(e, s.id)} onPointerUp={e => swipeUp(e, s.id)} onPointerCancel={() => { swipeOrigin.current = null }} onClickCapture={e => { if (e.detail && performance.now() < suppressRowClick.current) { e.stopPropagation(); e.preventDefault() } }} onClick={() => setStu(s)} style={{ touchAction: 'pan-y pinch-zoom' }} className={`w-full grid ${trioOpen ? 'sc-team-row-trio' : active ? 'grid-cols-[minmax(0,1.14fr)_minmax(0,2.7fr)]' : 'grid-cols-1 justify-items-center'} items-center gap-x-1.5 gap-y-1 px-2 py-2.5 border-b border-slate-200 text-start team-row ${absent(s) ? 'absent-row' : ''} ${s.info?.vip ? 'vip-box' : ''}`}>
      <div data-team-student-identity className={'min-w-0 flex flex-col items-center gap-1 text-center' + (!visible ? ' w-full max-w-[15rem]' : ' w-full')}>
        <button type="button" data-team-student-photo aria-label={s.info?.vip ? '+2' : '+1'} title={s.info?.vip ? 'إضافة نقطتين للطالب VIP' : 'إضافة نقطة للطالب'} onClick={e => { e.stopPropagation(); addPoints(s, 1, true) }} className={'relative grid place-items-center active:scale-90 transition-transform ' + (s.info?.vip ? 'vip-av ' : '') + (s.info?.role === 'leader' ? 'leader-av' : '')}>
          <Photo s={s} size={big ? 46 : 40} show={photos} />
          {role && <span data-team-role title={role[1]} role="img" aria-label={role[1]} className="absolute bottom-[2px] end-[2px] grid place-items-center w-4 h-4 rounded-full bg-white text-brand-900 text-[10px] leading-none shadow ring-1 ring-slate-300">{<Ico n={{ leader: "crown", speaker: "mic", scribe: "edit", extra: "search" }[role[0]]} size="11" />}</span>}
        </button>
        <button type="button" data-team-student-name title={s.full_name}
          aria-keyshortcuts={canReveal && !visible ? 'ArrowRight ArrowLeft' : undefined}
          onKeyDown={e => {
            if (!canReveal || visible || !['ArrowRight', 'ArrowLeft'].includes(e.key)) return
            e.preventDefault(); e.stopPropagation(); const row = e.currentTarget.closest('[data-sid]'); revealStep(1)
            requestAnimationFrame(() => row?.querySelector('[data-labeled-indicators]')?.focus({ preventScroll: true }))
          }} onClick={e => { e.stopPropagation(); setStu(s) }} className="w-full min-w-0 text-center text-[13px] leading-tight font-extrabold [overflow-wrap:anywhere]">{dn(s.full_name)}</button>
        {(s.info?.vip || icons[s.id] || absent(s) || (details && gOf.get(s.group_id) && mode === 'name')) && <span className="flex flex-wrap items-center justify-center gap-1 leading-tight">
          {s.info?.vip && <span className="vip-badge !text-[10px] !px-1 !py-0"><Ico n="crown" /> VIP</span>}
          {details && gOf.get(s.group_id) && mode === 'name' && <span className="w-2 h-2 rounded-full" style={{ background: gOf.get(s.group_id).color }} />}
          {icons[s.id] && <span className="text-xs">{icons[s.id]}</span>}
          {absent(s) && <span className="text-red-700 text-[10px] font-bold">غائب</span>}
        </span>}
      </div>
      {visible && <div data-labeled-indicators className={'sc-metric-deck' + (trioOpen ? ' sc-metric-trio' : '')}
        style={trioOpen ? { gridTemplateColumns: `repeat(${activeManual.length},minmax(0,1fr))`, '--sc-metric-count': activeManual.length } : undefined}
        tabIndex={canReveal ? 0 : undefined} role="group" aria-label={trioOpen ? 'مؤشرات الطالب' : 'مؤشر الطالب'} aria-keyshortcuts={canReveal ? 'ArrowLeft ArrowRight ArrowUp ArrowDown' : undefined}
        onKeyDown={e => {
          if (!canReveal || e.target !== e.currentTarget || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
          e.preventDefault(); e.stopPropagation(); revealStep(['ArrowLeft', 'ArrowUp'].includes(e.key) ? 1 : -1)
        }}>
        {trioOpen ? activeManual.map(key => metric(key)) : <>{prior && prior !== active && metric(prior, true)}{metric(active)}</>}
      </div>}
       {s.info?.vip && <span className="vip-perks col-span-full flex flex-wrap gap-1 mt-1.5 text-[9px] font-extrabold leading-tight"><span className="rounded-full py-0.5 px-1.5 text-center whitespace-nowrap" style={{ background: 'rgba(255,255,255,.7)' }}>🍽️ أكل وشرب</span><span className="rounded-full py-0.5 px-1.5 text-center whitespace-nowrap" style={{ background: 'rgba(255,255,255,.7)' }}>نقاط ×2</span><span className="rounded-full py-0.5 px-1.5 text-center whitespace-nowrap" style={{ background: 'rgba(255,255,255,.7)' }}><Ico n="seat" /> المقعد</span></span>}
    </div>
    )
  }
  const shade = (hex, k) => { const h = (hex || '#94a3b8').replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16); const f = (v) => Math.round(v * (1 - k)); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')' }
  const digits = (n) => String(Math.min(999, Math.max(0, n || 0))).padStart(3, '0').split('')
  const card = (g, list) => (
    <div key={g?.id || 'none'} className="team-card rounded-2xl overflow-hidden" style={{ border: '2px solid #1f6fc5', background: 'linear-gradient(160deg,rgba(255,255,255,.18),rgba(255,255,255,.06))', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', boxShadow: '0 6px 18px rgba(0,0,0,.2), inset 0 1px 0 rgba(255,255,255,.3)' }}>
      <div className="flex items-center gap-2 px-3 py-2 text-white" style={{ background: 'linear-gradient(160deg,rgba(59,130,214,.62),rgba(31,111,197,.62))', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', borderBottom: '1px solid rgba(255,255,255,.35)', textShadow: '0 1px 3px rgba(0,0,0,.5)' }}>
        <div className="flex-1 min-w-0"><div className="text-base font-extrabold leading-tight break-words">{g?.name || 'بدون فريق'}</div><div className="text-xs opacity-90">{arN(list.length, AR_STUDENT)}</div>{g && (() => { const gs = idx.groups, mx = Math.max(1, ...gs.map((x) => x.points || 0)), rk = [...gs].sort((a, b) => (b.points || 0) - (a.points || 0)).findIndex((x) => x.id === g.id), cs = ['#16a34a', '#facc15', '#f97316', '#dc2626'], ci = gs.length < 2 ? 0 : Math.round(rk / (gs.length - 1) * 3); return <div className="mt-1 h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,.28)' }} title="ترتيب المجموعة"><div className="sc-team-rank-fill h-full rounded-full" data-points-gt-zero={(g.points || 0) > 0 || undefined} style={{ width: Math.min(100, (g.points || 0) / mx * 100) + '%', background: cs[ci], transition: 'width .4s, background .4s', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.4)' }} /></div> })()}</div>
        {g && <div className="flex shrink-0 flex-col items-center gap-0.5"><span className="text-[10px] whitespace-nowrap font-extrabold">نقاط الفريق</span><button onClick={() => addTeam(g, 1)} title="اضغط لإضافة نقطة" className="flex gap-1 rounded-lg bg-black/20 p-1" dir="ltr">
          {digits(g.points).map((d, i) => <span key={i} className="w-6 h-8 grid place-items-center text-lg font-bold rounded-md bg-white/25">{d}</span>)}</button></div>}
        {g && <button onClick={() => setTeam(g)} className="w-9 h-9 rounded-full grid place-items-center text-2xl leading-none font-black bg-white/30 border border-white/60 active:scale-95">⋮</button>}
      </div>
      <div>{list.length ? list.map((s) => row(s, mode !== 'small')) : <div className="text-xs text-white/70 p-3">لا يوجد طلاب</div>}</div>
    </div>
  )
  const cols = mode === 'small' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2' : mode === 'badges' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'
  const groupsToShow = idx.groups

  const Item = ({ icon, text, onClick, right, danger }) => (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 border-b border-slate-100 text-start active:bg-slate-50 ${danger ? 'text-red-800 font-bold' : ''}`}>
      <span className="sc-seat-tool-icon"><Ico n={icon} size="19" /></span><span className="flex-1">{text}</span>{right}
    </button>
  )
  const Toggle = ({ on }) => <span className={`w-11 h-6 rounded-full p-0.5 transition ${on ? 'bg-sky-600' : 'bg-slate-300'}`}><span className={`block w-5 h-5 rounded-full bg-white transition ${on ? '-translate-x-5' : ''}`} /></span>

  return (
    <div ref={displayRef} className="pg-navy min-h-[calc(100dvh-var(--hdr-h,4.2rem))] overflow-x-hidden" style={{ background: '#1f6fc5' }}>
      <div className="p-3 sm:p-5 pb-8">
        {idx.students.length === 0 ? <div className="text-center py-14"><div className="text-slate-700 font-bold mb-1">هذا الفصل لا يضم طلابًا بعد</div><div className="text-sm text-slate-500 mb-4">ارفع ملف Excel أو أضف الطلاب يدويًا</div><button onClick={() => window.dispatchEvent(new Event('sc-add-students'))} className="glossy pressable rounded-2xl px-6 py-3.5 text-white text-lg font-extrabold shadow-lg" style={{ background: jewel('#1f6fc5'), minHeight: 52 }}>＋ إضافة طلاب</button></div>
          : idx.groups.length === 0 && mode !== 'name' ? <div className="text-center text-slate-600 py-16">لا توجد فرق بعد. اضغط «إنشاء فرق» لتقسيم الطلاب.<div className="mt-3"><button onClick={() => setTab('groups')} className="rounded-lg bg-slate-800 text-white px-4 py-2 text-sm">إنشاء فرق</button></div></div>
          : mode === 'name' ? <div className="max-w-2xl mx-auto rounded-lg border border-slate-200 overflow-hidden">{sorted.map((s) => row(s))}</div>
          : <FitBox dep={groupsToShow.length + ':' + mode + ':' + idx.students.length}><div className={`grid gap-3 ${cols}`}>{groupsToShow.map((g) => card(g, byGroup.m.get(g.id) || []))}{byGroup.none.length > 0 && card(null, byGroup.none)}</div></FitBox>}
      </div>

      {pickChoose && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-5 fade-in" style={{ background: 'rgba(30,41,59,.55)' }} onClick={() => setPickChoose(false)}>
          <div className="relative w-full max-w-xs rounded-3xl text-center pt-6 pb-5 px-5 overflow-hidden" style={{ background: 'linear-gradient(180deg,#ffffff 0%,#eef5ff 100%)', border: '2px solid #cfe0f7', boxShadow: '0 20px 50px rgba(15,40,90,.3)', color: '#123c73' }} onClick={(e) => e.stopPropagation()}>
            <div className="absolute inset-x-0 top-0 h-2" style={{ background: 'linear-gradient(90deg,#1f6fc5,#16a34a,#f59e0b,#dc2626,#9333ea)' }} />
            <button onClick={() => setPickChoose(false)} aria-label="إغلاق" className="absolute top-4 start-3 w-11 h-11 rounded-full grid place-items-center text-xl font-black active:scale-95" style={{ background: '#e8f0fb', color: '#123c73', border: '1.5px solid #cfe0f7' }}>✕</button>
            <div className="font-black text-xl mt-10 mb-4">ماذا تريد أن تختار؟</div>
            <div className="flex rounded-2xl overflow-hidden mb-4 font-extrabold text-sm" style={{ border: '1.5px solid #1f6fc5', background: '#fff' }}>
              <button onClick={() => setTimedP(false)} className="flex-1 py-2.5" style={{ background: !timed ? '#1f6fc5' : 'transparent', color: !timed ? '#fff' : '#1f6fc5' }}>بدون وقت</button>
              <button onClick={() => setTimedP(true)} className="flex-1 py-2.5" style={{ background: timed ? '#f59e0b' : 'transparent', color: timed ? '#fff' : '#b45309' }}>{`بوقت (${dur} ث)`}</button>
              <button onClick={() => setDurEd(!durEd)} aria-label="إعدادات المؤقت" title="تعديل مدة المؤقت" className="px-3 grid place-items-center" style={{ background: durEd ? '#fde7c0' : '#fff7e6', color: '#b45309', borderInlineStart: '1.5px solid #1f6fc5' }}><Ico n="w_gear" size="1.3rem" /></button>
            </div>
            {durEd && (
              <div className="rounded-2xl p-3 mb-4" style={{ background: '#fff7e6', border: '1.5px solid #f6d58e' }}>
                <div className="font-extrabold text-sm mb-2" style={{ color: '#b45309' }}>مدة المؤقت بالثواني</div>
                <div className="flex flex-wrap justify-center gap-1.5 mb-2">{[5, 10, 15, 20, 30, 45, 60].map((n) => <button key={n} onClick={() => { setDurP(n); setTimedP(true) }} className="px-3 h-9 rounded-xl font-extrabold" style={{ background: dur === n ? '#f59e0b' : '#fff', color: dur === n ? '#fff' : '#b45309', border: '1.5px solid #f59e0b' }}>{n}</button>)}</div>
                <div className="flex items-center justify-center gap-2"><button onClick={() => setDurP(dur - 5)} className="w-10 h-10 rounded-full font-black text-xl" style={{ background: '#fff', border: '1.5px solid #f59e0b', color: '#b45309' }}>−</button><input type="number" min="3" max="300" value={dur} onChange={(e) => setDur(Math.max(0, Math.min(300, +e.target.value || 0)))} onBlur={(e) => setDurP(e.target.value)} className="w-20 h-10 text-center font-black text-lg rounded-xl" style={{ border: '1.5px solid #f59e0b', background: '#fff', color: '#123c73' }} /><button onClick={() => setDurP(dur + 5)} className="w-10 h-10 rounded-full font-black text-xl" style={{ background: '#fff', border: '1.5px solid #f59e0b', color: '#b45309' }}>+</button></div>
              </div>)}
            <button onClick={() => inlinePick('student')} className="pressable w-full h-16 rounded-2xl font-extrabold text-lg inline-flex items-center justify-center gap-3 mb-3" style={{ background: 'linear-gradient(180deg,#3b8ae6,#1f6fc5)', border: '1.5px solid #1a5499', color: '#fff', boxShadow: '0 4px 0 #154a86' }}><Ico n="w_stu" size="1.8rem" />اختيار طالب</button>
            <button onClick={() => inlinePick('team')} className="pressable w-full h-16 rounded-2xl font-extrabold text-lg inline-flex items-center justify-center gap-3" style={{ background: 'linear-gradient(180deg,#34c46a,#16a34a)', border: '1.5px solid #12823b', color: '#fff', boxShadow: '0 4px 0 #0f6e32' }}><Ico n="w_team" size="1.8rem" />اختيار مجموعة</button>
          </div>
        </div>)}
      {hl && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-5 fade-in" style={{ background: 'rgba(0,0,0,.85)' }}>
          {pickWin && <Fireworks />}
          <div className="win-bg relative w-full max-w-xs rounded-3xl text-center text-white pt-12 pb-6 px-5 overflow-hidden" style={{ border: '2px solid rgba(255,255,255,.7)', boxShadow: '0 20px 50px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.6)' }}>
            <button onClick={closePick} aria-label="إغلاق" className="absolute top-3 start-3 w-11 h-11 rounded-full grid place-items-center text-xl font-black active:scale-95" style={{ background: 'rgba(0,0,0,.3)', color: '#fff', border: '1.5px solid rgba(255,255,255,.5)' }}>✕</button>
            <div data-inline-draw-result={pickWin?(hl.team?'team':'student'):undefined} className="text-xs font-bold opacity-80 absolute top-5 inset-x-0">{pickWin ? (hl.team ? 'المجموعة المختارة' : 'الطالب المختار') : '...'}</div>
            <div key={hl.id + (pickWin ? 'w' : '')} className={pickWin ? 'pick-win' : 'pick-slot'}>
              {hl.team
                ? <div className="inline-grid place-items-center rounded-full" style={{ width: 170, height: 170, background: hl.color, boxShadow: '0 0 0 4px rgba(255,255,255,.85), 0 8px 22px rgba(0,0,0,.35)' }}><Ico n="w_team" size="5rem" /></div>
                : <div className="inline-block rounded-full overflow-hidden" style={{ boxShadow: '0 0 0 4px rgba(255,255,255,.85), 0 8px 22px rgba(0,0,0,.35)' }}><Photo s={hl} size={170} show /></div>}
              <div className="font-black mt-4 leading-snug" style={{ fontSize: '1.9rem', minHeight: '3.2rem' }}>{dn(hl.full_name)} {pickWin && !hl.team && <QuickCoin student={hl} />}</div>
              {!hl.team && hl.info?.role && (() => { const r = ROLES.find((x) => x[0] === hl.info.role); return r ? <div className="mt-1 inline-flex items-center gap-1 rounded-full px-3 py-1 bg-white/25 font-bold">{emo(r[2])} {r[1]}</div> : null })()}
            </div>
            {pickWin && (
              <div className="mt-4">
                {timed && !verdict && <div className="font-black tabular-nums" style={{ fontSize: '2.6rem', lineHeight: 1, color: '#fff', textShadow: left <= 3 ? '0 0 14px #fff' : '0 2px 6px rgba(0,0,0,.35)' }}>{left}</div>}
                {verdict ? <div className="font-extrabold text-lg rounded-xl py-2" style={{ background: verdict === 'ok' ? 'rgba(16,185,129,.9)' : 'rgba(127,29,29,.75)', color: '#fff' }}>{verdict === 'ok' ? '✓ إجابة صحيحة، أُضيفت نقطة' : verdict === 'time' ? (hl.team ? 'انتهى الوقت، خُصمت نقطة من المجموعة' : 'انتهى الوقت، خُصمت نقطة منه ومن مجموعته') : (hl.team ? 'إجابة خاطئة، خُصمت نقطة من المجموعة' : 'إجابة خاطئة، خُصمت نقطة منه ومن مجموعته')}</div>
                  : <div className="flex gap-2 mt-3"><button onClick={() => judge('ok', hl)} className="pressable flex-1 h-14 rounded-2xl text-2xl font-black text-white" style={{ background: '#16a34a', border: '1.5px solid #86efac' }}>✓ صح</button><button onClick={() => judge('bad', hl)} className="pressable flex-1 h-14 rounded-2xl text-2xl font-black text-white" style={{ background: '#dc2626', border: '1.5px solid #fca5a5' }}>✗ خطأ</button></div>}
              </div>)}
            {pickWin && <div className="mt-5 flex flex-col items-center gap-2"><button onClick={() => setTimeout(() => inlinePick(), 100)} className="pressable h-12 px-6 rounded-2xl font-extrabold inline-flex items-center gap-2" style={{ background: '#fbbf24', color: '#451a03', border: '1px solid rgba(255,255,255,.6)' }}><Ico n="dice" size="1.3rem" />اختيار مرة أخرى</button><button onClick={() => { closePick(); setPickChoose(true) }} className="pressable h-10 px-5 rounded-xl font-bold text-sm " style={{ border: '1px solid rgba(255,255,255,.6)', color: '#fff', background: 'rgba(0,0,0,.25)' }}>تغيير النوع (فريق / طالب)</button></div>}
          </div>
        </div>)}
      {top && (
        <div className="fixed inset-0 z-[70] bg-black/85 grid place-items-center p-4 fade-in" style={{ backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', cursor: 'pointer', touchAction: 'manipulation' }} onPointerDown={() => setTop(null)} onClick={() => setTop(null)}>
          <Fireworks />
          <div className="vip-card vip-in rounded-3xl pt-5 pb-4 px-5 text-center w-full max-w-sm relative">
            <div className="vip-badge">🏆 الأكثر مشاركة اليوم</div>
            <div className="flex flex-wrap justify-center gap-4 mt-3">
              {top.list.map((s) => (
                <div key={s.id} className="text-center max-w-[11rem]">
                  <div className="vip-photo inline-block"><Photo s={s} size={top.list.length > 1 ? 110 : 160} show /></div>
                  <div className="font-black text-2xl mt-3 leading-snug">{dn(s.full_name)} <QuickCoin student={s} /></div>
                </div>
              ))}
            </div>
            <div className="mt-2 font-bold text-lg">{top.pts} {top.pts === 1 ? 'نقطة' : 'نقاط'} اليوم</div>
            <div className="text-xs mt-1" style={{ opacity: .7 }}>اضغط في أي مكان للإغلاق</div>
          </div>
        </div>
      )}
      {splash && (
        <div className={`fixed inset-0 z-[60] bg-black/85 grid place-items-center p-4 ${splash.out ? 'vip-out' : 'fade-in'}`} style={{ backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)', cursor: 'pointer', touchAction: 'manipulation' }} onPointerDown={closeSplash} onClick={closeSplash}>
          <Fireworks />
          <div className={`vip-card vip-in rounded-3xl pt-5 pb-4 px-5 text-center w-full max-w-sm relative`}>
            <button onPointerDown={closeSplash} onClick={closeSplash} aria-label="إغلاق" className="absolute top-2 start-2 z-20 w-12 h-12 rounded-full grid place-items-center text-2xl font-black" style={{ background: 'rgba(91,26,10,.22)', color: '#5b1a0a', cursor: 'pointer' }}>✕</button>
            <div className="vip-badge"><Ico n="crown" /> VIP</div>
            <div className="text-xs font-bold mt-1" style={{ opacity: .75 }}>{splash.list.length > 1 ? 'طلاب مميزون' : 'طالب مميز'}</div>
            <div className="flex flex-wrap justify-center gap-4 mt-3">
              {splash.list.map((s) => (
                <div key={s.id} className="text-center max-w-[11rem]">
                  <div className="vip-photo inline-block"><Photo s={s} size={splash.list.length > 1 ? 110 : 160} show /></div>
                  <div className="font-black text-2xl mt-3 leading-snug">{dn(s.full_name)} <QuickCoin student={s} /></div>
                  <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); setCert(s) }} className="mt-2 px-4 py-2 rounded-full font-extrabold text-sm" style={{ background: 'linear-gradient(#fff8d6,#f1c850)', border: '2px solid #b8860b', touchAction: 'manipulation', boxShadow: '0 2px 6px rgba(91,26,10,.35)' }}>شهادة شكر لولي الأمر</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {pmsg && <ParentMessage student={pmsg} onClose={() => setPmsg(null)} />}
      {cert && <CertificateModal student={cert} cls={cls?.name} onClose={() => setCert(null)} />}
      {sheet && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center" onClick={sheet === 'indicator-scope' ? undefined : finishPbar}>
          <div role="dialog" aria-label="أدوات الفرق" className="sc-team-sheet bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[90dvh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sc-seat-tools-head"><h2><Ico n={sheet === 'view' ? 'eye' : sheet === 'pcols' ? 'table' : 'w_gear'} /> {sheet === 'indicator-scope' ? 'حفظ تغييرات المؤشرات' : sheet === 'view' ? 'عرض الفرق' : sheet === 'pcols' ? 'أعمدة مؤشر الطالب' : 'أدوات الفرق'}</h2><button type="button" onClick={sheet === 'indicator-scope' ? () => setSheet('view') : finishPbar} aria-label="إغلاق أدوات الفرق"><Ico n="x" /></button></div>
            {sheet === 'view' && <button type="button" role="switch" aria-checked={rotateIndicators} data-indicator-rotation onClick={toggleRotation} className="w-full flex items-center gap-3 border-b border-blue-100 bg-blue-50 px-4 py-3 text-start text-blue-950">
              <span className="sc-seat-tool-icon"><Ico n="refresh" size="19" /></span>
              <span className="flex-1"><span className="block font-extrabold">تدوير المؤشرات</span><span className="block text-xs">الدرجات، ثم النقاط، ثم رصيد العملات. تتبدّل الدوائر كل ٨ ثوانٍ.</span></span>
              <Toggle on={rotateIndicators} />
            </button>}
            {sheet === 'view' && <button type="button" role="switch" aria-checked={showTrio} data-indicator-trio onClick={toggleTrio} className="w-full flex items-center gap-3 border-b border-blue-100 bg-blue-50 px-4 py-3 text-start text-blue-950">
              <span className="sc-seat-tool-icon"><Ico n="grid" size="19" /></span>
              <span className="flex-1"><span className="block font-extrabold">عرض المؤشرات معًا</span><span className="block text-xs">تظهر المؤشرات المختارة بجانب كل طالب دون سحب. أوقفه للتبديل اليدوي: سحب يسار للتالي ويمين للسابق لكل الطلاب.</span></span>
              <Toggle on={showTrio} />
            </button>}
            {sheet === 'view' && <button type="button" role="switch" aria-checked={animateTrio} data-indicator-motion onClick={toggleTrioMotion} className="w-full flex items-center gap-3 border-b border-blue-100 bg-blue-50 px-4 py-3 text-start text-blue-950">
              <span className="sc-seat-tool-icon"><Ico n="refresh" size="19" /></span>
              <span className="flex-1"><span className="block font-extrabold">حركة المؤشرات</span><span className="block text-xs">{reducedMotion && trioMotionChoice === 'system' ? 'تقليل الحركة مفعّل على الجهاز. يمكنك تشغيل الحركة لهذه المؤشرات فقط.' : 'أوقف الحركة لعرض القيم ثابتة.'}</span></span>
              <Toggle on={animateTrio} />
            </button>}
            {sheet === 'view' && trioMotionChoice !== 'system' && <button type="button" data-indicator-motion-system onClick={() => chooseTrioMotion('system')} className="w-full border-b border-blue-100 bg-blue-50 px-4 py-2 text-start text-xs font-bold text-blue-900">استخدم إعداد الحركة في الجهاز</button>}
              {sheet === 'view' && <div className="px-4 py-2" role="group" aria-label="ما يظهر بجانب اسم الطالب">
                <div className="text-sm font-extrabold mb-1.5">ما يظهر بجانب اسم الطالب</div>
                <div className="grid grid-cols-2 gap-1.5">{Object.entries(PBAR).map(([value, label]) => <button key={value} type="button" data-indicator-option={value} aria-pressed={value === 'off' ? !shownOptions.length : shownOptions.includes(value)} onClick={() => requestPbar(value)} className={`rounded-lg py-2 px-1 text-sm font-bold border ${(value === 'off' ? !shownOptions.length : shownOptions.includes(value)) ? 'bg-[#1f6fc5] text-white border-blue-700' : 'bg-white text-[#123c73] border-blue-200'}`}>{label}</button>)}</div>
                <div className="mt-1 text-[11px] font-bold text-slate-500">{classIndicatorsSaved ? 'محفوظ لهذا الفصل فقط' : 'يستخدم إعداد كل الفصول'}</div>
                {pendingPbar && <button type="button" data-indicator-finish onClick={finishPbar} className="mt-2 min-h-[44px] w-full rounded-lg bg-[#1f6fc5] px-3 py-2 text-sm font-extrabold text-white">تم، احفظ تغييرات المؤشرات</button>}
              </div>}
              {sheet === 'indicator-scope' && pendingPbar && <div className="mt-2 rounded-xl border border-blue-200 bg-blue-50 p-2" role="group" aria-label="نطاق حفظ المؤشرات">
                  <div className="text-xs font-extrabold mb-1.5 text-blue-950">تطبيق التغيير على:</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" data-indicator-scope="all" onClick={() => applyPbar('all')} className="rounded-lg py-2 px-1 text-sm font-extrabold bg-[#1f6fc5] text-white border border-blue-700">كل الفصول</button>
                    <button type="button" data-indicator-scope="class" onClick={() => applyPbar('class')} className="rounded-lg py-2 px-1 text-sm font-extrabold bg-white text-[#123c73] border border-blue-300">هذا الفصل فقط</button>
                  </div>
                  <div className="mt-2 flex gap-2"><button type="button" data-indicator-scope="back" onClick={() => setSheet('view')} className="min-h-[44px] flex-1 rounded-lg text-sm font-bold text-blue-800">رجوع للتعديل</button><button type="button" data-indicator-scope="cancel" onClick={() => applyPbar('cancel')} className="min-h-[44px] flex-1 rounded-lg text-sm font-bold text-slate-600">إلغاء التغييرات</button></div>
                </div>}
            {sheet === 'view' && MODES.map(([k, t, ic]) => <Item key={k} icon={ic} text={t} onClick={() => { setM(k); finishPbar() }} right={mode === k && <span className="text-sky-600 text-xl">✓</span>} />)}
            {sheet === 'pcols' && <>
              <div className="px-4 py-2 text-sm text-slate-600">اختر أعمدة الدرجات التي تُحتسب في مؤشر الطالب (المجموع والحد الأقصى).</div>
              <div className="flex gap-2 px-4 pb-2"><button className="flex-1 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold" onClick={() => setAllCols(true)}>تحديد الكل</button><button className="flex-1 py-2 rounded-xl bg-slate-200 text-slate-700 text-sm font-bold" onClick={() => setAllCols(false)}>إلغاء الكل</button></div>
              {idx.columns.length === 0 && <div className="px-4 py-6 text-center text-slate-500">لا توجد أعمدة درجات</div>}
              {idx.columns.map((c) => <Item key={c.id} icon={exCols.includes(c.id) ? 'box' : 'check'} text={`${c.name} (${fmt(c.max_score)})`} onClick={() => toggleCol(c.id)} right={<Toggle on={!exCols.includes(c.id)} />} />)}
              <div className="px-4 py-2 text-sm font-bold text-brand-800">الحد الأقصى للمؤشر: {fmt(barColMax)}</div>
              <Item icon="undo" text="رجوع" onClick={() => setSheet('tools')} />
            </>}
            {sheet === 'tools' && <>
              <Item icon="clock" text="المؤقت" onClick={() => { act('timer'); setSheet(null) }} />
              <Item icon="undo" text="تراجع عن آخر إجراء" onClick={() => { undo(); setSheet(null) }} />
              <Item icon="eye" text="العرض" onClick={() => setSheet('view')} />
              <Item icon="shuffle" text="توزيع عشوائي للأدوار (كل المجموعات)" onClick={() => { rolesAll(); setSheet(null) }} />
              <Item icon="users" text="إنشاء فرق" onClick={() => { setSheet(null); setTab('groups') }} />
              <Item icon={isMuted() ? 'mute' : 'volume'} text="الصوت" onClick={() => { act('mute'); setSheet(null) }} right={<Toggle on={!isMuted()} />} />
              <Item icon="edit" text="تعديل الفصل" onClick={() => { setSheet(null); act('edit') }} />
              <Item icon="plus" text="فصل جديد" onClick={() => { setSheet(null); act('new') }} />
              <Item icon="menu" text="القائمة (كل الصفحات)" onClick={() => { setSheet(null); act('menu') }} />
              <div className="h-3 bg-slate-100" />
              <Item icon="dice" text="اختيار مجموعة عشوائية" onClick={() => { setSheet(null); setWheel('team') }} />
              <Item icon="dice" text="اختيار طالب عشوائي" onClick={() => { setSheet(null); setWheel('student') }} />
              <Item icon="check" text="الكل حاضر" onClick={() => { setAttendance(idx.students.map((s) => s.id), 'present'); toast('تم تحضير الجميع'); setSheet(null) }} />
              <Item icon="trophy" text="الأكثر مشاركة اليوم" onClick={() => { setSheet(null); showTop(false) }} />
              <Item icon="table" text="الأعمدة المحتسبة في المؤشر" onClick={() => setSheet('pcols')} right={<span className="text-xs font-bold text-brand-700">{barCols.length}/{idx.columns.length}</span>} />
              <Item icon="user" text="إظهار تفاصيل الطالب" onClick={() => { const v = !details; setDetails(v); localStorage.setItem('sc-tdetails', v ? '1' : '0') }} right={<Toggle on={details} />} />
              <Item icon="image" text="إظهار صور الطلاب" onClick={() => { const v = !photos; setPhotos(v); localStorage.setItem('sc-tphotos', v ? '1' : '0') }} right={<Toggle on={photos} />} />
              <section className="border-t-2 border-red-200 bg-red-50 mt-3" aria-label="المسح والتصفير">
                <h3 className="px-4 pt-3 text-sm font-extrabold text-red-900">المسح والتصفير</h3>
              <Item danger icon="sparkles" text="مسح سجل الاختيار العشوائي" onClick={() => { if (!confirm(`مسح سجل الاختيار في الفصل «${cls.name}»؟ عدد الطلاب في الفصل: ${idx.students.length}. لا تُحذف بياناتهم.`)) return; saveHist({ s: [], t: [] }); toast('تم مسح سجل الاختيار العشوائي') }} />
              <Item danger icon="x" text="مسح كل الأيقونات" onClick={() => { if (!confirm('مسح كل الأيقونات المحفوظة على هذا الجهاز؟ يشمل هذا جميع الفصول على الجهاز ولا يحذف بيانات الطلاب.')) return; setIcons({}); lsSet('sc-sicons', {}); toast('تم مسح الأيقونات'); setSheet(null) }} />
              <Item danger icon="table" text="مسح نقاط الفرق والسجل" onClick={() => { if (confirm(`تصفير نقاط الفرق ومسح سجل الاختيار في «${cls.name}»؟ عدد الطلاب في الفصل: ${idx.students.length}. تبقى درجات الطلاب ونقاطهم المتراكمة كما هي.`)) { const t = topToday(); idx.groups.forEach((g) => update('sc_groups', g.id, { points: 0 })); saveHist({ s: [], t: [] }); setSheet(null); if (t) showTop(true) } }} />
              </section>
            </>}
          </div>
        </div>
      )}

      {stu && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" onClick={() => setStu(null)}>
          <div className="bg-white rounded-2xl p-4 w-full max-w-sm space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3" onClick={() => { const id = stu.id; setStu(null); openStudent(id) }}><Photo s={stu} size={56} show={photos} /><div><div className="font-bold">{dn(stu.full_name)} <QuickCoin student={stu} compact /> <span className="text-xs text-brand-700">📂</span></div><div className="text-xs text-slate-500">{gOf.get(stu.group_id)?.name || 'بدون فريق'} · {arN(pts.get(stu.id), AR_POINT)}</div></div></div>
            <div className="grid grid-cols-4 gap-2">{[1, 2, 5, -1].map((d) => <button key={d} onClick={() => addPoints(stu, d, true)} className={`py-2 rounded-lg font-bold ${d > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{d > 0 ? '+' : ''}{d === 1 && stu.info?.vip ? '2 VIP' : d}</button>)}</div>
            <button onClick={() => spinPoints(null, (v) => addPoints(stu, v))} className="mt-2 w-full py-2 rounded-lg font-bold bg-amber-100 text-amber-800 inline-flex items-center justify-center gap-2"><Ico n="dice" size="1.2rem" />{spin ? `+${spin.v}` : 'نقاط عشوائية'}</button>
            <button onClick={() => update('sc_students', stu.id, { info: { ...(stu.info || {}), vip: !stu.info?.vip } })} className={'w-full rounded-lg py-2 text-sm font-bold border-2 ' + (stu.info?.vip ? 'bg-amber-300 border-amber-500 text-amber-950' : 'border-amber-300 text-amber-800')}>{stu.info?.vip ? '⭐ VIP (إلغاء)' : '☆ تحديد كـ VIP'}</button>
            {stu.info?.vip && (
              <button onClick={() => { const v = stu; setStu(null); setCert(v) }} className="w-full rounded-lg py-2.5 text-sm font-extrabold flex items-center justify-center gap-2" style={{ background: 'linear-gradient(#fff3b0,#e8b930)', border: '2px solid #b8860b', color: '#4a2f00', boxShadow: '0 2px 6px rgba(120,80,0,.35)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4a2f00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-5 9 5-9 5z" /><path d="M7 11.5V16c0 1.4 2.2 3 5 3s5-1.6 5-3v-4.5" /><path d="M21 9v6" /></svg>
                الشهادة (شكر لولي الأمر)
              </button>
            )}
            <button onClick={() => { const v = stu; setStu(null); setPmsg(v) }} className="w-full rounded-lg py-2.5 text-sm font-extrabold text-white" style={{ background: '#16a34a' }}>رسالة لولي الأمر</button>
            <div className="text-xs text-slate-500">الدور في المجموعة</div>
            <div className="grid grid-cols-2 gap-1.5">{ROLES.map(([k, n, ic]) => <button key={k} onClick={() => setRole(stu, stu.info?.role === k ? null : k)} className={'rounded-lg border py-1.5 text-xs font-semibold ' + (stu.info?.role === k ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-200')}>{ic} {n}</button>)}</div>
            <div className="text-xs text-slate-500">أيقونة</div>
            <div className="flex flex-wrap gap-1.5">{STU_ICONS.map((ic) => <button key={ic} onClick={() => setIcon(stu, icons[stu.id] === ic ? null : ic)} className={`text-xl w-9 h-9 rounded-lg border ${icons[stu.id] === ic ? 'border-blue-600 bg-blue-50' : 'border-slate-200'}`}>{ic}</button>)}</div>
            <div className="flex gap-2">
              <button className="flex-1 rounded-lg border py-2 text-sm" onClick={() => setAttendance([stu.id], absent(stu) ? 'present' : 'absent')}>{absent(stu) ? '✅ حاضر' : '🚫 غائب'}</button>
              <button className="flex-1 rounded-lg border py-2 text-sm" onClick={() => { const id = stu.id; setStu(null); openStudent(id) }}>📂 ملف الطالب</button>
            </div>
            <button className="w-full rounded-lg bg-slate-800 text-white py-2 text-sm" onClick={() => setStu(null)}>تم</button>
          </div>
        </div>
      )}
      {team && (() => { const tg = gOf.get(team.id) || team; return (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center" onClick={() => setTeam(null)}>
          <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-sm overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative px-4 pt-4 pb-3 text-center text-white" style={{ background: `linear-gradient(160deg,${team.color},${team.color}aa)` }}>
              <button onClick={() => setTeam(null)} aria-label="إغلاق" className="absolute top-3 start-3 w-9 h-9 rounded-full grid place-items-center bg-white/25 text-lg font-black">✕</button>
              <div className="text-lg font-extrabold" style={{ textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{team.name}</div>
              <div className="text-5xl font-black leading-tight" style={{ textShadow: '0 2px 6px rgba(0,0,0,.35)' }}>{tg.points || 0}</div>
              <div className="text-xs opacity-90">نقطة</div>
              {spin && <div className="absolute inset-x-0 bottom-2 mx-auto w-fit rounded-full px-5 py-1 text-3xl font-black pop-in" style={{ background: spin.done ? 'linear-gradient(#f9d34c,#c8900b)' : 'rgba(255,255,255,.92)', color: spin.done ? '#4a2f00' : '#0c2a44', boxShadow: '0 4px 14px rgba(0,0,0,.35)' }}>🎲 +{spin.v}</div>}
            </div>
            <div className="p-3 space-y-2.5">
              <div className="grid grid-cols-5 gap-2">{[1, 2, 5, -1].map((d) => <button key={d} onClick={() => addTeam(tg, d)} className={`pressable h-12 rounded-2xl text-xl font-black ${d > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>{d > 0 ? '+' : ''}{d}</button>)}<button aria-label="نقاط عشوائية" onClick={() => spinPoints(tg)} className="pressable h-12 rounded-2xl text-xl font-black bg-amber-100 text-amber-800">🎲</button></div>
              <div className="grid grid-cols-2 gap-2">
                <button className="pressable h-12 rounded-2xl border-2 border-red-200 bg-red-50 text-sm font-bold text-red-800" onClick={() => { const count=idx.students.filter(s=>s.group_id===team.id).length; if (confirm(`تصفير نقاط «${tg.name}» في «${cls.name}»؟ عدد أعضاء الفريق: ${count}. لا تتغيّر الدرجات أو النقاط الفردية.`)) update('sc_groups', team.id, { points: 0 }) }}>↺ تصفير النقاط</button>
                <button className="pressable h-12 rounded-2xl border-2 border-indigo-200 bg-indigo-50 text-indigo-800 text-sm font-bold" onClick={() => { rolesFor(team.id); toast('🎭 تم توزيع الأدوار', 'success') }}>🎭 توزيع الأدوار</button>
              </div>
            </div>
            <button className="block w-full pt-3.5 text-white text-lg font-extrabold active:opacity-90" style={{ background: '#1e293b', paddingBottom: 'max(env(safe-area-inset-bottom), 14px)' }} onClick={() => setTeam(null)}>تم</button>
          </div>
        </div>) })()}
      {multi && <MultiPick wholeClass={idx.students} students={sorted.filter((s) => !absent(s))} groups={idx.groups} hist={hist} saveHist={saveHist} onPoint={(s) => addPoints(s, 1)} onClose={() => setMulti(false)} />}
      {wheel && <StageWheel kind={wheel} setKind={setWheel} cls={cls} students={sorted.filter((s) => !absent(s))} groups={idx.groups} byGroup={byGroup.m} hist={hist} saveHist={saveHist} onPoint={(s) => addPoints(s, 1)} onTeamPoint={(g) => addTeam(g, 1)} onClose={() => setWheel(null)} />}
    </div>
  )
}

const FWC = ['#fde047', '#f87171', '#60a5fa', '#34d399', '#f472b6', '#fb923c']
function Fireworks() {
  const bursts = [[22, 24, 0], [78, 20, 0.45], [50, 12, 0.9], [14, 62, 1.3], [86, 58, 1.7]]
  return (
    <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden" aria-hidden>
      {bursts.map(([x, y, d], b) => Array.from({ length: 14 }, (_, k) => {
        const a = (k / 14) * Math.PI * 2, r = 46 + (k % 3) * 14
        return <i key={b + '-' + k} className="fw-p" style={{ left: x + '%', top: y + '%', background: FWC[(b + k) % FWC.length], '--dx': Math.round(Math.cos(a) * r) + 'px', '--dy': Math.round(Math.sin(a) * r) + 'px', animationDelay: d + 's' }} />
      }))}
    </div>
  )
}

/* ================= stage wheel ================= */
const SLICE = ['#e74c3c', '#3b8fd6', '#9b59b6', '#27ae60', '#f1c40f', '#1abc9c', '#e67e22', '#d35db0', '#5b6fd6', '#2ecc71']
export function StageWheel({ kind, setKind, cls, students, groups, byGroup, hist, saveHist, onPoint, onTeamPoint, onClose }) {
  const [names, setNames] = useState(true)
  const [snd, setSnd] = useState(!isMuted())
  const [showSet, setShowSet] = useState(false)
  const [win, setWin] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const closeWin = () => { if (kind !== 'student') { setWin(null); return } setLeaving(true); setTimeout(() => { setWin(null); setLeaving(false) }, 400) }
  useEffect(()=>{
    if(!win||showSet||leaving)return
    const dismiss=e=>{if(!e.detail?.handled){e.detail.handled=true;closeWin()}}
    window.addEventListener('sc-dismiss-remote-draw',dismiss)
    return()=>window.removeEventListener('sc-dismiss-remote-draw',dismiss)
  },[win,kind,showSet,leaving])
  const [voiceSt, setVoiceSt] = useState('')
  const [spinning, setSpinning] = useState(false)
  const cv = useRef(null), rot = useRef(0), imgs = useRef({}), raf = useRef(null)
  const key = kind === 'team' ? 't' : 's'
  const pool = useMemo(() => {
    const all = kind === 'team' ? groups.filter((g) => (byGroup.get(g.id) || []).length) : students
    const left = all.filter((x) => !hist[key].includes(x.id))
    return left.length ? left : all
  }, [kind, students, groups, hist])
  const label = (x) => (kind === 'team' ? x.name : x.full_name.split(/\s+/).slice(0, 2).join(' '))
  const [prefs] = usePrefs()
  const PAL = (PALETTES[prefs.palette] || PALETTES.bright).list
  const colorOf = (x, i) => (kind === 'team' ? x.color : PAL[i % PAL.length])
  const photoOf = (x) => (kind === 'team' ? null : x.photo)

  const draw = () => {
    const c = cv.current; if (!c) return
    const ctx = c.getContext('2d'), W = c.width, R = W / 2 - 14, n = pool.length, cx = W / 2
    ctx.clearRect(0, 0, W, W)
    ctx.beginPath(); ctx.arc(cx, cx, R + 12, 0, 7); ctx.fillStyle = '#666'; ctx.fill()
    const a0 = (2 * Math.PI) / n
    pool.forEach((x, i) => {
      const a = rot.current + i * a0 - Math.PI / 2 - a0 / 2
      ctx.beginPath(); ctx.moveTo(cx, cx); ctx.arc(cx, cx, R, a, a + a0); ctx.closePath()
      ctx.fillStyle = colorOf(x, i); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke()
      ctx.save(); ctx.translate(cx, cx); ctx.rotate(a + a0 / 2)
      const flip = Math.cos(a + a0 / 2) < 0 // left half: draw upright instead of upside-down
      const pr = Math.min(R * 0.13, (R * a0) / 2.6)
      const img = imgs.current[x.id]
      if (kind === 'student' && R * a0 > 26) {
        ctx.save(); if (flip) { ctx.translate(R - pr - 10, 0); ctx.rotate(Math.PI); ctx.translate(-(R - pr - 10), 0) }
        ctx.beginPath(); ctx.arc(R - pr - 10, 0, pr, 0, 7); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip()
        if (img && img.complete && img.naturalWidth) ctx.drawImage(img, R - 2 * pr - 10, -pr, 2 * pr, 2 * pr)
        else { ctx.fillStyle = '#e5e7eb'; ctx.fillRect(R - 2 * pr - 10, -pr, 2 * pr, 2 * pr); ctx.fillStyle = '#475569'; ctx.font = `bold ${pr * 0.8}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(initials(x.full_name), R - pr - 10, 0) }
        ctx.restore()
      }
      if (names) {
        ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 3
        const fs = Math.max(11, Math.min(26, (R * a0) * 0.42)); ctx.font = `bold ${fs}px Cairo,"IBM Plex Sans Arabic",sans-serif`
        const maxW = R * (kind === 'student' && R * a0 > 26 ? 0.55 : 0.8)
        let t = label(x); while (ctx.measureText(t).width > maxW && t.length > 2) t = t.slice(0, -1)
        const tx = R - (kind === 'student' && R * a0 > 26 ? 2 * pr + 22 : 22), tt = t === label(x) ? t : t + '…'
        if (flip) { ctx.rotate(Math.PI); ctx.textAlign = 'left'; ctx.fillText(tt, -tx, 0) } else ctx.fillText(tt, tx, 0)
      }
      ctx.restore()
    })
    const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, 46); g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#8a8f95')
    ctx.beginPath(); ctx.arc(cx, cx, 44, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.stroke()
    ctx.fillStyle = '#555'; ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', cx, cx + 2)
  }
  useEffect(() => {
    if (kind === 'student') for (const s of pool) if (s.photo && !imgs.current[s.id]) { const im = new Image(); im.onload = () => draw(); im.src = photoSrc(s.photo); imgs.current[s.id] = im }
    draw()
  }, [pool, names, kind])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const spin = () => {
    if (spinning || !pool.length) return
    setWin(null); setSpinning(true)
    const n = pool.length, a0 = (2 * Math.PI) / n
    const pick = Math.floor(Math.random() * n)
    const target = -(pick * a0) // rotation that puts slice `pick` under the top pointer
    const cur = rot.current
    let end = target - Math.ceil((5 + Math.random() * 3)) * 2 * Math.PI
    while (end > cur) end -= 2 * Math.PI
    const dur = prefs.slow ? 7200 : 4200, t0 = performance.now(); let lastTick = Math.floor(-cur / a0)
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, prefs.slow ? 4 : 3)
      rot.current = cur + (end - cur) * e; draw()
      const k = Math.floor((-rot.current + a0 / 2) / a0); if (k !== lastTick) { lastTick = k; if (snd) sfx.tick(k) }
      if (p < 1) raf.current = requestAnimationFrame(step)
      else { setSpinning(false); const w = pool[pick]; setWin(w); if (kind === 'student' && snd) speakName(w.full_name).then(setVoiceSt); const ids = (kind === 'team' ? groups.filter((g) => (byGroup.get(g.id) || []).length) : students).map((x) => x.id); let base = hist[key].filter((id) => ids.includes(id)); if (ids.every((id) => base.includes(id))) { base = []; toast('اكتملت الدورة، بدأت دورة جديدة') } saveHist({ ...hist, [key]: [...base, w.id] }) }
    }
    raf.current = requestAnimationFrame(step)
  }

  useEffect(() => { try { history.pushState({ scWheel: 1 }, '') } catch {} const pop = () => onClose(); const key = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('popstate', pop); window.addEventListener('keydown', key); return () => { window.removeEventListener('popstate', pop); window.removeEventListener('keydown', key); try { if (history.state && history.state.scWheel) history.back() } catch {} } }, [])
  const btn = 'sc-wheel-action shrink-0 rounded-xl grid place-content-center justify-items-center gap-1 text-white active:scale-95'
  const bs = (c) => ({ background: c, boxShadow: '0 4px 0 rgba(0,0,0,.22)' })
  return (
    <Stage>
      <div className="sc-wheel-body absolute inset-0 z-[7] flex flex-col items-center justify-center">
        <div className="sc-wheel-disc relative">
          <div className="absolute left-1/2 -translate-x-1/2 -top-3 z-10 text-4xl text-red-600 drop-shadow" style={{ lineHeight: 1 }}>▼</div>
          <canvas ref={cv} width={720} height={720} onClick={spin} className="w-full h-auto cursor-pointer" />
          <div className={`mx-auto -mt-6 text-center pt-3 pb-1 text-amber-900/80 ${prefs.badgePos === 'top' ? '!absolute left-1/2 -translate-x-1/2 -top-10 !mt-0' : ''} ${{ sm: 'w-1/4 text-xs', md: 'w-1/3 text-sm', lg: 'w-1/2 text-lg font-bold' }[prefs.badgeSize] || 'w-1/3 text-sm'}`} style={{ background: 'linear-gradient(#c8924f,#a8713a)', clipPath: 'polygon(12% 0,88% 0,100% 100%,0 100%)' }}>{cls.name}</div>
        </div>
        <button onClick={spin} disabled={spinning} className="mt-3 rounded-full text-white font-extrabold px-8 py-3 disabled:opacity-60 inline-flex items-center gap-2" style={bs('#2563eb')}><Ico n="dice" size="1.3rem" />{spinning ? '...' : kind === 'team' ? 'لفّ لاختيار مجموعة' : 'لفّ لاختيار طالب'}</button>
      </div>
      <nav className="sc-wheel-bar" aria-label="شريط الروليت">
        <div className="sc-wheel-scroll" dir="rtl">
          <div className="sc-wheel-row">
            {[['menu', 'القائمة', 'menu'], ['classes', 'الرئيسية', 'm_home'], ['cls', 'الفصل', 'm_class'], ['grades', 'الدرجات', 'm_grades'], ['teams', 'الفرق', 'm_teams']].map(([k, lb, ic]) => (
              <button key={k} onClick={() => { if (k === 'teams') onClose(); else window.dispatchEvent(new CustomEvent('sc-nav', { detail: k })) }} aria-label={lb} title={lb} className={btn}>
                {ic === 'menu' ? <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg> : <Ico n={ic} size="26px" />}
                <span aria-hidden="true">{lb}</span>
              </button>
            ))}
            <button className={btn + ' border border-red-300 bg-red-800 disabled:opacity-50'} disabled={spinning || !hist[key].length} onClick={() => { const count = new Set(hist[key]).size; const scope = kind === 'team' ? `عدد الفرق في السجل: ${count}.` : `عدد الطلاب في السجل: ${count}.`; if (!confirm(`تصفير سجل ${kind === 'team' ? 'اختيار الفرق' : 'اختيار الطلاب'} في الصف «${cls.name}»؟ ${scope} لا تتغيّر النقاط أو الدرجات، ولا تُحذف بيانات الطلاب.`)) return; saveHist({ ...hist, [key]: [] }); toast('تم تصفير سجل الاختيار') }} title={`تصفير سجل الاختيار (${hist[key].length})`} aria-label={`تصفير سجل الاختيار (${hist[key].length})`}><Ico n="w_ref" size="26px" /><span aria-hidden="true">تصفير</span></button>
            <button className={btn} onClick={() => setShowSet(true)} title="إعدادات العجلة" aria-label="إعدادات العجلة"><Ico n="w_gear" size="26px" /><span aria-hidden="true">الإعدادات</span></button>
            <button className={btn} onClick={() => { const v = !snd; setSnd(v); setMuted(!v) }} title="الصوت" aria-label="الصوت" aria-pressed={snd}><Ico n={snd ? 'w_vol' : 'w_mute'} size="26px" /><span aria-hidden="true">الصوت</span></button>
            <button className={btn} onClick={() => setNames(!names)} title="إظهار الأسماء" aria-label="إظهار الأسماء" aria-pressed={names}><Ico n={names ? 'w_eye' : 'w_eyeoff'} size="26px" /><span aria-hidden="true">الأسماء</span></button>
            <button className={btn} onClick={() => setKind(kind === 'team' ? 'student' : 'team')} title="تبديل عجلة الفرق / الطلاب" aria-label="تبديل عجلة الفرق / الطلاب"><Ico n={kind === 'team' ? 'w_team' : 'w_stu'} size="26px" /><span aria-hidden="true">تبديل</span></button>
          </div>
        </div>
      </nav>
      {showSet && <WheelSettings onClose={() => setShowSet(false)} />}
      {win && (
        <div className={`absolute inset-0 z-[30] bg-black/85 grid place-items-center p-4 fade-in ${leaving ? 'vip-out' : ''}`} onClick={() => closeWin()}>
          <Fireworks />
          <div className="pop-in win-bg relative rounded-3xl p-6 text-center text-white w-full max-w-sm overflow-hidden" style={{ border: '2px solid rgba(255,255,255,.7)', boxShadow: '0 20px 50px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.6)' }} onClick={(e) => e.stopPropagation()}>
                        {kind === 'student' ? <div className="flex justify-center"><Photo s={win} size={170} show /></div> : <div className="w-40 h-40 rounded-full mx-auto grid place-items-center text-6xl text-white" style={{ background: win.color }}>👥</div>}
            <div className="text-3xl font-extrabold mt-4 leading-snug" style={kind === 'team' ? { color: win.color } : {}}>{kind === 'team' ? win.name : <>{dn(win.full_name)} <QuickCoin student={win} /></>}</div>
            {kind !== 'team' && win.info?.role && (() => { const r = ROLES.find((x) => x[0] === win.info.role); return r ? <div className="mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 bg-white/25 font-bold">{emo(r[2])} {r[1]}</div> : null })()}
            <div className="flex gap-2 mt-4">
              <button className="flex-1 rounded-xl bg-emerald-500 border border-emerald-300 text-white font-extrabold py-3 active:scale-95 shadow" onClick={() => { kind === 'team' ? onTeamPoint(win) : onPoint(win) }}>+1 نقطة</button>
              <button className="flex-1 rounded-xl bg-amber-400 text-amber-950 font-bold py-3" onClick={() => { closeWin(); setTimeout(spin, 450) }}>🎲 التالي</button>
              <button className="flex-1 rounded-xl bg-black/30 border border-white/30 text-white py-3 active:scale-95" onClick={() => closeWin()}>✕ إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </Stage>
  )
}

/* ================= speed challenge: N students from every team, or N from the whole class ================= */
const LOCK0 = 900, LOCKGAP = 420
function MultiPick({ students, wholeClass, groups, hist, saveHist, onPoint, onClose }) {
  const [visualDraw, setVisualDraw] = useState(null)
  const [mode, setMode] = useState(() => localStorage.getItem('sc-multimode') || 'team') // team | class
  const [nT, setNT] = useState(() => Math.max(1, Math.min(20, Number(localStorage.getItem('sc-multin')) || 4)))
  const [nC, setNC] = useState(() => Math.max(1, Math.min(20, Number(localStorage.getItem('sc-multinc')) || 3)))
  const n = mode === 'team' ? nT : nC
  const [picks, setPicks] = useState(null) // [{g, list, pool}]
  const [won, setWon] = useState({})
  const [spin, setSpin] = useState(false)
  const [, setTick] = useState(0)
  const t0 = useRef(0), locked = useRef(0), timer = useRef(null)
  useEffect(() => () => clearInterval(timer.current), [])
  const chMode = (m) => { setMode(m); localStorage.setItem('sc-multimode', m); setPicks(null); setWon({}) }
  const setNN = (v) => { v = Math.max(1, Math.min(20, v)); if (mode === 'team') { setNT(v); localStorage.setItem('sc-multin', String(v)) } else { setNC(v); localStorage.setItem('sc-multinc', String(v)) } }
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x }
  // fair pick from a set of students: unpicked first; when too few are left, a new round starts for this set
  const fair = (mem, cnt, h) => {
    let take = shuffle(mem.filter((s) => !h.includes(s.id))).slice(0, cnt)
    if (take.length < cnt && mem.length > take.length) {
      h = h.filter((id) => !mem.some((s) => s.id === id))
      take = [...take, ...shuffle(mem.filter((s) => !take.some((x) => x.id === s.id))).slice(0, cnt - take.length)]
    }
    return { take, h: [...h, ...take.map((s) => s.id)] }
  }
  const draw = () => {
    if (spin) return
    let h = [...hist.s]
    const out = []
    if (mode === 'team') {
      for (const g of groups) {
        const mem = students.filter((s) => s.group_id === g.id)
        if (!mem.length) continue
        const r = fair(mem, n, h); h = r.h
        out.push({ g, list: r.take, pool: mem })
      }
    } else if (students.length) {
      const r = fair(students, n, h); h = r.h
      for (const s of r.take) out.push({ g: { id: 'all', name: groups.find((g) => g.id === s.group_id)?.name || 'الفصل', color: '#1f6fc5' }, list: [s], pool: students })
    }
    saveHist({ ...hist, s: h }); setPicks(out); setWon({}); setSpin(true)
    t0.current = Date.now(); locked.current = 0
    try { sfx.whoosh() } catch {}
    const total = out.reduce((a, c) => a + c.list.length, 0)
    const maxSlots = Math.max(0, ...out.map((c) => c.list.length))
    clearInterval(timer.current)
    timer.current = setInterval(() => {
      const el = Date.now() - t0.current
      const nl = out.reduce((a, c) => a + c.list.filter((_, i) => el >= LOCK0 + i * LOCKGAP).length, 0)
      if (nl > locked.current) { locked.current = nl; try { sfx.pop(Math.min(nl, 8)) } catch {} } else if (nl < total) { try { sfx.tick(Math.floor(el / 90)) } catch {} }
      setTick((x) => x + 1)
      if (el >= LOCK0 + (maxSlots - 1) * LOCKGAP + 450) { clearInterval(timer.current); setSpin(false); try { sfx.bell() } catch {} }
    }, 90)
  }
  const award = (g, s) => { if (spin || won[g.id]) return; setWon((w) => ({ ...w, [g.id]: s.id })); onPoint(s) }
  const el = Date.now() - t0.current
  const nm = (s) => dn(s.full_name).split(/\s+/).slice(0, 2).join(' ')
  const seg = (m, l) => <button onClick={() => chMode(m)} className={`px-3 py-2 rounded-lg text-sm font-extrabold ${mode === m ? 'text-[#1f6fc5]' : 'text-white'}`} style={mode === m ? { background: '#fff' } : undefined}>{l}</button>
  return (
    <div className="fixed inset-0 z-[60] flex flex-col" dir="rtl" style={{ background: '#fff' }}>
      <div data-ondark className="px-2 pb-2" style={{ background: '#123c73', paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)', borderBottom: '2px solid #1f6fc5' }}>
        <div className="flex items-center gap-1.5 flex-nowrap">
          <button onClick={onClose} aria-label="إغلاق" className="w-10 h-10 shrink-0 rounded-full text-lg font-black text-white active:scale-95" style={{ background: '#1f6fc5', border: '1.5px solid #8db8f0' }}>✕</button>
          <div className="font-extrabold text-white text-[13px] leading-tight shrink-0" style={{ width: 46 }}>تحدي السرعة</div>
          <div className="flex rounded-xl p-0.5 flex-1 min-w-0" style={{ background: '#1f6fc5', border: '1px solid #8db8f0' }}>
            {[['team', 'فريق'], ['class', 'الفصل']].map(([m, l]) => <button key={m} onClick={() => chMode(m)} className={`flex-1 py-2 rounded-lg text-[13px] font-extrabold ${mode === m ? 'text-[#1f6fc5]' : 'text-white'}`} style={mode === m ? { background: '#fff' } : undefined}>{l}</button>)}
          </div>
          <button aria-label="أقل" className="w-9 h-9 shrink-0 rounded-full text-lg font-black text-white active:scale-95" style={{ background: '#1f6fc5', border: '1.5px solid #8db8f0' }} onClick={() => setNN(n - 1)}>−</button>
          <span className="w-4 text-center tabular-nums text-base font-extrabold text-white shrink-0">{n}</span>
          <button aria-label="أكثر" className="w-9 h-9 shrink-0 rounded-full text-lg font-black text-white active:scale-95" style={{ background: '#1f6fc5', border: '1.5px solid #8db8f0' }} onClick={() => setNN(n + 1)}>+</button>
          <button disabled={spin} className="h-10 px-2.5 shrink-0 rounded-xl text-white font-extrabold text-sm active:scale-95 disabled:opacity-60 inline-flex items-center gap-1" style={{ background: '#1f6fc5' }} onClick={draw}><Ico n="dice" size="1.1rem" />{picks ? 'سحب' : 'اسحب'}</button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-b border-blue-100 bg-blue-50 p-2">
        <button type="button" className="min-h-11 rounded-xl bg-white px-3 text-sm font-extrabold text-blue-900" disabled={spin || !wholeClass.length} onClick={() => setVisualDraw('bubbles')}>قرعة الفقاعات</button>
        <button type="button" className="min-h-11 rounded-xl bg-white px-3 text-sm font-extrabold text-blue-900" disabled={spin || !wholeClass.length} onClick={() => setVisualDraw('race')}>سباق سيارات الفصل</button>
      </div>
      {visualDraw === 'race' && <ClassRaceDraw students={wholeClass} onClose={() => setVisualDraw(null)}/>}
      {visualDraw === 'bubbles' && <div className="absolute inset-0 z-[97] bg-blue-50"><BoardBubbleDraw students={wholeClass.map(s=>({id:s.id,name:s.full_name}))} onClose={() => setVisualDraw(null)}/></div>}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col">
        <div className="m-auto w-full">
        {!picks && <div className="text-center text-slate-500 px-6">اختر الطريقة والعدد ثم اضغط «اسحب». لا يتكرر الطالب حتى يُختار الجميع. بعد السحب اضغط على أسرع طالب ليحصل على نقطة.</div>}
        <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          {picks && picks.map(({ g, list, pool }) => (
            <div key={g.id} className="rounded-2xl bg-white overflow-hidden shadow" style={{ border: '2px solid #1f6fc5' }}>
              <div className="px-3 py-1.5 text-white font-extrabold text-center" style={{ background: 'rgba(31,111,197,.62)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', textShadow: '0 1px 3px rgba(0,0,0,.5)' }}>{g.name}</div>
              <div className="p-2 space-y-1.5">
                {list.map((s, i) => {
                  const done = el >= LOCK0 + i * LOCKGAP || !spin
                  const w = won[g.id] === s.id
                  const shown = done ? s : pool[Math.floor(Math.random() * pool.length)]
                  return (
                    <button key={s.id + (done ? 'd' : 'f')} onClick={() => award(g, s)} className={`w-full flex items-center gap-2 rounded-xl px-2 py-1.5 text-start border ${done ? 'mp-lock' : ''} ${!done ? 'bg-slate-100 border-slate-300 text-slate-400' : w ? 'bg-amber-100 border-amber-400' : 'bg-slate-50 border-slate-200'} ${won[g.id] && !w ? 'opacity-50' : ''}`} style={!done ? { filter: 'blur(.6px)' } : undefined}>
                      <Photo s={shown} size={36} show={done} /><span className="flex-1 text-sm font-bold truncate">{nm(shown)}</span>{w && <span className="text-xs font-extrabold text-amber-700 whitespace-nowrap">⚡ +1</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        {picks && !spin && <div className="text-center text-sm text-slate-500 mt-3">اضغط على الأسرع في الإجابة ليحصل على +1</div>}
        </div>
      </div>
    </div>
  )
}
