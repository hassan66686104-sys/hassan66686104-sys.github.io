import { useEffect, useRef, useState, useId } from 'react'
import { useStore } from '../lib/store'
import { isMuted, getVol } from '../lib/sound'
import Logo from './Logo'

// soft two-note "ting ting", once. If the browser blocks audio before a tap, retry on the first tap/key.
let chimed = false
function chime() {
  if (chimed || isMuted()) return
  try {
    const C = window.AudioContext || window.webkitAudioContext
    const c = new C()
    const go = () => {
      if (chimed) return
      chimed = true
      const v = Math.min(0.5, getVol()) * 0.35
      ;[[1318.5, 0], [1760, 0.2]].forEach(([f, dt]) => {
        const t = c.currentTime + dt
        const o = c.createOscillator(), g = c.createGain()
        o.type = 'sine'; o.frequency.value = f
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9)
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 1)
      })
    }
    c.resume && c.resume().catch(() => {})
    if (c.state === 'running') go()
    else {
      const once = () => { c.resume().then(go).catch(() => {}); ['pointerdown', 'keydown'].forEach((e) => removeEventListener(e, once, true)) }
      ;['pointerdown', 'keydown'].forEach((e) => addEventListener(e, once, true))
      setTimeout(() => { ['pointerdown', 'keydown'].forEach((e) => removeEventListener(e, once, true)) }, 4000)
    }
  } catch {}
}

export default function BootSplash() {
  const st = useStore()
  const t0 = useRef(Date.now())
  const [phase, setPhase] = useState('show') // show | leave | gone
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => { chime() }, [])
  const busy = st.status === 'loading' || st.status === 'syncing'
  useEffect(() => {
    if (busy || phase !== 'show') return
    const wait = Math.max(0, (reduce ? 400 : 2600) - (Date.now() - t0.current))
    const a = setTimeout(() => { window.__scSplashLeaving = true; window.dispatchEvent(new Event('sc-splash-leave')); setPhase('leave') }, wait)
    return () => clearTimeout(a)
  }, [busy, phase])
  useEffect(() => {
    if (phase !== 'leave') return
    const b = setTimeout(() => setPhase('gone'), 800)
    return () => clearTimeout(b)
  }, [phase])
  if (phase === 'gone') return null
  const size = Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.3)
  return (
    <div aria-hidden="true" className="bs-light" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'radial-gradient(ellipse at 50% 40%,#1f6fc5 0%,#1a5499 60%,#123c73 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: phase === 'leave' ? 0 : 1, transition: 'opacity .8s ease', pointerEvents: phase === 'leave' ? 'none' : 'auto' }}>
      <div className={reduce ? '' : 'bs-root'} style={{ transform: phase === 'leave' ? 'scale(1.06)' : 'scale(1)', transition: 'transform .8s ease' }}><Logo size={size} /></div>
      {st.status === 'syncing' && <div style={{ position: 'absolute', bottom: '14%', color: 'rgba(255,255,255,.75)', fontSize: 14 }} className="bs-note">جارٍ تحميل بيانات فصولك...</div>}
    </div>
  )
}
