import { createPortal } from 'react-dom'
import './boardBubbleDraw.css'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { boardWheelCue as cue } from '../lib/sound'

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
function fitName(label, size) {
  if (!label) return
  const max = Math.max(8, Math.min(size * .19, size > 220 ? 50 : 38))
  label.style.fontSize = `${max}px`
  let next = max
  while (label.scrollHeight > size * .68 && next > 5) { next -= .5; label.style.fontSize = `${next}px` }
}
export default function BoardBubbleDraw({ students, onClose }) {
  const [run] = useState(() => ({ order: shuffle(students) }))
  const [started,setStarted]=useState(false)
  const [removed, setRemoved] = useState(0), [popping, setPopping] = useState(null)
  const startButton=useRef(null)
  const close = useRef(null), field = useRef(null), winnerBubble = useRef(null), winnerClock = useRef(null)
  const [winnerPopping, setWinnerPopping] = useState(false)
  useEffect(() => () => clearTimeout(winnerClock.current), [])
  const popWinner = () => {
    if (winnerClock.current !== null) return
    setWinnerPopping(true); cue('bubble', 7)
    winnerClock.current = setTimeout(onClose, 360)
  }
  const winner = run.order.at(-1)
  const done = started && removed === run.order.length - 1
  useEffect(() => {
    if (!started) return
    cue('open')
    let step = 0, clock
    const next = () => {
      if (step >= run.order.length - 1) { cue('result'); return }
      setPopping(run.order[step].id); cue('bubble', step % 9)
      const wait = Math.max(340, Math.min(510, 10300 / run.order.length))
      clock = setTimeout(() => { setRemoved(++step); setPopping(null); clock = setTimeout(next, Math.max(90, Math.min(220, 3200 / run.order.length))) }, wait)
    }
    clock = setTimeout(next, 950)
    return () => clearTimeout(clock)
  }, [run,started])
  useLayoutEffect(() => {
    if (done) {
      const el = winnerBubble.current; if (!el) return
      const fit = () => fitName(el.firstElementChild, el.offsetWidth)
      fit(); const observer = new ResizeObserver(fit); observer.observe(el); return () => observer.disconnect()
    }
    const el = field.current
    const nodes = [...el.querySelectorAll('[data-bubble-track]')]
    let w = 0, h = 0, size = 0, cols = 1, rows = 1, frame, lastTime = 0, particles = []
    const measure = () => {
      w = el.clientWidth; h = el.clientHeight
      cols = Math.min(nodes.length, Math.max(1, Math.ceil(Math.sqrt(nodes.length * w / Math.max(1, h)))))
      rows = Math.ceil(nodes.length / cols)
      size = Math.floor(Math.min(166, Math.max(1, Math.min(w / cols, h / rows) * .77)))
      particles = nodes.map((node, i) => {
        node.style.width = `${size}px`; node.style.height = `${size}px`; fitName(node.querySelector('span'), size)
        const phase = i * 2.39996 + .35, speed = Math.max(52, Math.min(168, w * .14)) * (1 + (i % 5) * .1)
        return { node, x: (i % cols + .5) * w / cols - size / 2, y: (Math.floor(i / cols) + .5) * h / rows - size / 2, vx: Math.cos(phase) * speed, vy: Math.sin(phase) * speed }
      })
    }
    const animate = t => {
      const dt = !lastTime || !started ? 0 : Math.min(.035, (t - lastTime) / 1000)
      lastTime = t
      const moving = particles.filter(p => !p.node.dataset.gone)
      const bound = (p, axis, limit, velocity) => {
        if (p[axis] < 0) { p[axis] = 0; p[velocity] = Math.abs(p[velocity]) }
        else if (p[axis] > limit) { p[axis] = limit; p[velocity] = -Math.abs(p[velocity]) }
      }
      for (const p of moving) { p.x += p.vx * dt; p.y += p.vy * dt }
      if (dt && moving.length <= 72) for (let i=0;i<moving.length;i++) for(let j=i+1;j<moving.length;j++) {
        const a=moving[i], b=moving[j], dx=b.x-a.x, dy=b.y-a.y, gap=size+3
        if (Math.abs(dx)>=gap || Math.abs(dy)>=gap) continue
        const d=Math.hypot(dx,dy)
        if (!d || d>=gap) continue
        const nx=dx/d, ny=dy/d, shift=(gap-d)/2
        a.x-=nx*shift; a.y-=ny*shift; b.x+=nx*shift; b.y+=ny*shift
        const impact=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
        if(impact>0){a.vx-=impact*nx; a.vy-=impact*ny; b.vx+=impact*nx; b.vy+=impact*ny}
      }
      for (const p of moving) {
        bound(p,'x',Math.max(0,w-size),'vx'); bound(p,'y',Math.max(0,h-size),'vy')
        p.node.style.transform = `translate(${p.x}px,${p.y}px)`
      }
      if (started) frame = requestAnimationFrame(animate)
    }
    const resize = () => { measure(); if (!started) animate(0) }
    measure(); animate(0)
    const observer = new ResizeObserver(resize); observer.observe(el)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [done, run, started])
  const gone = new Set(run.order.slice(0, removed).map(s => s.id))
  useLayoutEffect(()=>{close.current?.focus({preventScroll:true})},[])
  return createPortal(<section data-board-bubbles data-winner={done ? winner.id : undefined} aria-label="قرعة الطلاب بالفقاعات" role="dialog" aria-modal="true" dir="rtl" className="sc-bubbles-panel fixed inset-0 z-[110] flex flex-col p-2 sm:p-4" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } else if (e.key === 'Tab') { const targets = [close.current, !started && startButton.current, winnerBubble.current].filter(Boolean); e.preventDefault()
      const index = targets.indexOf(document.activeElement)
      targets[(index + (e.shiftKey ? targets.length - 1 : 1)) % targets.length]?.focus() } }}>
    <header className="flex shrink-0 items-center justify-between gap-2"><div className="sc-bubble-title rounded-xl px-2 py-1 sm:px-3"><h2 className="text-sm font-black sm:text-xl">قرعة الطلاب</h2><p role="status" aria-live={done ? 'polite' : 'off'} className="text-xs font-bold sm:text-sm">{done ? 'الطالب المختار' : `المتبقون: ${students.length - removed}`}</p></div><div className="flex items-center gap-2">{!started && <button ref={startButton} type="button" data-start-bubbles disabled={!students.length} onClick={()=>{setStarted(true);close.current?.focus({preventScroll:true})}} className="min-h-11 rounded-full bg-blue-800 px-4 font-black text-white">ابدأ القرعة</button>}<button ref={close} type="button" onClick={onClose} aria-label="العودة إلى السبورة" className="sc-bubble-back min-h-11 rounded-full px-3 font-bold sm:px-5">رجوع</button></div></header>
    {!done && <div className="sc-bubble-field relative min-h-0 grow overflow-hidden" ref={field} dir="ltr">{students.map((s,i) => <div key={s.id} data-bubble-track data-gone={gone.has(s.id) ? 'true' : undefined} className="absolute left-0 top-0"><div data-bubble="" data-pop={popping===s.id ? 'true' : undefined} data-gone={gone.has(s.id) ? 'true' : undefined} className="sc-bubble" dir="rtl" style={{'--bubble-hue':[161,194,235,324,31,110][i%6],'--bubble-delay':`${i%8*36}ms`}}><span data-bubble-label>{s.name}</span></div></div>)}</div>}
    {done && <div className="sc-bubble-winner-area"><button type="button" data-bubble="" data-pop={winnerPopping ? 'true' : undefined} aria-disabled={winnerPopping || undefined} onClick={popWinner} aria-label={`${winner.name}، اضغط لتفجير الفقاعة`} ref={winnerBubble} className="sc-bubble sc-bubble-winner"><span data-bubble-label>{winner.name}</span></button></div>}
  </section>,document.body)
}
