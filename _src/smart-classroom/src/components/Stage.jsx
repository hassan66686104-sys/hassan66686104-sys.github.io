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
    <div className="fixed inset-0 z-[60] overflow-hidden select-none" style={{ background: none ? '#1c2a33' : p.curtains === 'navy' ? '#1f6fc5' : `linear-gradient(${c.b},${c.a})` }}>
      <div className="absolute inset-x-0 bottom-0 h-[34%]" style={{ background: (FLOORS[p.floor] || FLOORS.navy).css, boxShadow: 'inset 0 20px 30px rgba(0,0,0,.35)' }} />
      {!none && <><div style={drape('left')} /><div style={drape('right')} />
        <div className="absolute inset-x-0 top-0 h-[7%] z-[9] pointer-events-none" style={{ background: p.curtains === 'navy' ? '#1a5499' : `linear-gradient(${c.a},${c.b})`, boxShadow: p.curtains === 'navy' ? 'none' : '0 6px 14px rgba(0,0,0,.4)', borderBottom: p.curtains === 'navy' ? 'none' : '3px solid rgba(255,215,0,.5)' }} /></>}
      {children}
    </div>
  )
}
