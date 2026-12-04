// Small WebAudio sound effects (no audio files). Mute is remembered on the device.
let ctx
const KEY = 'sc-muted'
export const isMuted = () => localStorage.getItem(KEY) === '1'
export const setMuted = (v) => localStorage.setItem(KEY, v ? '1' : '0')
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)() } catch { return null } }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}
function tone(freq, start, dur, { type = 'sine', vol = 0.2, to } = {}) {
  if (isMuted()) return
  const c = ac(); if (!c) return
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + start
  o.type = type; o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02)
}
export const sfx = {
  tick: (i = 0) => tone(500 + (i % 8) * 40, 0, 0.06, { type: 'square', vol: 0.08 }),
  coin: (i = 0) => { tone(988 + i * 40, 0, 0.08, { type: 'triangle', vol: 0.18 }); tone(1319 + i * 40, 0.07, 0.16, { type: 'triangle', vol: 0.18 }) },
  chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, { vol: 0.2 })),
  fanfare: () => { [523, 659, 784].forEach((f, i) => tone(f, i * 0.12, 0.2, { type: 'triangle', vol: 0.22 })); [784, 988, 1319].forEach((f) => tone(f, 0.4, 0.7, { type: 'triangle', vol: 0.18 })) },
  down: () => tone(400, 0, 0.3, { type: 'sawtooth', vol: 0.12, to: 150 }),
  warn: () => { tone(880, 0, 0.18, { type: 'square', vol: 0.15 }); tone(660, 0.22, 0.18, { type: 'square', vol: 0.15 }); tone(880, 0.44, 0.18, { type: 'square', vol: 0.15 }) },
  hush: () => { tone(700, 0, 0.5, { vol: 0.15, to: 300 }); tone(500, 0.1, 0.5, { vol: 0.1, to: 200 }) },
  pop: (i = 0) => tone(600 + i * 60, 0, 0.09, { type: 'triangle', vol: 0.18 }),
  go: () => [523, 784].forEach((f, i) => tone(f, i * 0.1, 0.2, { type: 'triangle', vol: 0.18 })),
  whoosh: () => tone(200, 0, 0.5, { type: 'sine', vol: 0.12, to: 900 }),
  bell: () => { tone(1568, 0, 0.4, { vol: 0.2 }); tone(2093, 0.08, 0.5, { vol: 0.15 }) },
}
// Spoken greeting with the student's name when picked (Arabic TTS; silent when muted).
export function speakName(fullName) {
  if (isMuted()) return
  try {
    if (!('speechSynthesis' in window)) return
    const first = String(fullName || '').trim().split(/\s+/)[0]
    if (!first) return
    const u = new SpeechSynthesisUtterance(`أحسنت يا ${first}`)
    u.lang = 'ar'
    u.rate = 0.95
    const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith('ar'))
    if (v) u.voice = v
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  } catch { /* no TTS */ }
}
// Points added to a group: one rising "coin" per point (up to 10), then a chime for big amounts.
export function playPoints(d) {
  if (d < 0) return sfx.down()
  const n = Math.min(d, 10)
  for (let i = 0; i < n; i++) setTimeout(() => sfx.coin(i), i * 110)
  if (d >= 5) setTimeout(sfx.chime, n * 110 + 80)
}
