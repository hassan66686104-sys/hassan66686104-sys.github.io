// Private data pack: roster + student photos, encrypted with AES-256-GCM.
// The encrypted file is public but unreadable; the key only exists in the private link (#pack=name.key),
// which the browser never sends to a server. Decrypted data is stored in the teacher's own account/device.
import { rows, update, toast } from './store'
import { applyRoster } from './contacts'
import { toRosterList } from './linkImport'
import { importVoicePack } from './voice'

const b64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) }
export const parsePackRef = (t) => { const m = /pack=([0-9a-f]{8,32})\.([A-Za-z0-9_-]{40,})/.exec(String(t || '')); return m ? { name: m[1], key: m[2] } : null }

export async function loadPack({ name, key }) {
  const res = await fetch(`./p/${name}.bin`, { cache: 'no-store' })
  if (!res.ok) throw new Error('الملف غير موجود')
  const buf = new Uint8Array(await res.arrayBuffer())
  const k = await crypto.subtle.importKey('raw', b64u(key), 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, k, buf.slice(12))
  return JSON.parse(new TextDecoder().decode(plain))
}

export const savedPackRef = () => { try { const [name, key] = (localStorage.getItem('sc-pack-ref') || '').split('.'); return name && key ? { name, key } : null } catch { return null } }
export async function importPack(ref) {
  const pack = await loadPack(ref)
  try { localStorage.setItem('sc-pack-ref', ref.name + '.' + ref.key) } catch { /* ignore */ }
  let r = { added: 0, updated: 0, classes: 0 }, n = 0
  if (pack.roster?.length) r = applyRoster(toRosterList(JSON.stringify(pack.roster)))
  const photos = pack.photos || {}
  const byName = {}
  for (const x of pack.roster || []) if (photos[x[2]]) byName[String(x[1]).trim()] = photos[x[2]]
  for (const s of rows('sc_students')) {
    const p = (s.student_code && photos[s.student_code]) || byName[String(s.full_name).trim()]
    if (p && s.photo !== p) { update('sc_students', s.id, { photo: p }); n++ }
  }
  const voices = await importVoicePack(ref)
  return { ...r, photos: n, voices }
}
export async function restoreMissingPhotos(ref = savedPackRef(), quiet = false) {
  if (!ref && !quiet) {
    const v = window.prompt('الصق رابط الصور (الذي أرسلناه لك) مرة واحدة فقط:')
    ref = parsePackRef(v)
    if (!ref) { toast('الرابط غير صحيح', 'error'); return 0 }
    try { localStorage.setItem('sc-pack-ref', ref.name + '.' + ref.key) } catch { /* ignore */ }
    try { const n = await importVoicePack(ref); if (n) toast(`🔊 تم تحميل ${n} صوت`, 'success') } catch { /* ignore */ }
  }
  if (!ref) return 0
  const pack = await loadPack(ref)
  const photos = pack.photos || {}
  const norm = (s) => String(s || '').replace(/[ًٌٍَُِّْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim()
  const byName = {}
  for (const x of pack.roster || []) if (photos[x[2]]) byName[norm(x[1])] = photos[x[2]]
  let n = 0
  for (const s of rows('sc_students')) {
    if (s.photo) continue
    const p = (s.student_code && photos[s.student_code]) || byName[norm(s.full_name)]
    if (p) { update('sc_students', s.id, { photo: p }); n++ }
  }
  if (!quiet || n) toast(n ? `🖼️ تمت استعادة ${n} صورة مفقودة` : 'كل الطلاب لديهم صور، لا يوجد مفقود', n ? 'success' : 'info')
  return n
}
export const packMsg = (r) => `تم الاستيراد: ${r.added} طالب جديد، ${r.updated} محدّث، ${r.classes} فصل جديد، ${r.photos} صورة${r.voices ? `، ${r.voices} صوت` : ''}`
export { toast }
