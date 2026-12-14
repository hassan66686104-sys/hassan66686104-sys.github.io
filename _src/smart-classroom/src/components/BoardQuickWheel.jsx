import { useEffect, useRef, useState } from 'react'
import { boardWheelCue as cue } from '../lib/sound'
import './boardQuickWheel.css'
import BoardBubbleDraw from './BoardBubbleDraw'
import { Ico } from './Icon'

const choices = [['pick', 'قرعة سريعة', 'dice', '#a45229'], ['teams', 'الفرق', 'trophy', '#08766a'], ['timer', 'مؤقت سريع', 'clock', '#4e5e9c'], ['lens', 'العدسة', 'search', '#633f87']]
const teamCardColors = ['#2563eb', '#16a34a', '#ea7a1a', '#7c3aed', '#dc2638']
const sectorNames = {pick:'القرعة',teams:'الفرق',timer:'المؤقت',lens:'العدسة'}
const presets = [[30, '٣٠ ثانية'], [60, 'دقيقة'], [180, '٣ دقائق'], [300, '٥ دقائق']]
const quickBtn = 'min-h-11 rounded-xl border border-blue-200 bg-white px-2 py-1.5 font-bold text-[#154781]'
export default function BoardQuickWheel({ active, classId, className, students, teams, addPoints, onLens }) {
  const [open, setOpen] = useState(false), [leaving, setLeaving] = useState(false), [view, setView] = useState('')
  const [bubbles, setBubbles] = useState(false)
  const returnToWheel = () => { cue('close'); setBubbles(false); requestAnimationFrame(() => toggle.current?.focus()) }
  const [drawing, setDrawing] = useState(false)
  const motion = useRef([]), closeTimer = useRef(null), collapse = useRef(null)
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const clearPick = () => { motion.current.forEach(clearTimeout); motion.current = []; setDrawing(false) }
  const choose = id => { if (id === 'lens') { cue('select'); setOpen(false); onLens?.(); return }; if (view !== id) cue('select'); setView(id) }
  const close = (restoreFocus = true) => { if (closeTimer.current !== null) return; cue('close'); setLeaving(true); closeTimer.current = setTimeout(() => { closeTimer.current = null; setOpen(false); setLeaving(false); if (restoreFocus) requestAnimationFrame(() => toggle.current?.focus()) },reduce() ? 0 : 210) }
  const launch = () => { if (leaving) return; cue('open'); setOpen(true); requestAnimationFrame(() => collapse.current?.focus()) }
  useEffect(() => () => { clearTimeout(closeTimer.current); motion.current.forEach(clearTimeout) }, [])
  const wheel = useRef(null)
  useEffect(() => {
    if (!open || !active || leaving) return
    const outside = e => {
      if (e.composedPath().includes(wheel.current)) return
      // A click to dismiss the wheel must not leave a pen mark on the board.
      if (e.target instanceof HTMLCanvasElement && e.target.closest('[data-board-stage]')) {
        e.preventDefault(); e.stopPropagation()
      }
      close(false)
    }
    document.addEventListener('pointerdown', outside, true)
    return () => document.removeEventListener('pointerdown', outside, true)
  }, [open, active, leaving])
  const [result, setResult] = useState(''), [ends, setEnds] = useState(null), [now, setNow] = useState(Date.now)
  const [finished, setFinished] = useState(false)
  const last = useRef({}); const toggle = useRef(null); const announced = useRef(null)
  useEffect(() => {
    clearPick(); setBubbles(false); setView(''); setResult(''); last.current = {}
  }, [classId])
  useEffect(() => {
    if (ends === null) return
    const tick = () => {
      const t = Date.now(); setNow(t)
      if (t >= ends) { setFinished(true); setEnds(null); if (announced.current !== ends) { announced.current = ends; cue('finish') } }
    }
    tick(); const timer = setInterval(tick, 250); window.addEventListener('pageshow', tick); document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); window.removeEventListener('pageshow', tick); document.removeEventListener('visibilitychange', tick) }
  }, [ends])
  const pick = (type, list) => {
    const pool = list.length > 1 ? list.filter(x => x.id !== last.current[type]) : list
    const chosen = pool[Math.floor(Math.random() * pool.length)]
    if (!chosen || drawing) return
    const done = () => { last.current[type] = chosen.id; setResult(chosen.name); setDrawing(false); cue('result') }
    if (reduce() || list.length === 1) { done(); return }
    setDrawing(true)
    const offsets = [0, 65, 145, 242, 365, 521]
    motion.current = offsets.map((ms,i) => setTimeout(() => { setResult(list[(i + list.findIndex(x=>x.id===chosen.id) + 1) % list.length].name); cue('tick',i) },ms))
    motion.current.push(setTimeout(done,720))
  }
  const reset = () => { cue('close'); setEnds(null); setFinished(false) }
  const start = seconds => { cue('timer'); const t = Date.now(); setNow(t); setFinished(false); setEnds(t + seconds * 1000) }
  const seconds = ends === null ? 0 : Math.max(0, Math.ceil((ends - now) / 1000))
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  if (!active) return null
  if (bubbles && students.length) return <BoardBubbleDraw students={students} onClose={returnToWheel}/>
  return <div ref={wheel} data-board-wheel dir="rtl" className="absolute bottom-2 right-2 z-[92] flex max-w-[calc(100%-1rem)] flex-col items-start gap-2 md:bottom-4 md:right-4" onPointerDown={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); close() } }}>
    {open && <section id="sc-board-quick-panel" aria-label="أدوات السبورة السريعة" data-leaving={leaving ? 'true' : undefined} className="sc-wheel-layout flex max-w-full flex-wrap items-end gap-2 lg:flex-nowrap" dir="ltr">
      {view && <div key={view} dir="rtl" className="sc-wheel-card order-2 w-[17rem] max-w-full overflow-auto rounded-2xl border border-blue-200 bg-[#f3f8ff] p-2.5 text-[#123c73] shadow-xl lg:order-none" style={{maxHeight:'min(38dvh, 19rem)'}}>
      <p className="px-1 text-sm font-extrabold">{choices.find(c => c[0] === view)?.[1]}{className ? ` · ${className}` : ''}</p>
      {view === 'pick' && <div className="mt-2"><div className="grid grid-cols-2 gap-1"><button type="button" disabled={drawing || !students.length} className={quickBtn+' disabled:opacity-50'} onClick={() => { setOpen(false); setBubbles(true) }}>اختر طالبًا</button><button type="button" disabled={drawing || !teams.length} className={quickBtn+' disabled:opacity-50'} onClick={() => pick('team', teams)}>اختر فريقًا</button></div><output data-board-pick aria-live={drawing ? 'off' : 'polite'} data-spinning={drawing ? 'true' : undefined} className="sc-wheel-result mt-2 block break-words text-center font-extrabold">{result || (!students.length && !teams.length ? 'لا طلاب أو فرق في الصف الحالي.' : '')}</output></div>}
      {view === 'teams' && <ul className="mt-2 grid gap-1" aria-label="نقاط الفرق">{teams.length ? teams.map(g => <li key={g.id} data-board-team-row className="sc-wheel-team-row flex items-center gap-1 rounded-xl p-1.5" style={{'--sc-team-saved':g.color,'--sc-team-vivid':teamCardColors[g.rosterIndex % teamCardColors.length]}}><b className="min-w-0 flex-1 break-words text-sm">{g.name}</b><bdi data-board-team-points className="px-1 tabular-nums">{g.points}</bdi><button type="button" className={quickBtn+' min-w-11'} aria-label={`أضف نقطة إلى ${g.name}`} onClick={() => { addPoints(g.id, 1); cue('add') }}><bdi>+1</bdi></button><button type="button" className={quickBtn+' min-w-11 disabled:opacity-50'} disabled={!g.points} aria-label={`اخصم نقطة من ${g.name}`} onClick={() => { addPoints(g.id, -1); cue('subtract') }}><bdi>−1</bdi></button></li>) : <li className="px-1 text-sm">لا فرق في الصف الحالي.</li>}</ul>}
      {view === 'timer' && <div className="mt-2 text-center"><bdi data-board-timer className="block text-3xl font-black tabular-nums">{time}</bdi>{finished && <p role="status" className="font-bold">انتهى الوقت</p>}<div className="mt-2 grid grid-cols-2 gap-1">{presets.map(([n, label]) => <button key={n} type="button" className={quickBtn} onClick={() => start(n)}>{label}</button>)}</div>{(ends !== null || finished) && <button type="button" className={'mt-1 '+quickBtn} onClick={reset}>إيقاف المؤقت</button>}</div>}
      </div>}
      <div data-board-wheel-radial className="sc-wheel-disk relative shrink-0">
        <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 h-full w-full drop-shadow-lg">
          <defs>
            <radialGradient id="sc-wheel-rim" cx="34%" cy="18%" r="85%"><stop stopColor="#395278"/><stop offset=".55" stopColor="#233451"/><stop offset="1" stopColor="#111b30"/></radialGradient>
            {choices.map(([id, , , color]) => <linearGradient key={id} id={`sc-wheel-${id}`} x2=".72" y2="1"><stop stopColor={color}/><stop offset="1" stopColor={color} stopOpacity=".76"/></linearGradient>)}
          </defs>
          <circle cx="120" cy="120" r="117" fill="url(#sc-wheel-rim)" stroke="#f2cb9d" strokeWidth="1.3"/>
          <circle cx="120" cy="120" r="102" fill="#fff"/>
          {choices.map(([id, , , color], i) => {
            const at = (angle, radius) => { const r = angle * Math.PI / 180; return `${120 + radius * Math.cos(r)} ${120 + radius * Math.sin(r)}` }
            const a = -90 + i * 90 + 1.1, b = i * 90 - 1.1
            return <g key={id} className="sc-wheel-segment" data-selected={view===id} onClick={() => choose(id)}>
              <path d={`M${at(a,35)} L${at(a,98)} A98 98 0 0 1 ${at(b,98)} L${at(b,35)} A35 35 0 0 0 ${at(a,35)} Z`} fill="#102952"/>
              <path d={`M${at(a,35)} L${at(a,98)} A98 98 0 0 1 ${at(b,98)} L${at(b,35)} A35 35 0 0 0 ${at(a,35)} Z`} fill={`url(#sc-wheel-${id})`}/>
              <circle cx={at((a+b)/2,110).split(' ')[0]} cy={at((a+b)/2,110).split(' ')[1]} r={view===id ? 5.3 : 3.9} fill={color} stroke="white" strokeWidth="1.75"/>
            </g>
          })}
          <circle cx="120" cy="120" r="34" fill="#1a2741" stroke="#fff" strokeWidth="3"/>
        </svg>
        {choices.map(([id, label, icon], i) => {
          const angle = (-45 + i * 90) * Math.PI / 180
          return <button key={id} type="button" aria-label={label} aria-pressed={view === id} style={{left:`${50 + 29 * Math.cos(angle)}%`,top:`${50 + 29 * Math.sin(angle)}%`,translate:'-50% -50%'}} className="sc-wheel-sector-label absolute grid min-h-11 min-w-11 place-items-center content-center gap-0.5 rounded-xl px-1 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={() => choose(id)}><span aria-hidden="true" className="grid place-items-center"><Ico n={icon} size="clamp(18px, 3.4dvh, 34px)"/></span><span className="whitespace-nowrap text-[clamp(10px,1.82dvh,18px)] font-extrabold">{sectorNames[id]}</span></button>
        })}
        <button ref={collapse} type="button" aria-label="تصغير الأدوات السريعة" onClick={() => close()} className="sc-wheel-center absolute z-[2] left-1/2 top-1/2 grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-3xl font-black text-white">−</button>
      </div>
    </section>}
    {!open && <button ref={toggle} type="button" data-board-wheel-toggle onClick={launch} aria-expanded={open} aria-controls={open ? 'sc-board-quick-panel' : undefined} aria-label={open ? 'تصغير الأدوات السريعة' : 'فتح الأدوات السريعة'} className="sc-wheel-launch grid place-items-center rounded-full px-2 text-xl font-black text-white">{ends !== null ? <bdi className="text-sm tabular-nums">{time}</bdi> : <span aria-hidden="true" className="grid place-items-center"><svg width="29" height="29" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 14V3a11 11 0 0 1 9.53 16.5Z" fill="#b79cff"/><path d="M14 14 23.53 19.5a11 11 0 0 1-19.06 0Z" fill="#56e6c4"/><path d="M14 14 4.47 19.5A11 11 0 0 1 14 3Z" fill="#6dbdff"/><circle cx="14" cy="14" r="3.6" fill="white"/></svg></span>}</button>}
  </div>
}
