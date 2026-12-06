// Off-app alerts through the free ntfy.sh service: each section end is queued on the server with a delay, so the phone/iPad is notified even when the page is closed.
import { layout, DEFAULT_SECTIONS } from './lesson'
const HOST = 'https://ntfy.sh'
const SCHED = 'sc-push-sched'
const STAT = 'sc-push-status'
const HORIZON = 2.9 * 86400 // ntfy accepts delays up to 3 days
export const newTopic = () => { const a = new Uint8Array(14); crypto.getRandomValues(a); return 'sc-' + Array.from(a, (x) => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('') }
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) }
const b64 = (s) => { const b = new TextEncoder().encode(s); let t = ''; b.forEach((x) => (t += String.fromCharCode(x))); return `=?UTF-8?B?${btoa(t)}?=` }
const rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') } catch { return d } }
const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} }
export const pushStatus = () => rd(STAT, null)
const setStat = (o) => { wr(STAT, { ...o, at: Date.now() }); window.dispatchEvent(new Event('sc-push-stat')) }

const hm = (t) => { const [h, m] = String(t || '').split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 3600 + m * 60 : null }
// every section end in the next ~3 days: [{id, at (unix s), title, text}]
export function upcoming(cfg, now = new Date()) {
  const out = [], t0 = Math.floor(now.getTime() / 1000)
  const secs = cfg.sections?.length ? cfg.sections : DEFAULT_SECTIONS
  for (let d = 0; d <= 3; d++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d)
    if (!(cfg.days || []).includes(day.getDay())) continue
    for (const p of cfg.periods || []) {
      const s = hm(p.s), e = hm(p.e); if (s == null || e == null || e <= s) continue
      const L = layout(p, secs)
      for (const x of L.secs) {
        const at = Math.round(day.getTime() / 1000 + s + x.to)
        if (at < t0 + 20 || at > t0 + HORIZON) continue
        const last = x.i === L.secs.length - 1
        const text = last ? `انتهى ${x.n}، وانتهت الحصة` : `انتهى ${x.n}`
        const title = p.n || 'شريط الحصة'
        out.push({ id: `e${Math.floor(at / 60)}-${hash(text + title)}`, at, title, text })
      }
    }
  }
  return out.sort((a, b) => a.at - b.at)
}
const post = (topic, ev) => fetch(`${HOST}/${topic}/${ev.id}`, { method: 'POST', body: ev.text, headers: { Delay: String(ev.at), Title: b64(ev.title), Priority: '4', Tags: 'bell' } })

let busy = false
export async function syncPush(cfg) {
  const p = cfg.push
  if (!p?.on || !p.topic || busy) return
  busy = true
  try {
    const mine = rd(SCHED, {}) // { topic, ids: {id: at} }
    let ids = mine.topic === p.topic ? mine.ids || {} : {}
    const now = Math.floor(Date.now() / 1000)
    for (const k of Object.keys(ids)) if (ids[k] < now) delete ids[k]
    const want = upcoming(cfg), wantIds = new Set(want.map((e) => e.id))
    // cancel queued ones that no longer match the settings
    for (const k of Object.keys(ids)) if (!wantIds.has(k)) { try { await fetch(`${HOST}/${p.topic}/${k}`, { method: 'DELETE' }) } catch {} delete ids[k] }
    let sent = 0, fail = ''
    for (const ev of want) {
      if (ids[ev.id]) continue
      try {
        const r = await post(p.topic, ev)
        if (r.status === 429) { fail = 'limit'; break }
        if (!r.ok) { fail = 'http' + r.status; break }
        ids[ev.id] = ev.at; sent++
        wr(SCHED, { topic: p.topic, ids })
      } catch { fail = 'net'; break }
      await new Promise((r) => setTimeout(r, 350))
    }
    wr(SCHED, { topic: p.topic, ids })
    setStat({ ok: !fail || Object.keys(ids).length > 0, n: Object.keys(ids).length, last: Math.max(0, ...Object.values(ids)), fail })
  } finally { busy = false }
}
export async function cancelAll(cfg) {
  const p = cfg.push, mine = rd(SCHED, {})
  if (!p?.topic) return
  for (const k of Object.keys(mine.ids || {})) { try { await fetch(`${HOST}/${p.topic}/${k}`, { method: 'DELETE' }) } catch {} }
  wr(SCHED, {}); setStat({ ok: true, n: 0, off: true })
}
export async function testPush(topic) {
  try {
    const r = await fetch(`${HOST}/${topic}`, { method: 'POST', body: 'التنبيهات تعمل ✔️ سيصلك إشعار عند انتهاء كل قسم', headers: { Title: b64('الفصل الذكي'), Priority: '4' } })
    return r.ok
  } catch { return false }
}
