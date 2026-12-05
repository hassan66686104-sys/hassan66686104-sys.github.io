// Site-provided Arabic voice (neural male voice, pre-rendered). The intro clip is generic and public.
// Name clips ride in the encrypted pack, are decrypted once and kept ONLY in this device's IndexedDB.
import { nameKey } from './contacts'
const DB = 'sc-voice', ST = 'names'
const open = () => new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
const idbGet = async (k) => { const d = await open(); return new Promise((res) => { const q = d.transaction(ST).objectStore(ST).get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null) }) }
const idbPut = async (m) => { const d = await open(); return new Promise((res) => { const t = d.transaction(ST, 'readwrite'); const s = t.objectStore(ST); for (const [k, v] of Object.entries(m)) s.put(v, k); t.oncomplete = () => res(true); t.onerror = () => res(false) }) }
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const b64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return b64(s) }

export async function importVoicePack({ name, key }) {
  try {
    const res = await fetch(`./p/${name}-a.bin`, { cache: 'no-store' }); if (!res.ok) return 0
    const buf = new Uint8Array(await res.arrayBuffer())
    const k = await crypto.subtle.importKey('raw', b64u(key), 'AES-GCM', false, ['decrypt'])
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12))
    const names = JSON.parse(new TextDecoder().decode(plain)).names || {}
    await idbPut(names)
    return Object.keys(names).length
  } catch { return 0 }
}

// ---- playback: ONE persistent <audio> element, unlocked on the first touch so iOS lets us play later from timers ----
const silentWav = () => { const n = 1600, b = new ArrayBuffer(44 + n * 2), v = new DataView(b); const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true)
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })) }
let SILENT = null
let el = null, unlocked = false, introBlob = null, lastError = ''
export const lastVoiceError = () => lastError
function setSession() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch { /* old iOS */ } }
function getEl() { if (!el) { el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', '') } return el }
export function unlockAudio() {
  setSession()
  if (unlocked) return
  const a = getEl(); a.src = SILENT || (SILENT = silentWav())
  a.play().then(() => { unlocked = true; a.pause() }).catch((e) => { lastError = String(e?.name || e) })
  getIntro().catch(() => {})
}
export function installAudioUnlock() {
  const f = () => { unlockAudio(); if (unlocked) { ['touchend', 'pointerdown', 'click'].forEach((e) => document.removeEventListener(e, f, true)) } }
  ;['touchend', 'pointerdown', 'click'].forEach((e) => document.addEventListener(e, f, true))
}
async function getIntro() { if (!introBlob) introBlob = await (await fetch('./voice/intro.mp3')).blob(); return introBlob }
const playBlob = (blob) => new Promise((res) => {
  const a = getEl(); const url = URL.createObjectURL(blob)
  const done = (ok) => { a.onended = a.onerror = null; res(ok) }
  a.onended = () => done(true); a.onerror = () => { lastError = 'media-error'; done(false) }
  a.src = url; a.volume = 1; a.muted = false
  a.play().catch((e) => { lastError = String(e?.name || e); done(false) })
})
const allKeys = async () => { const d = await open(); return new Promise((res) => { const q = d.transaction(ST).objectStore(ST).getAllKeys(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]) }) }
// Exact name first; otherwise a tight fuzzy match (same first and last word, or a unique match on the first two words) so a longer/shorter spelling still finds its clip.
async function clipFor(fullName) {
  let b = await idbGet(nameKey(fullName))
  if (!b) {
    const toks = nameKey(fullName).slice(2).split(' ').filter(Boolean)
    const keys = (await allKeys()).filter((k) => typeof k === 'string' && k.startsWith('n:')).map((k) => [k, k.slice(2).split(' ').filter(Boolean)])
    const first = keys.filter(([, kt]) => kt[0] === toks[0])
    const strong = first.filter(([, kt]) => kt.length > 1 && toks.length > 1 && kt[kt.length - 1] === toks[toks.length - 1] && kt[1] === toks[1])
    const two = first.filter(([, kt]) => kt[1] === toks[1])
    const hit = strong.length === 1 ? strong[0] : two.length === 1 ? two[0] : null
    if (hit) b = await idbGet(hit[0])
  }
  return b ? new Blob([b64(b)], { type: 'audio/mpeg' }) : null
}
// Recording on iPhone needs the audio session in play-and-record mode and our playback element idle.
export function beginRecordingSession() {
  import('./sound').then((m) => m.suspendSfx()).catch(() => {})
  try { if (el) { el.pause(); el.removeAttribute('src'); el.load() } } catch {}
  try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record' } catch {}
}
export function endRecordingSession() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} }
// Resolves true when the site voice spoke; false means the caller should fall back to the device voice.
export async function playAnnounce(fullName) {
  try {
    setSession()
    if (!(await voiceCount())) { try { const [name, key] = (localStorage.getItem('sc-pack-ref') || '').split('.'); if (name && key) await importVoicePack({ name, key }) } catch { /* ignore */ } }
    let nm = await clipFor(fullName)
    if (!nm && !sessionStorage.getItem('sc-voice-reimport')) { sessionStorage.setItem('sc-voice-reimport', '1'); try { const [name, key] = (localStorage.getItem('sc-pack-ref') || '').split('.'); if (name && key) { await importVoicePack({ name, key }); nm = await clipFor(fullName) } } catch {} }
    if (!nm) { lastError = 'no-clip'; return false }
    const intro = await getIntro()
    if (!(await playBlob(intro))) return false
    return await playBlob(nm)
  } catch (e) { lastError = String(e?.message || e); return false }
}
export async function voiceCount() { try { const d = await open(); return await new Promise((res) => { const q = d.transaction(ST).objectStore(ST).count(); q.onsuccess = () => res(q.result); q.onerror = () => res(0) }) } catch { return 0 } }
export async function voiceTest() {
  const d = await open()
  const key = await new Promise((res) => { const q = d.transaction(ST).objectStore(ST).getAllKeys(); q.onsuccess = () => res(q.result?.[0]); q.onerror = () => res(null) })
  setSession(); unlockAudio()
  const intro = await getIntro()
  if (!(await playBlob(intro))) return { ok: false, err: lastError }
  if (!key) return { ok: true, err: 'intro-only' }
  const b = await idbGet(key)
  return { ok: await playBlob(new Blob([b64(b)], { type: 'audio/mpeg' })), err: lastError }
}

// Alarm for the timer: synthesized WAV played through the same unlocked <audio> element (works on iOS).
let alarmBlob = null
function makeAlarm() {
  const sr = 22050, beeps = 4, per = 0.32, gap = 0.12, n = Math.floor(sr * (beeps * (per + gap)))
  const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf)
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) {
    const t = i / sr, k = t % (per + gap), on = k < per
    const env = on ? Math.min(1, k / 0.01, (per - k) / 0.03) : 0
    const f = 880 + (Math.floor(t / (per + gap)) % 2) * 220
    v.setInt16(44 + i * 2, Math.round(Math.sin(2 * Math.PI * f * t) * 0.8 * env * 32767), true)
  }
  return new Blob([buf], { type: 'audio/wav' })
}
export function playAlarm() {
  try {
    if (localStorage.getItem('sc-muted') === '1') return
    setSession(); if (!alarmBlob) alarmBlob = makeAlarm()
    playBlob(alarmBlob)
  } catch { /* ignore */ }
}
