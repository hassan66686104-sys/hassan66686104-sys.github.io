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
    <div className="fixed inset-0 z-[90] bg-black/55 flex items-end sm:items-center justify-center" onClick={() => !busy && onClose()}>
      <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-md flex flex-col" style={{ maxHeight: '88vh' }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 py-2.5 border-b" style={{ borderColor: '#d5e6e8' }}>
          <button onClick={onClose} aria-label="إغلاق" className="pressable w-9 h-9 rounded-full grid place-items-center text-lg font-bold" style={{ background: '#e0f2f1', color: '#0b4d66' }}>✕</button>
          <div className="flex-1 text-center font-extrabold" style={{ color: '#0b4d66' }}>🎲 اختيار عشوائي</div>
          <button onClick={run} disabled={busy} className="pressable h-9 px-3 rounded-xl font-bold text-sm text-white disabled:opacity-50" style={{ background: '#0f7381' }}>مرة أخرى</button>
        </div>
        <div className="overflow-y-auto px-2 py-2" style={{ overscrollBehavior: 'contain' }}>
          {students.map((s, i) => (
            <div key={s.id} ref={(el) => (rows.current[i] = el)} className="flex items-center gap-3 px-3 py-2 rounded-xl my-0.5 transition-colors"
              style={cur === i ? (done ? { background: '#f59e0b', color: '#fff', boxShadow: '0 0 0 3px #fcd34d', transform: 'scale(1.02)' } : { background: '#14b8a6', color: '#fff' }) : { color: '#0f2e38' }}>
              <Avatar student={s} size={done && cur === i ? 48 : 34} />
              <span className="flex-1 font-extrabold" style={{ fontSize: done && cur === i ? '1.25rem' : '1rem' }}>{dn(s.full_name)}</span>
              {done && cur === i && <span className="text-2xl">🎉</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
