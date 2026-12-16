import { useEffect } from 'react'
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

// The launch art is part of the document so it can paint before the app bundle.
export default function BootSplash({ recovery = false }) {
  const { status } = useStore()
  const busy = !recovery && (status === 'loading' || status === 'syncing')
  useEffect(() => { if (!recovery && document.getElementById('sc-boot-splash')) chime() }, [recovery])
  useEffect(() => {
    const node = document.getElementById('sc-boot-splash')
    if (busy || !node) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const elapsed = performance.now() - (window.__scBootPaint ?? performance.now())
    const wait = recovery ? 0 : Math.max(0, (reduce ? 400 : 2900) - elapsed)
    let done
    const start = setTimeout(() => {
      window.__scSplashLeaving = true
      window.dispatchEvent(new Event('sc-splash-leave'))
      node.classList.add('sc-boot-leaving')
      node.setAttribute('aria-hidden', 'true')
      done = setTimeout(() => node.remove(), reduce ? 0 : 400)
    }, wait)
    return () => { clearTimeout(start); clearTimeout(done) }
  }, [busy, recovery])
  return null
}
