// Random pick for pages other than Teams: a highlight bar scans down the student list, then lands on one student. Closing never navigates.
import { useEffect, useRef, useState } from 'react'
import { Avatar } from './ui'
import { dn } from '../lib/utils'
import { sfx, isMuted, speakName } from '../lib/sound'
import { playFireworksFx } from '../lib/voice'
import Fireworks from './Fireworks'

export default function ListPicker({ students, onClose }) {
  const [cur, setCur] = useState(-1), [done, setDone] = useState(false), [busy, setBusy] = useState(false)
  const rows = useRef([]), tm = useRef(0), alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(tm.current) } }, [])
  const run = () => {
    const n = students.length; if (!n || busy) return
    setBusy(true); setDone(false)
    const target = Math.floor(Math.random() * n)
    const total = n * 2 + target + 1 // two full passes then land on target
    let step = 0, i = -1
    const tick = () => {
      if (!alive.current) return
      i = (i + 1) % n; step++
      setCur(i); rows.current[i]?.scrollIntoView({ block: 'center', behavior: 'auto' })
      if (!isMuted()) { try { sfx.tick(step) } catch {} }
      if (step >= total) { setBusy(false); setDone(true); if (!isMuted()) { try { playFireworksFx(); setTimeout(() => speakName(students[i].full_name), 1500) } catch {} } return }
      const left = total - step
      tm.current = setTimeout(tick, left > 12 ? 55 : 55 + (12 - left) * 38)
    }
    tick()
  }
  useEffect(() => { const t = setTimeout(run, 250); return () => clearTimeout(t) }, [])
  return (
    <div className="fixed inset-0 z-[90] bg-black/55 grid place-items-center p-4" onClick={() => !busy && onClose()}>
      <div className="bg-white rounded-3xl w-full max-w-sm flex flex-col relative overflow-hidden" style={{ maxHeight: '74vh', boxShadow: '0 20px 60px rgba(0,0,0,.45)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 py-2.5 border-b" style={{ borderColor: '#d5e6e8' }}>
          <button onClick={onClose} aria-label="إغلاق" className="pressable w-9 h-9 rounded-full grid place-items-center text-lg font-bold" style={{ background: '#e0f2f1', color: '#0b4d66' }}>✕</button>
          <div className="flex-1 text-center font-extrabold" style={{ color: '#0b4d66' }}>🎲 اختيار عشوائي</div>
          <span className="w-9" />
        </div>
        <div className="overflow-y-auto px-2 py-2" style={{ minHeight: '40vh' }} style={{ overscrollBehavior: 'contain' }}>
          {students.map((s, i) => (
            <div key={s.id} ref={(el) => (rows.current[i] = el)} className="flex items-center gap-3 px-3 py-2 rounded-xl my-0.5 transition-colors"
              style={cur === i ? (done ? { background: '#fde68a', color: '#78350f' } : { background: '#14b8a6', color: '#fff' }) : { color: '#0f2e38' }}>
              <Avatar student={s} size={34} />
              <span className="flex-1 font-extrabold" style={{ fontSize: '1rem' }}>{dn(s.full_name)}</span>
              
            </div>
          ))}
        </div>
      </div>
      {done && cur >= 0 && (
        <div className="fixed inset-0 z-[95] grid place-items-center p-4 fade-in" style={{ background: 'rgba(20,12,0,.82)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }} onClick={(e) => { e.stopPropagation(); onClose() }}>
          <Fireworks />
          <div className="vip-card vip-in rounded-3xl pt-5 pb-5 px-5 text-center w-full max-w-sm relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={onClose} aria-label="إغلاق" className="absolute top-3 start-3 z-10 w-9 h-9 rounded-full grid place-items-center text-lg font-black" style={{ background: 'rgba(91,26,10,.15)', color: '#5b1a0a' }}>✕</button>
            <div className="vip-badge">🎆 الطالب المختار</div>
            <div className="mt-4"><div className="vip-photo inline-block"><Avatar student={students[cur]} size={150} /></div></div>
            <div className="font-black text-3xl mt-3 leading-snug">{dn(students[cur].full_name)}</div>
            <button onClick={run} className="pressable mt-5 w-full h-12 rounded-2xl font-extrabold text-base" style={{ background: 'linear-gradient(#f9d34c,#c8900b)', color: '#4a2f00', boxShadow: '0 3px 8px rgba(0,0,0,.25), inset 0 1px 0 #fff8' }}>🎲 مرة أخرى</button>
          </div>
        </div>)}
    </div>
  )
}
