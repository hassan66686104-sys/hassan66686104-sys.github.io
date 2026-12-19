// Small WebAudio sound effects (no audio files). Mute is remembered on the device.
let ctx
const KEY = 'sc-muted'
export const isMuted = () => localStorage.getItem(KEY) === '1'
export const setMuted = (v) => localStorage.setItem(KEY, v ? '1' : '0')
// Master volume 0..1 (default 0.3 = quiet). Every effect and spoken clip is scaled by it.
export const getVol = () => { const v = parseFloat(localStorage.getItem('sc-vol')); return v >= 0 && v <= 1 ? v : 0.3 }
export const setVol = (v) => { localStorage.setItem('sc-vol', String(Math.max(0, Math.min(1, v)))); window.dispatchEvent(new Event('sc-volume-change')) }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null } }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  return ctx
}
export const prepareSfx = () => { if (!isMuted()) ac() }
export const suspendSfx = () => { try { ctx && ctx.state === 'running' && ctx.suspend() } catch {} }
function tone(freq, start, dur, { type = 'sine', vol = 0.2, to } = {}) {
  if (isMuted()) return
  const c = ac(); if (!c) return
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + start
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  const vv = Math.max(0.0002, vol * getVol() / 0.6)
  g.gain.setValueAtTime(vv, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02)
}
// The home toolbar and dashboard share one quiet activation click.
export function playHomeClick(e) {
  const control = e.target.closest?.('button:not(:disabled), a[href]')
  if (!control || !e.currentTarget.contains(control) || control.getAttribute('aria-disabled') === 'true' || isMuted() || getVol() === 0) return
  try { tone(1550, 0, 0.032, { type: 'triangle', vol: 0.075, to: 580 }) } catch { /* audio must never block the action */ }
}
// Original short cues for the whiteboard wheel. Follow the app mute and volume.
export function boardWheelCue(kind, step = 0) {
  if (isMuted() || getVol() === 0) return
  const t = (f, at, dur, vol, to) => tone(f, at, dur, { type: 'triangle', vol, to })
  if (kind === 'open') { t(166,0,.14,.20,490); t(630,.074,.10,.12,890); t(1090,.13,.14,.10) }
  if (kind === 'close') { t(650,0,.13,.15,185); t(260,.075,.07,.09,145) }
  if (kind === 'select') { t(420,0,.06,.15,790); t(1130,.04,.085,.09) }
  if (kind === 'bubble') { t(285 + step * 31,0,.077,.23,135 + step * 15); t(1050 + step * 41,.01,.055,.09,480); }
  if (kind === 'tick') { t(480 + step * 28,0,.047,.12,340 + step * 16) }
  if (kind === 'result' || kind === 'add') { t(700,0,.11,.17); t(1020,.065,.19,.14); t(1640,.105,.18,.065) }
  if (kind === 'subtract') { t(365,0,.089,.16,254); t(270,.071,.13,.14,155) }
  if (kind === 'timer') { t(825,0,.075,.15); t(1210,.077,.095,.13) }
  if (kind === 'finish') { t(1040,0,.20,.19); t(780,.23,.19,.16); t(1040,.46,.26,.19) }
}
export const sfx = {
  tap: () => { tone(1800, 0, 0.025, { type: 'square', vol: 0.14 }); tone(700, 0.012, 0.05, { type: 'triangle', vol: 0.2, to: 400 }) },
  tick: (i = 0) => tone(500 + (i % 8) * 40, 0, 0.06, { type: 'square', vol: 0.08 }),
  countBeep: (last) => tone(last ? 1500 : 1100, 0, last ? 0.16 : 0.07, { type: 'square', vol: last ? 0.16 : 0.1 }),
  coin: (i = 0) => { tone(988 + i * 40, 0, 0.08, { type: 'triangle', vol: 0.18 }); tone(1319 + i * 40, 0.07, 0.16, { type: 'triangle', vol: 0.18 }) },
  chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, { vol: 0.2 })),
  fanfare: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.2, { type: 'triangle', vol: 0.22 })); [784, 988, 1319].forEach((f) => tone(f, 0.4, 0.7, { type: 'triangle', vol: 0.18 })) },
  balanceAdd: () => {
    tone(330, 0, 0.047, { type: 'triangle', vol: 0.12, to: 120 })
    tone(3960, 0.028, 0.03, { type: 'triangle', vol: 0.085, to: 2820 })
    tone(1440, 0.04, 0.25, { vol: 0.22 })
    tone(3192, 0.04, 0.095, { vol: 0.10 })
    tone(1960, 0.13, 0.27, { vol: 0.19 })
    tone(4570, 0.13, 0.075, { vol: 0.08 })
  },
  balanceDeduct: () => {
    tone(420, 0, 0.13, { type: 'triangle', vol: 0.18, to: 310 })
    tone(275, 0.11, 0.23, { type: 'triangle', vol: 0.20, to: 150 })
    tone(140, 0.11, 0.16, { vol: 0.08, to: 90 })
  },
  down: () => tone(400, 0, 0.3, { type: 'sawtooth', vol: 0.12, to: 150 }),
  warn: () => { tone(880, 0, 0.18, { type: 'square', vol: 0.15 }); tone(660, 0.22, 0.18, { type: 'square', vol: 0.15 }); tone(880, 0.44, 0.18, { type: 'square', vol: 0.15 }) },
  hush: () => { tone(700, 0, 0.5, { vol: 0.15, to: 300 }); tone(500, 0.1, 0.5, { vol: 0.1, to: 200 }) },
  pop: (i = 0) => tone(600 + i * 60, 0, 0.09, { type: 'triangle', vol: 0.18 }),
  go: () => [523, 784].forEach((f, i) => tone(f, i * 0.1, 0.2, { type: 'triangle', vol: 0.18 })),
  whoosh: () => tone(200, 0, 0.5, { type: 'sine', vol: 0.12, to: 900 }),
  bell: () => { tone(1568, 0, 0.4, { vol: 0.2 }); tone(2093, 0.08, 0.5, { vol: 0.15 }) },
}
// Spoken announcement of the picked student (free on-device Arabic TTS, deep male voice if available; silent when muted).
const MALE = /majed|maged|tarik|tarek|naayf|hamed|hamad|khalid|male|رجل|ماجد|طارق|مجد/i
const pickVoice = () => {
  const vs = (speechSynthesis.getVoices() || []).filter((x) => /^ar/i.test(x.lang || ''))
  const score = (v) => (/ar[-_]SA/i.test(v.lang) ? 4 : 0) + (MALE.test(v.name) ? 6 : 0) + (/enhanced|premium|natural|neural/i.test(v.name) ? 2 : 0) + (/female|laila|maged? ?f|zariyah|salma|hoda/i.test(v.name) && !MALE.test(v.name) ? -5 : 0) + (v.localService ? 1 : 0)
  return vs.sort((a, b) => score(b) - score(a))[0] || null
}
// Always tries to speak: site voice (clip on this device) first, then the phone's Arabic voice.
// Resolves 'site' | 'device' | 'none' | 'muted' so the UI can show what happened.
export async function speakName(fullName) {
  if (isMuted()) return 'muted'
  try {
    const v = await import('./voice')
    if (await v.playAnnounce(fullName)) return 'site'
  } catch { /* fall through */ }
  return deviceSpeak(fullName) ? 'device' : 'none'
}
function deviceSpeak(fullName) {
  if (isMuted()) return false
  try {
    if (!('speechSynthesis' in window)) return false
    const nm = String(fullName || '').trim().split(/\s+/).slice(0, 2).join(' ')
    if (!nm) return false
    const say = () => {
      const u = new SpeechSynthesisUtterance(`الطَّالِبُ الْمُخْتَارُ: ${nm}`)
      u.lang = 'ar-SA'; u.rate = 0.78; u.pitch = 0.7; u.volume = Math.min(1, getVol() * 1.6)
      const v = pickVoice(); if (v) { u.voice = v; u.lang = v.lang }
      speechSynthesis.cancel(); speechSynthesis.speak(u)
    }
    if (!speechSynthesis.getVoices().length) { let done = false; const go = () => { if (!done) { done = true; say() } }; speechSynthesis.addEventListener('voiceschanged', go, { once: true }); setTimeout(go, 600) } else setTimeout(say, 350)
    return true
  } catch { return false }
}
// Points added to a group: one rising "coin" per point (up to 10), then a chime for big amounts.
export function playPoints(d) {
  if (d < 0) return sfx.down()
  const n = Math.min(d, 10)
  for (let i = 0; i < n; i++) setTimeout(() => sfx.coin(i), i * 110)
  if (d >= 5) setTimeout(sfx.chime, n * 110 + 80)
}
