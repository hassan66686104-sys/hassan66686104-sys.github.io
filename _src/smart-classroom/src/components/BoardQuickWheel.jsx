import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { boardWheelCue as cue } from '../lib/sound'
import './boardQuickWheel.css'
import BoardBubbleDraw from './BoardBubbleDraw'
import ClassRaceDraw from './ClassRaceDraw'
import BoardStudentPicker from './BoardStudentPicker'
import { Ico } from './Icon'

const drawColor = '#a45229'
const choices = [['pick', 'قرعة سريعة', 'dice', drawColor], ['teams', 'الفرق', 'trophy', '#08766a'], ['timer', 'مؤقت سريع', 'clock', '#4e5e9c'], ['lens', 'العدسة', 'search', '#633f87'], ['focus', 'التركيز', 'target', '#7a5b12']]
const sectorNames = {pick:'القرعة',teams:'الفرق',timer:'المؤقت',lens:'العدسة',focus:'التركيز'}
const presets = [[30, '٣٠ ثانية'], [60, 'دقيقة'], [180, '٣ دقائق'], [300, '٥ دقائق']]
const sectorColor = id => choices.find(choice => choice[0] === id)?.[3]
const teamColors = ['#166658','#274990','#99491f','#653f8c','#8d3d5b','#395968']
function teamOrbit(r, count, w, h) {
  if (!count || count > 6) return null
  const cx = (r.left+r.right)/2, cy=(r.top+r.bottom)/2
  const low = Math.min(r.width,r.height)/2
  for (const size of [100,88]) {
    const d = size/2+8, lo = low+d, hi = Math.min(Math.hypot(w,h),lo+size*1.55)
    const spots=[]
    for (let rad=lo; rad<=hi; rad+=size/3) for(let a=0; a<360; a+=10) {
      const ang=a*Math.PI/180, x=cx+Math.cos(ang)*rad,y=cy+Math.sin(ang)*rad
      if(x>=d&&x<=w-d&&y>=d&&y<=h-d) spots.push({x:Math.round(x),y:Math.round(y),size,a,rad})
    }
    for (const seed of spots.slice(0,40)) {
      const chosen=[seed]
      while(chosen.length<count) {
        const k=spots.filter(p=>chosen.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>=size+7)).sort((a,b)=>{
          const score=p=>Math.min(...chosen.map(q=>Math.hypot(p.x-q.x,p.y-q.y)))-2*(p.rad-lo)
          return score(b)-score(a)
        })[0]
        if(!k) break
        chosen.push(k)
      }
      if(chosen.length===count) return chosen.sort((a,b)=>a.a-b.a).map(({x,y,size})=>({x,y,size}))
    }
  }
  return null
}
export default function BoardQuickWheel({ active, full, classId, className, students, teams, addPoints, onAward, onLens, onFocus }) {
  const [open, setOpen] = useState(false), [leaving, setLeaving] = useState(false), [view, setView] = useState('')
  const [bubbles, setBubbles] = useState(false)
  const [race, setRace] = useState(false)
  const [studentPicker, setStudentPicker] = useState(false)
  const returnToWheel = () => { cue('close'); setBubbles(false); setRace(false); setStudentPicker(false); requestAnimationFrame(() => toggle.current?.focus()) }
  const [drawing, setDrawing] = useState(false)
  const motion = useRef([]), closeTimer = useRef(null), collapse = useRef(null)
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  const clearPick = () => { motion.current.forEach(clearTimeout); motion.current = []; setDrawing(false) }
  const choose = id => { if (id === 'lens') { cue('select'); setOpen(false); onLens?.(); return }; if (id === 'focus') { cue('select'); setOpen(false); onFocus?.(); return }; if (view !== id) cue('select'); setView(id) }
  const close = (restoreFocus = true) => { if (closeTimer.current !== null) return; cue('close'); setLeaving(true); closeTimer.current = setTimeout(() => { closeTimer.current = null; setOpen(false); setLeaving(false); if (restoreFocus) requestAnimationFrame(() => toggle.current?.focus()) },reduce() ? 0 : 210) }
  const launch = () => { if (leaving) return; cue('open'); setOpen(true); requestAnimationFrame(() => collapse.current?.focus()) }
  useEffect(() => () => { clearTimeout(closeTimer.current); motion.current.forEach(clearTimeout) }, [])
  const wheel = useRef(null), controls = useRef(null)
  const [controlPos, setControlPos] = useState(null)
  const [orbit, setOrbit] = useState(null)
  const [normalPos, setNormalPos] = useState(null)
  const [fullPos, setFullPos] = useState(null)
  const [pos, setPos] = full ? [fullPos, setFullPos] : [normalPos, setNormalPos]
  const [maxDisk, setMaxDisk] = useState(null)
  const dragRef = useRef(null)
  // The wheel may cross the board boundary, but its draggable centre always
  // stays inside the window so it can never be lost off-screen.
  const clamp = (x, y, width, height, panelWidth, panelHeight) => {
    const m = 48
    const mx = open && view === 'timer' ? Math.max(m, panelWidth * .34) : m
    const cx = Math.max(mx, Math.min(width - mx, x + panelWidth / 2))
    const handleY = panelHeight * (open && view === 'timer' ? .75 : .5)
    const cy = Math.max(m, Math.min(height - m, y + handleY))
    return { x: cx - panelWidth / 2, y: cy - handleY }
  }
  useLayoutEffect(() => {
    const el = wheel.current
    if (!el) return
    const fit = () => {
      setMaxDisk(Math.max(1, Math.min(innerWidth, innerHeight) - 16))
      setPos(p => {
        if (!p) return p
        const q = clamp(p.x, p.y, innerWidth, innerHeight, el.offsetWidth, el.offsetHeight)
        return q.x === p.x && q.y === p.y ? p : q
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    addEventListener('resize', fit)
    return () => { observer.disconnect(); removeEventListener('resize', fit) }
  }, [active, full, open, view, bubbles, setPos])
  const beginDrag = (e, action) => {
    if (e.button !== 0 || !e.isPrimary) return
    const r = wheel.current.getBoundingClientRect()
    dragRef.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false, action, width: r.width, height: r.height }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const moveDrag = (e) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 7) return
    d.moved = true; e.preventDefault()
    setPos(clamp(d.ox + e.clientX - d.sx, d.oy + e.clientY - d.sy, innerWidth, innerHeight, d.width, d.height))
  }
  const endDrag = (e) => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    dragRef.current = null
    if (!d.moved) d.action?.()
  }
  useEffect(() => {
    if (!open || !active || leaving) return
    const outside = e => {
      if (e.composedPath().includes(wheel.current) || e.composedPath().includes(controls.current)) return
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
  useEffect(()=>{
    if(!active||!open||view!=='pick'||!result||drawing||leaving)return
    const dismiss=e=>{
      if(e.detail?.handled)return
      e.detail.handled=true;setResult('');setView('');close(false)
    }
    window.addEventListener('sc-dismiss-remote-draw',dismiss)
    return()=>window.removeEventListener('sc-dismiss-remote-draw',dismiss)
  },[active,open,view,result,drawing,leaving])
  const [finished, setFinished] = useState(false), [duration, setDuration] = useState(0)
  const timerBack = useRef(null)
  const showTools = () => { setView(''); requestAnimationFrame(() => wheel.current?.querySelector('[aria-label="مؤقت سريع"]')?.focus()) }
  const last = useRef({}); const toggle = useRef(null); const announced = useRef(null)
  useEffect(() => {
    clearPick(); setBubbles(false); setRace(false); setStudentPicker(false); setView(''); setResult(''); last.current = {}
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
  const reset = () => { cue('close'); setEnds(null); setFinished(false); setDuration(0) }
  const start = seconds => { cue('timer'); const t = Date.now(); setNow(t); setDuration(seconds); setFinished(false); setEnds(t + seconds * 1000) }
  const seconds = ends === null ? 0 : Math.max(0, Math.ceil((ends - now) / 1000))
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const fill = finished ? 100 : ends !== null && duration > 0 ? Math.max(0, Math.min(100, 100 * (1 - (ends - now) / (duration * 1000)))) : 0
  const timerView = view === 'timer'
  useLayoutEffect(() => {
    const el = controls.current, anchor = wheel.current
    if (!el || !anchor) return
    const place = () => {
      const r = anchor.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight
      const next = view === 'teams' ? teamOrbit(r, teams.length, innerWidth, innerHeight) : null
      setOrbit(old => JSON.stringify(old) === JSON.stringify(next) ? old : next)
      if (next) return
      const edge = 10, gap = 12
      const pin = (v, size, limit) => Math.max(edge, Math.min(limit - size - edge, v))
      let x, y
      if (r.left - gap - w >= edge) { x = r.left - gap - w; y = r.top + (r.height - h) / 2 }
      else if (r.right + gap + w <= innerWidth - edge) { x = r.right + gap; y = r.top + (r.height - h) / 2 }
      else { x = r.left + (r.width - w) / 2; y = r.top - h - gap >= edge ? r.top - h - gap : r.bottom + gap }
      const left = pin(x, w, innerWidth), top = pin(y, h, innerHeight)
      setControlPos(old => old?.left === left && old?.top === top ? old : { left, top })
    }
    place()
    const ro = new ResizeObserver(place); ro.observe(el); ro.observe(anchor)
    addEventListener('resize', place); addEventListener('scroll', place, true)
    return () => { ro.disconnect(); removeEventListener('resize', place); removeEventListener('scroll', place, true) }
  }, [active, open, view, full, pos, bubbles, teams.length])
  useEffect(() => { if (open && timerView) timerBack.current?.focus({preventScroll:true}) }, [open, timerView])
  if (!active) return null
  if (studentPicker) return <BoardStudentPicker students={students} onAward={id=>onAward?.(classId,id)} onClose={returnToWheel}/>
  if (race) return <ClassRaceDraw students={students} onClose={returnToWheel}/>
  if (bubbles && students.length) return <BoardBubbleDraw students={students} onClose={returnToWheel}/>
  return <div ref={wheel} data-board-wheel dir="rtl" className={(pos ? "fixed" : "absolute") + " z-[92] flex max-w-[calc(100%-1rem)] flex-col items-start gap-2 " + (pos ? "" : "bottom-2 md:bottom-4 right-2 md:right-4")} style={{ ...(pos ? { left: pos.x, top: pos.y } : {}), ...(maxDisk ? { "--sc-wheel-max-disk": `${maxDisk}px` } : {}) }} onPointerDown={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); close() } }}>
    {open && <section id="sc-board-quick-panel" aria-label="أدوات السبورة السريعة" data-leaving={leaving ? 'true' : undefined} className="sc-wheel-layout flex max-w-full flex-wrap items-end gap-2" dir="rtl">
      <div data-board-wheel-radial className="sc-wheel-disk relative shrink-0">
        {timerView ? <div className="sc-wheel-water-clock" onPointerDown={e => beginDrag(e)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => { dragRef.current = null }} data-board-water-clock data-fill={fill.toFixed(2)} data-running={ends !== null ? 'true' : undefined} data-full={finished ? 'true' : undefined} style={{'--sc-water-level':`${fill}%`}}>
          <div className="sc-wheel-water-track" aria-hidden="true">
            <div className="sc-wheel-water-body"><svg className="sc-wheel-water-wave" viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M0 7 Q25 0 50 7 T100 7 T150 7 T200 7 V14 H0Z" fill="currentColor"/></svg></div>
          </div>
          <div className="sc-wheel-water-time" role="timer" aria-label="الوقت المتبقي"><bdi data-board-timer>{time}</bdi>{finished && <span role="status">انتهى الوقت</span>}</div>
        </div> : <>
        <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 h-full w-full drop-shadow-lg">
          <defs>
            <radialGradient id="sc-wheel-rim" cx="34%" cy="18%" r="85%"><stop stopColor="#395278"/><stop offset=".55" stopColor="#233451"/><stop offset="1" stopColor="#111b30"/></radialGradient>
            {choices.map(([id, , , color]) => <linearGradient key={id} id={`sc-wheel-${id}`} x2=".72" y2="1"><stop stopColor={color}/><stop offset="1" stopColor={color} stopOpacity=".76"/></linearGradient>)}
          </defs>
          <circle cx="120" cy="120" r="117" fill="url(#sc-wheel-rim)" stroke="#f2cb9d" strokeWidth="1.3"/>
          <circle cx="120" cy="120" r="102" fill="#fff"/>
          {choices.map(([id, , , color], i) => {
            const at = (angle, radius) => { const r = angle * Math.PI / 180; return `${120 + radius * Math.cos(r)} ${120 + radius * Math.sin(r)}` }
            const step = 360 / choices.length; const a = -90 + i * step + 1.1, b = -90 + (i + 1) * step - 1.1
            return <g key={id} className="sc-wheel-segment" data-selected={view===id} onClick={() => choose(id)}>
              <path d={`M${at(a,35)} L${at(a,98)} A98 98 0 0 1 ${at(b,98)} L${at(b,35)} A35 35 0 0 0 ${at(a,35)} Z`} fill="#102952"/>
              <path d={`M${at(a,35)} L${at(a,98)} A98 98 0 0 1 ${at(b,98)} L${at(b,35)} A35 35 0 0 0 ${at(a,35)} Z`} fill={`url(#sc-wheel-${id})`}/>
              <circle cx={at((a+b)/2,110).split(' ')[0]} cy={at((a+b)/2,110).split(' ')[1]} r={view===id ? 5.3 : 3.9} fill={color} stroke="white" strokeWidth="1.75"/>
            </g>
          })}
          <circle cx="120" cy="120" r="34" fill="#1a2741" stroke="#fff" strokeWidth="3"/>
        </svg>
        {choices.map(([id, label, icon], i) => {
          const angle = (-90 + (i + .5) * (360 / choices.length)) * Math.PI / 180
          return <button key={id} type="button" aria-label={label} aria-pressed={view === id} style={{left:`${50 + 29 * Math.cos(angle)}%`,top:`${50 + 29 * Math.sin(angle)}%`,translate:'-50% -50%'}} className="sc-wheel-sector-label absolute grid min-h-11 min-w-11 place-items-center content-center gap-0.5 rounded-xl px-1 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={() => choose(id)}><span aria-hidden="true" className="grid place-items-center"><Ico n={icon} size="clamp(18px, 3.4dvh, 34px)"/></span><span className="whitespace-nowrap text-[clamp(10px,1.82dvh,18px)] font-extrabold">{sectorNames[id]}</span></button>
        })}
        </>}
        <button ref={collapse} type="button" aria-label="تصغير الأدوات السريعة" onClick={(e) => { if (e.detail === 0) close() }} onPointerDown={(e) => beginDrag(e, () => close())} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => { dragRef.current = null }} className={"sc-wheel-center absolute z-[2] left-1/2 grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-black text-white " + (timerView ? "sc-wheel-water-collapse top-[76%] text-xl" : "top-1/2 text-3xl")}>−</button>
      </div>
    </section>}
    {open && ['pick', 'teams', 'timer'].includes(view) && createPortal(<div ref={controls} className={'sc-wheel-floating-controls' + (view==='teams' ? ' sc-wheel-team-float' : '') + (view==='teams' && orbit ? ' sc-wheel-orbit' : '')} dir="rtl" style={view==='teams' && orbit ? undefined : controlPos || {visibility:'hidden'}} data-leaving={leaving || undefined}>
      {view === 'pick' && <div dir="rtl" className="sc-wheel-draw" data-board-quick-draw role="group" aria-label={`قرعة سريعة${className ? ` · ${className}` : ''}`} style={{'--sc-draw-color':drawColor}}>
        <div className="sc-wheel-draw-choices">
          <button type="button" className="sc-wheel-draw-choice" disabled={drawing || !students.length} onClick={() => { setOpen(false); setStudentPicker(true) }}><Ico n="m_class" size="1.18em" aria-hidden="true"/><span>اختر طالبًا</span></button>
          <button type="button" className="sc-wheel-draw-choice" disabled={drawing || !teams.length} onClick={() => pick('team', teams)}><Ico n="trophy" size="1.18em" aria-hidden="true"/><span>اختر فريقًا</span></button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
        <button type="button" className="min-h-11 flex-1 rounded-lg bg-blue-800 px-2 text-sm font-extrabold text-white disabled:opacity-50" disabled={!students.length || drawing} onClick={() => { setOpen(false); setBubbles(true) }}>قرعة الفقاعات</button>
        <button type="button" data-board-open-race className="min-h-11 flex-1 rounded-lg bg-blue-800 px-2 text-sm font-extrabold text-white disabled:opacity-50" disabled={!students.length || drawing} onClick={() => { setOpen(false); setRace(true) }}>سباق سيارات الفصل</button>
        </div>
        <output data-board-pick aria-live={drawing ? 'off' : 'polite'} data-spinning={drawing ? 'true' : undefined} className="sc-wheel-result block break-words text-center font-extrabold">{result || (!students.length && !teams.length ? 'لا طلاب أو فرق في الصف الحالي.' : '')}</output>
      </div>}
      {view === 'teams' && <div dir="rtl" className="sc-wheel-draw sc-wheel-side-group" data-board-quick-teams style={{'--sc-draw-color':sectorColor('teams')}}>
        {teams.length ? <ul className="sc-wheel-team-circles" aria-label="نقاط الفرق">{teams.map((g,i) => <li key={g.id} data-board-team-row className="sc-wheel-draw-choice sc-wheel-team-circle" style={{'--sc-draw-color':teamColors[i%teamColors.length], ...(orbit?.[i] ? {left:orbit[i].x,top:orbit[i].y,width:orbit[i].size} : {})}}>
          <b className="sc-wheel-team-name" title={g.name}>{g.name}</b><bdi data-board-team-points className="tabular-nums">{g.points}</bdi>
          <div className="sc-wheel-team-actions">
            <button type="button" aria-label={`أضف نقطة إلى ${g.name}`} onClick={() => { addPoints(g.id, 1); cue('add') }}><bdi>+1</bdi></button>
            <button type="button" disabled={!g.points} aria-label={`اخصم نقطة من ${g.name}`} onClick={() => { addPoints(g.id, -1); cue('subtract') }}><bdi>−1</bdi></button>
          </div>
        </li>)}</ul> : <p className="sc-wheel-side-note">لا فرق في الصف الحالي.</p>}
      </div>}
      {timerView && <div dir="rtl" className="sc-wheel-water-tools" data-board-quick-timer role="group" aria-label="ضبط المؤقت">
        <label htmlFor="sc-wheel-duration">مدة المؤقت</label>
        <select id="sc-wheel-duration" value={duration || ''} onChange={e => e.target.value && start(Number(e.target.value))}>
          <option value="">اختر المدة</option>{presets.map(([n, label]) => <option key={n} value={n}>{label}</option>)}
        </select>
        <div className="sc-wheel-water-actions">
          <button ref={timerBack} type="button" onClick={showTools}>رجوع للأدوات</button>
          {(ends !== null || finished) && <button type="button" onClick={reset} aria-label="إيقاف المؤقت">إيقاف</button>}
        </div>
      </div>}
    </div>, document.fullscreenElement || document.body)}
    {!open && <button ref={toggle} type="button" data-board-wheel-toggle onClick={(e) => { if (e.detail === 0) launch() }} onPointerDown={(e) => beginDrag(e, launch)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => { dragRef.current = null }} aria-expanded={open} aria-controls={open ? 'sc-board-quick-panel' : undefined} aria-label={open ? 'تصغير الأدوات السريعة' : 'فتح الأدوات السريعة'} className="sc-wheel-launch grid place-items-center rounded-full px-2 text-xl font-black text-white">{ends !== null ? <bdi className="text-sm tabular-nums">{time}</bdi> : <span aria-hidden="true" className="grid place-items-center"><svg width="29" height="29" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 14V3a11 11 0 0 1 9.53 16.5Z" fill="#b79cff"/><path d="M14 14 23.53 19.5a11 11 0 0 1-19.06 0Z" fill="#56e6c4"/><path d="M14 14 4.47 19.5A11 11 0 0 1 14 3Z" fill="#6dbdff"/><circle cx="14" cy="14" r="3.6" fill="white"/></svg></span>}</button>}
  </div>
}
