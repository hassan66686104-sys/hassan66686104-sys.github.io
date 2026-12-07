import { useEffect, useRef, useState, useId } from 'react'
import { useStore } from '../lib/store'
import { isMuted, getVol } from '../lib/sound'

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

// Launch screen: same background and logo position as the iOS startup image, then the logo draws itself
// step by step and the whole screen fades out when the app is ready. Plays once per page load.
function DrawLogo({ size }) {
  const u = useId().replace(/:/g, '')
  const st = (d) => ({ '--d': d + 's' })
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="الفصل الذكي" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={'b' + u} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a86a6" /><stop offset=".55" stopColor="#0f6f86" /><stop offset="1" stopColor="#123a63" /></linearGradient>
        <linearGradient id={'g' + u} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#e0a528" /></linearGradient>
        <linearGradient id={'p' + u} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d8eef0" /></linearGradient>
      </defs>
      <rect className="bs-tile" style={st(0)} x="1" y="1" width="510" height="510" rx="128" shapeRendering="geometricPrecision" fill={`url(#b${u})`} />
      <circle className="bs-draw" style={st(0.35)} pathLength="1" cx="256" cy="256" r="196" fill="none" stroke={`url(#g${u})`} strokeWidth="10" strokeLinecap="round" transform="rotate(-90 256 256)" />
      <path className="bs-fade" style={st(1.0)} d="M256 214C222 190 160 188 118 204L118 330C160 314 222 316 256 340Z" fill={`url(#p${u})`} />
      <path className="bs-fade" style={st(1.15)} d="M256 214C290 190 352 188 394 204L394 330C352 314 290 316 256 340Z" fill={`url(#p${u})`} />
      <path className="bs-draw" style={st(1.2)} pathLength="1" d="M256 214L256 340" stroke="#0f6f86" strokeWidth="5" fill="none" />
      <g fill="none" stroke="#7fb9c2" strokeWidth="5" strokeLinecap="round">
        {['M144 236Q190 228 232 246', 'M144 262Q190 254 232 272', 'M368 236Q322 228 280 246', 'M368 262Q322 254 280 272'].map((d, i) => <path key={i} className="bs-draw" style={st(1.45 + i * 0.1)} pathLength="1" d={d} />)}
      </g>
      <path className="bs-draw" style={st(1.55)} pathLength="1" d="M104 340C160 322 222 324 256 350C290 324 352 322 408 340" fill="none" stroke={`url(#g${u})`} strokeWidth="12" strokeLinecap="round" />
      <path className="bs-pop" style={st(1.9)} d="M256 98l17 36 40 5-29 27 8 39-36-20-36 20 8-39-29-27 40-5z" fill={`url(#g${u})`} />
    </svg>
  )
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
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'radial-gradient(ellipse at 50% 40%,#0f6f86 0%,#0b4260 60%,#0a3550 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: phase === 'leave' ? 0 : 1, transition: 'opacity .8s ease', pointerEvents: phase === 'leave' ? 'none' : 'auto' }}>
      <div className={reduce ? '' : 'bs-root'} style={{ transform: phase === 'leave' ? 'scale(1.06)' : 'scale(1)', transition: 'transform .8s ease' }}><DrawLogo size={size} /></div>
      {st.status === 'syncing' && <div style={{ position: 'absolute', bottom: '14%', color: 'rgba(255,255,255,.75)', fontSize: 14 }}>جارٍ تحميل بيانات فصولك...</div>}
    </div>
  )
}
