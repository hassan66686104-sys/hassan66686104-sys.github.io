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

let cur = null
const play = (blob) => new Promise((res) => {
  const a = new Audio(URL.createObjectURL(blob)); cur = a
  a.onended = () => res(true); a.onerror = () => res(false)
  a.play().catch(() => res(false))
})
// Resolves true when the site voice spoke; false means the caller should fall back to the device voice.
export async function playAnnounce(fullName) {
  try {
    const b = await idbGet(nameKey(fullName)); if (!b) return false
    if (cur) { cur.pause(); cur = null }
    const intro = await (await fetch('./voice/intro.mp3')).blob()
    const nm = new Blob([b64(b)], { type: 'audio/mpeg' })
    if (!(await play(intro))) return false
    await new Promise((r) => setTimeout(r, 120))
    return await play(nm)
  } catch { return false }
}
