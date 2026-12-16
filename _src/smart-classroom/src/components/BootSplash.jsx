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

// The app mark draws itself part by part: tile fades in, the rounded-square selection mark is
// stroked, the book pages fade up, then center line, page lines, swoosh, and the star pops last.
function DrawLogo({ size }) {
  const u = useId().replace(/:/g, '')
  const st = (d) => ({ '--d': d + 's' })
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="الفصل الذكي" style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id={'cb' + u} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b82d6" /><stop offset=".55" stopColor="#1f6fc5" /><stop offset="1" stopColor="#124e8c" /></linearGradient>
      </defs>
      <rect className="bs-tile" style={st(0)} width="512" height="512" rx="112" fill={`url(#cb${u})`} />
      <rect className="bs-draw" style={st(0.35)} pathLength="1" x="82" y="82" width="348" height="348" rx="72" fill="none" stroke="#ffffff" strokeWidth="14" strokeLinecap="round" opacity=".95" />
      <path className="bs-fade" style={st(0.9)} d="M256 218C224 196 166 194 126 208L126 326C166 312 224 314 256 336Z" fill="#ffffff" />
      <path className="bs-fade" style={st(1.05)} d="M256 218C288 196 346 194 386 208L386 326C346 312 288 314 256 336Z" fill="#ffffff" />
      <path className="bs-draw" style={st(1.1)} pathLength="1" d="M256 218L256 336" stroke="#1f6fc5" strokeWidth="5" fill="none" />
      <g fill="none" stroke="#bcd6f2" strokeWidth="5" strokeLinecap="round" opacity=".9">
        {['M146 238Q192 230 232 246', 'M146 262Q192 254 232 270', 'M366 238Q320 230 280 246', 'M366 262Q320 254 280 270'].map((d, i) => <path key={i} className="bs-draw" style={st(1.35 + i * 0.1)} pathLength="1" d={d} />)}
      </g>
      <path className="bs-draw" style={st(1.5)} pathLength="1" d="M112 336C164 320 222 322 256 346C290 322 348 320 400 336" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" />
      <path className="bs-pop" style={st(1.8)} d="M256 116l15 31 34 4-25 23 7 34-31-17-31 17 7-34-25-23 34-4z" fill="#ffffff" />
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
    const wait = Math.max(0, (reduce ? 400 : 3000) - (Date.now() - t0.current))
    const a = setTimeout(() => { window.__scSplashLeaving = true; window.dispatchEvent(new Event('sc-splash-leave')); setPhase('leave') }, wait)
    return () => clearTimeout(a)
  }, [busy, phase])
  useEffect(() => {
    if (phase !== 'leave') return
    const b = setTimeout(() => setPhase('gone'), 800)
    return () => clearTimeout(b)
  }, [phase])
  if (phase === 'gone') return null
  const size = Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.36)
  return (
    <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'radial-gradient(125% 95% at 50% 42%, #4a92dd 0%, #2c7cd1 34%, #1f6fc5 58%, #123c73 100%)', display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'center', justifyContent: 'center', opacity: phase === 'leave' ? 0 : 1, transition: 'opacity .8s ease', pointerEvents: phase === 'leave' ? 'none' : 'auto' }}>
      <div className={reduce ? '' : 'bs-root'} style={{ transform: phase === 'leave' ? 'scale(1.06)' : 'scale(1)', transition: 'transform .8s ease' }}><DrawLogo size={size} /></div>
      <div dir="ltr" role="progressbar" aria-label="جارٍ التحميل" style={{ width: 'min(40vw, 220px)', height: 6, borderRadius: 9999, background: 'rgba(255,255,255,.28)', overflow: 'hidden', boxShadow: 'inset 0 1px 2px rgba(18,60,115,.4)' }}>
        <div className={reduce ? '' : 'bs-bar-fill'} style={{ height: '100%', width: reduce ? '65%' : 0, borderRadius: 9999, background: 'linear-gradient(90deg,#fbbf24,#f59e0b)' }} />
      </div>
      {st.status === 'syncing' && <div style={{ position: 'absolute', bottom: '14%', color: 'rgba(255,255,255,.75)', fontSize: 14 }} className="bs-note">جارٍ تحميل بيانات فصولك...</div>}
    </div>
  )
}
