// Theatre backdrop shared by the wheels: floor, curtains (opening animation), all from settings.
import { useEffect, useState } from 'react'
import { FLOORS, CURTAINS, usePrefs } from '../lib/prefs'

export default function Stage({ children }) {
  const [p0] = usePrefs(); const p = { ...p0, curtains: 'navy', floor: 'navy' }
  const [open, setOpen] = useState(p.noOpen)
  useEffect(() => { if (!p.noOpen) { const t = setTimeout(() => setOpen(true), 80); return () => clearTimeout(t) } else setOpen(true) }, [])
  const c = CURTAINS[p.curtains] || CURTAINS.navy
  const none = p.curtains === 'none'
  const drape = (side) => ({
    position: 'absolute', top: 0, bottom: 0, [side]: 0, width: open ? '11%' : '52%', transition: p.noOpen ? 'none' : 'width 1.4s cubic-bezier(.6,0,.3,1)', zIndex: 8, pointerEvents: 'none',
    background: p.curtains === 'navy' ? '#1a5499' : `repeating-linear-gradient(90deg,${c.a} 0,${c.b} 26px,${c.a} 52px)`, boxShadow: side === 'left' ? '8px 0 24px rgba(0,0,0,.45)' : '-8px 0 24px rgba(0,0,0,.45)',
  })
  return (
    <div className="fixed inset-0 z-[60] overflow-hidden select-none stage-plain">
      {children}
    </div>
  )
}
