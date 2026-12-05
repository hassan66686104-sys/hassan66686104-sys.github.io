// Random pick for pages other than Teams: a highlight bar scans down the student list, then lands on one student. Closing never navigates.
import { useEffect, useRef, useState } from 'react'
import { Avatar } from './ui'
import { dn } from '../lib/utils'
import { sfx, isMuted, speakName } from '../lib/sound'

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
      if (step >= total) { setBusy(false); setDone(true); if (!isMuted()) { try { speakName(students[i].full_name) } catch {} } return }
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
          <button onClick={run} disabled={busy} className="pressable h-9 px-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: '#0f7381' }}>مرة أخرى</button>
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
        {done && cur >= 0 && (
          <div className="absolute inset-0 grid place-items-center p-5 pop-in" style={{ background: 'rgba(11,77,102,.55)' }}>
            <div className="w-full rounded-3xl text-center px-5 py-6" style={{ background: '#fff', border: '4px solid #f59e0b', boxShadow: '0 16px 50px rgba(0,0,0,.4)' }}>
              <div className="text-4xl mb-2">🎉</div>
              <div className="inline-block rounded-full p-1" style={{ background: '#fde68a' }}><Avatar student={students[cur]} size={120} /></div>
              <div className="font-black mt-3 leading-tight" style={{ fontSize: '1.9rem', color: '#0b4d66' }}>{dn(students[cur].full_name)}</div>
              <div className="flex gap-2 mt-5">
                <button onClick={run} className="pressable flex-1 h-12 rounded-2xl font-bold text-white text-base" style={{ background: '#0f7381' }}>🎲 مرة أخرى</button>
                <button onClick={onClose} className="pressable flex-1 h-12 rounded-2xl font-bold text-base" style={{ background: '#e0f2f1', color: '#0b4d66' }}>✕ إغلاق</button>
              </div>
            </div>
          </div>)}
      </div>
    </div>
  )
}
