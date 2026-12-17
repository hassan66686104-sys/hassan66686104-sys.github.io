import { useEffect, useRef, useState } from 'react'
import './classRaceDraw.css'

function shuffled(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const colors = ['#1d4ed8','#b91c1c','#166534','#6d28d9','#9a3412','#0e7490']
export default function ClassRaceDraw({ students, onClose }) {
  const roster = [...new Map(students.filter(s => s?.id).map(s => [s.id,s])).values()]
  const [race, setRace] = useState(null), [done, setDone] = useState(false)
  const generation = useRef(0), timer = useRef(null), close = useRef(null)
  useEffect(() => { close.current?.focus(); return () => clearTimeout(timer.current) }, [])
  const start = () => {
    if (!roster.length || (race && !done)) return
    const order = shuffled(roster)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    setDone(reduced); setRace({key:++generation.current,order,roster})
    close.current?.focus({preventScroll:true})
    if (!reduced) timer.current = setTimeout(() => setDone(true), 5200)
  }
  const runners = race?.roster || roster
  const rankById = new Map(race?.order.map((s,i) => [s.id,i]) || [])
  const winners = done ? race?.order.slice(0,3) || [] : []
  return <section data-class-race role="dialog" aria-modal="true" aria-label="سباق سيارات الفصل" dir="rtl" className="sc-class-race absolute inset-0 z-[98] flex flex-col bg-slate-50 text-blue-950" onKeyDown={e => { if (e.key==='Escape') {e.stopPropagation();onClose()} }}>
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-200 bg-white p-2 sm:p-3">
      <div><h2 className="text-lg font-black">سباق سيارات الفصل</h2><p className="text-xs font-bold">{runners.length} متسابقًا · أول ثلاثة يفوزون</p></div>
      <div className="flex gap-2"><button type="button" data-start-race disabled={!roster.length || Boolean(race && !done)} className="min-h-11 rounded-xl bg-blue-700 px-3 font-extrabold text-white disabled:opacity-50" onClick={start}>{done ? 'سباق جديد' : race ? 'السباق جارٍ' : 'ابدأ السباق'}</button><button type="button" ref={close} className="min-h-11 rounded-xl border border-blue-300 bg-white px-3 font-bold" onClick={onClose}>رجوع</button></div>
    </header>
    {winners.length > 0 && <ol data-race-winners aria-label="الفائزون بالسباق" className="flex flex-wrap gap-1 border-b border-amber-300 bg-amber-50 p-2" aria-live="polite">{winners.map((s,i) => <li key={s.id} data-winner-id={s.id} className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm font-extrabold">{i+1}. {s.name || s.full_name}</li>)}</ol>}
    <div className="min-h-0 flex-1 overflow-auto p-2" key={race?.key || 0}>
      {!runners.length && <p className="p-3 font-bold">لا يوجد طلاب في الفصل الحالي.</p>}
      {runners.map((s,i) => {
        const rank = rankById.get(s.id) ?? 0
        const seconds = !race ? 0 : rank < 3 ? 3.5 + rank * .35 : 4.35 + .75 * (rank-3) / Math.max(1,runners.length-4)
        return <div key={s.id} data-race-runner={s.id} className="sc-race-lane"><span className="truncate px-1 text-xs font-extrabold sm:text-sm" title={s.name || s.full_name}>{s.name || s.full_name}</span><div dir="ltr" className="sc-race-track"><div aria-hidden="true" className={'sc-race-car' + (race ? ' sc-race-go' : '')} style={{'--race-time':`${seconds}s`,'--car-color':colors[i%colors.length]}}><svg viewBox="0 0 36 20" width="31" height="18" fill="none"><path fill="currentColor" d="M2 11a2 2 0 0 1 2-2h2l4-6h12l5 6h5a2 2 0 0 1 2 2v5H2z"/><path fill="#e0f2fe" d="m10 9 3-4h7l4 4H10z"/><circle fill="#0f172a" cx="8" cy="16" r="3"/><circle fill="#0f172a" cx="28" cy="16" r="3"/></svg></div></div></div>
      })}
    </div>
  </section>
}
