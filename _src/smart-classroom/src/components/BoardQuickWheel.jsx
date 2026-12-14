import { useEffect, useRef, useState } from 'react'
import { sfx } from '../lib/sound'
import { Ico } from './Icon'

const choices = [['pick', 'قرعة سريعة', 'dice', '#7040bb'], ['teams', 'الفرق', 'trophy', '#087960'], ['timer', 'مؤقت سريع', 'clock', '#1759a8']]
const presets = [[30, '٣٠ ثانية'], [60, 'دقيقة'], [180, '٣ دقائق'], [300, '٥ دقائق']]
const quickBtn = 'min-h-11 rounded-xl border border-blue-200 bg-white px-2 py-1.5 font-bold text-[#154781]'
export default function BoardQuickWheel({ active, classId, className, students, teams, addPoints }) {
  const [open, setOpen] = useState(false), [view, setView] = useState('')
  const [result, setResult] = useState(''), [ends, setEnds] = useState(null), [now, setNow] = useState(Date.now)
  const [finished, setFinished] = useState(false)
  const last = useRef({}); const toggle = useRef(null); const announced = useRef(null)
  useEffect(() => {
    setView(''); setResult(''); last.current = {}
  }, [classId])
  useEffect(() => {
    if (ends === null) return
    const tick = () => {
      const t = Date.now(); setNow(t)
      if (t >= ends) { setFinished(true); setEnds(null); if (announced.current !== ends) { announced.current = ends; sfx.chime() } }
    }
    tick(); const timer = setInterval(tick, 250); window.addEventListener('pageshow', tick); document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(timer); window.removeEventListener('pageshow', tick); document.removeEventListener('visibilitychange', tick) }
  }, [ends])
  const pick = (type, list) => {
    const pool = list.length > 1 ? list.filter(x => x.id !== last.current[type]) : list
    const chosen = pool[Math.floor(Math.random() * pool.length)]
    if (chosen) { last.current[type] = chosen.id; setResult(chosen.name) }
  }
  const reset = () => { setEnds(null); setFinished(false) }
  const start = seconds => { const t = Date.now(); setNow(t); setFinished(false); setEnds(t + seconds * 1000) }
  const seconds = ends === null ? 0 : Math.max(0, Math.ceil((ends - now) / 1000))
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  if (!active) return null
  return <div data-board-wheel dir="rtl" className="absolute bottom-2 right-2 z-[92] flex max-w-[calc(100%-1rem)] flex-col items-start gap-2 md:bottom-4 md:right-4" onPointerDown={e => e.stopPropagation()} onKeyDown={e => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); requestAnimationFrame(() => toggle.current?.focus()) } }}>
    {open && <section id="sc-board-quick-panel" aria-label="أدوات السبورة السريعة" className="flex max-w-full flex-wrap items-end gap-2 lg:flex-nowrap" dir="ltr">
      {view && <div dir="rtl" className="order-2 w-[17rem] max-w-full overflow-auto rounded-2xl border border-blue-200 bg-[#f3f8ff] p-2.5 text-[#123c73] shadow-xl lg:order-none" style={{maxHeight:'min(38dvh, 19rem)'}}>
      <p className="px-1 text-sm font-extrabold">{choices.find(c => c[0] === view)?.[1]}{className ? ` · ${className}` : ''}</p>
      {view === 'pick' && <div className="mt-2"><div className="grid grid-cols-2 gap-1"><button type="button" disabled={!students.length} className={quickBtn+' disabled:opacity-50'} onClick={() => pick('student', students)}>اختر طالبًا</button><button type="button" disabled={!teams.length} className={quickBtn+' disabled:opacity-50'} onClick={() => pick('team', teams)}>اختر فريقًا</button></div><output data-board-pick aria-live="polite" className="mt-2 block break-words text-center font-extrabold">{result || (!students.length && !teams.length ? 'لا طلاب أو فرق في الصف الحالي.' : '')}</output></div>}
      {view === 'teams' && <ul className="mt-2 grid gap-1" aria-label="نقاط الفرق">{teams.length ? teams.map(g => <li key={g.id} className="flex items-center gap-1 rounded-xl bg-white p-1.5"><b className="min-w-0 flex-1 break-words text-sm">{g.name}</b><bdi data-board-team-points className="px-1 tabular-nums">{g.points}</bdi><button type="button" className={quickBtn+' min-w-11'} aria-label={`أضف نقطة إلى ${g.name}`} onClick={() => addPoints(g.id, 1)}><bdi>+1</bdi></button><button type="button" className={quickBtn+' min-w-11 disabled:opacity-50'} disabled={!g.points} aria-label={`اخصم نقطة من ${g.name}`} onClick={() => addPoints(g.id, -1)}><bdi>−1</bdi></button></li>) : <li className="px-1 text-sm">لا فرق في الصف الحالي.</li>}</ul>}
      {view === 'timer' && <div className="mt-2 text-center"><bdi data-board-timer className="block text-3xl font-black tabular-nums">{time}</bdi>{finished && <p role="status" className="font-bold">انتهى الوقت</p>}<div className="mt-2 grid grid-cols-2 gap-1">{presets.map(([n, label]) => <button key={n} type="button" className={quickBtn} onClick={() => start(n)}>{label}</button>)}</div>{(ends !== null || finished) && <button type="button" className={'mt-1 '+quickBtn} onClick={reset}>إيقاف المؤقت</button>}</div>}
      </div>}
      <div data-board-wheel-radial className="relative shrink-0" style={{width:'clamp(156px, 32dvh, 290px)', aspectRatio:'1'}}>
        <svg aria-hidden="true" viewBox="0 0 240 240" className="absolute inset-0 h-full w-full drop-shadow-lg">
          <circle cx="120" cy="120" r="117" fill="#123c73" stroke="white" strokeWidth="3"/>
          {choices.map(([id, , , color], i) => {
            const at = angle => { const r = angle * Math.PI / 180; return `${120 + 103 * Math.cos(r)} ${120 + 103 * Math.sin(r)}` }
            return <path key={id} d={`M120 120 L${at(-90 + i * 120)} A103 103 0 0 1 ${at(30 + i * 120)} Z`} fill={color} stroke={view === id ? '#d9eeff' : 'white'} strokeWidth={view === id ? 7 : 4} onClick={() => setView(id)} className="cursor-pointer"/>
          })}
        </svg>
        {choices.map(([id, label, icon], i) => {
          const angle = (-30 + i * 120) * Math.PI / 180
          return <button key={id} type="button" aria-pressed={view === id} style={{left:`${50 + 30 * Math.cos(angle)}%`,top:`${50 + 30 * Math.sin(angle)}%`,translate:'-50% -50%'}} className="absolute grid min-h-11 min-w-11 place-items-center content-center gap-0.5 rounded-xl px-1 text-white hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" onClick={() => setView(id)}><span aria-hidden="true" className="grid place-items-center"><Ico n={icon} size={24}/></span><span className="whitespace-nowrap text-[clamp(10px,1.6dvh,14px)] font-extrabold">{label}</span></button>
        })}
        <button type="button" aria-label="تصغير الأدوات السريعة" onClick={() => { setOpen(false); requestAnimationFrame(() => toggle.current?.focus()) }} className="absolute left-1/2 top-1/2 grid min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-white bg-[#123c73] text-2xl font-black text-white shadow-md">−</button>
      </div>
    </section>}
    {!open && <button ref={toggle} type="button" data-board-wheel-toggle onClick={() => setOpen(x => !x)} aria-expanded={open} aria-controls={open ? 'sc-board-quick-panel' : undefined} aria-label={open ? 'تصغير الأدوات السريعة' : 'فتح الأدوات السريعة'} className="grid min-h-12 min-w-12 place-items-center rounded-full border-2 border-white bg-[#1f6fc5] px-2 text-xl font-black text-white shadow-lg">{ends !== null ? <bdi className="text-sm tabular-nums">{time}</bdi> : <span aria-hidden="true" className="grid place-items-center"><Ico n="dice" size={26}/></span>}</button>}
  </div>
}
