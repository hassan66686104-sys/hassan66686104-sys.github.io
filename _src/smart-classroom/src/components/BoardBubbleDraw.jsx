import { useEffect, useRef, useState } from 'react'
import { boardWheelCue as cue } from '../lib/sound'

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export default function BoardBubbleDraw({ students, onClose }) {
  const [run] = useState(() => ({ order: shuffle(students), reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }))
  const [removed, setRemoved] = useState(0), [popping, setPopping] = useState(null)
  const close = useRef(null)
  const winner = run.order.at(-1)
  const done = removed === run.order.length - 1
  useEffect(() => {
    close.current?.focus()
    cue('open')
    let step = 0, clock
    const next = () => {
      if (step >= run.order.length - 1) { cue('result'); return }
      setPopping(run.order[step].id); cue('bubble', step % 9)
      const wait = run.reduce ? 90 : Math.max(150, Math.min(380, 5200 / run.order.length))
      clock = setTimeout(() => { setRemoved(++step); setPopping(null); clock = setTimeout(next, run.reduce ? 20 : 46) }, wait)
    }
    clock = setTimeout(next, run.reduce ? 300 : 1150)
    return () => clearTimeout(clock)
  }, [run])
  const gone = new Set(run.order.slice(0, removed).map(s => s.id))
  const cols = Math.min(8, Math.max(2, Math.ceil(Math.sqrt(students.length * 1.5))))
  return <section data-board-bubbles data-winner={done ? winner.id : undefined} aria-label="قرعة الطلاب بالفقاعات" role="dialog" aria-modal="true" dir="rtl" className="sc-bubbles-panel absolute inset-0 z-[97] flex flex-col p-3 sm:p-5" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } else if (e.key === 'Tab') { e.preventDefault(); close.current?.focus() } }}>
    <header className="flex shrink-0 items-center justify-between gap-2"><div><h2 className="text-lg font-black sm:text-3xl">قرعة الطلاب</h2><p role="status" className="text-xs font-bold sm:text-base">{done ? 'الطالب المختار' : `المتبقون: ${students.length - removed}`}</p></div><button ref={close} type="button" onClick={onClose} aria-label="العودة إلى السبورة" className="sc-bubble-back min-h-11 rounded-full px-3 font-bold sm:px-5">العودة إلى السبورة</button></header>
    {!done && <div className="sc-bubble-grid grow min-h-0" style={{'--bubble-cols':cols}}>{students.map((s,i) => <div key={s.id} data-bubble="" data-pop={popping===s.id ? 'true' : undefined} data-gone={gone.has(s.id) ? 'true' : undefined} className="sc-bubble" style={{'--bubble-hue':[161,194,235,324,31,110][i%6],'--bubble-delay':`${i%8*36}ms`}}><span>{s.name}</span></div>)}</div>}
    {done && <div className="grid min-h-0 grow place-items-center"><div data-bubble="" className="sc-bubble sc-bubble-winner"><span>{winner.name}</span></div></div>}
  </section>
}
