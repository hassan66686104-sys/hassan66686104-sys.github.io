// Random pick for pages other than Teams: a highlight bar scans down the student list, then lands on one student. Closing never navigates.
import { useEffect, useRef, useState } from 'react'
import { Avatar } from './ui'
import { Ico } from './Icon'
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
      if (step >= total) { setBusy(false); setDone(true); if (!isMuted()) { try { playFireworksFx(); setTimeout(() => {if(alive.current) speakName(students[i].full_name)}, 1500) } catch {} } return }
      const left = total - step
      tm.current = setTimeout(tick, left > 12 ? 55 : 55 + (12 - left) * 38)
    }
    tick()
  }
  useEffect(() => { const t = setTimeout(run, 250); return () => clearTimeout(t) }, [])
  return (
    <div data-list-random-picker className="fixed inset-0 z-[90] bg-black/55 grid place-items-center p-4" onClick={() => !busy && onClose()}>
      <div className="bg-white rounded-3xl w-full max-w-sm flex flex-col relative overflow-hidden" style={{ maxHeight: '74vh', boxShadow: '0 20px 60px rgba(0,0,0,.45)' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 py-2.5 border-b" style={{ borderColor: '#d5e6e8' }}>
          <button onClick={onClose} aria-label="إغلاق" className="pressable w-9 h-9 rounded-full grid place-items-center text-lg font-bold" style={{ background: '#e1eef5', color: '#1a5499' }}>✕</button>
          <div className="flex-1 text-center font-extrabold" style={{ color: '#1a5499' }}>اختيار عشوائي</div>
          <span className="w-9" />
        </div>
        <div className="overflow-y-auto px-2 py-2" style={{ minHeight: '40vh', overscrollBehavior: 'contain' }}>
          {students.map((s, i) => (
            <div key={s.id} ref={(el) => (rows.current[i] = el)} className="flex items-center gap-3 px-3 py-2 rounded-xl my-0.5 transition-colors"
              style={cur === i ? (done ? { background: 'linear-gradient(135deg,#1a5499,#123c73)', color: '#fff', boxShadow: '0 0 0 3px #8db8f0, 0 0 18px rgba(192,216,248,.7)' } : { background: 'linear-gradient(135deg,#1a5499,#123c73)', color: '#fff', boxShadow: '0 0 0 2px #8db8f0, 0 0 12px rgba(192,216,248,.5)' }) : { color: '#0c2a44' }}>
              <Avatar student={s} size={34} />
              <span className="flex-1 font-extrabold" style={{ fontSize: '1rem' }}>{dn(s.full_name)}</span>
              
            </div>
          ))}
        </div>
      </div>
      {done && cur >= 0 && (
        <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center p-5 fade-in text-white" style={{ background: '#1f6fc5' }}>
          <Fireworks />
          <button onClick={onClose} aria-label="رجوع" className="absolute top-4 start-4 safe-top z-10 h-12 px-4 rounded-full font-extrabold inline-flex items-center gap-1.5 active:scale-95" style={{ background: '#123c73', border: '1.5px solid #8db8f0', paddingTop: 'env(safe-area-inset-top)' }}><Ico n="w_back" size="1.2rem" />رجوع</button>
          <div data-list-random-result className="text-sm font-bold opacity-80">الطالب المختار</div>
          <div className="mt-4 rounded-full overflow-hidden" style={{ boxShadow: '0 0 0 5px #8db8f0, 0 10px 30px rgba(0,0,0,.4)' }}><Avatar student={students[cur]} size={220} /></div>
          <div className="font-black mt-6 leading-snug text-center" style={{ fontSize: '2.2rem', textShadow: '0 2px 6px rgba(0,0,0,.4)' }}>{dn(students[cur].full_name)}</div>
          <button onClick={run} className="pressable mt-8 h-14 px-8 rounded-2xl font-extrabold text-lg inline-flex items-center gap-2" style={{ background: '#1a5499', border: '1.5px solid #8db8f0' }}><Ico n="dice" size="1.4rem" />اختيار مرة أخرى</button>
        </div>)}
    </div>
  )
}
