// One-tap private roster import. The data rides in the URL fragment (#roster=...),
// which browsers never send to any server and which is not stored in the public repo.
const KEY = 'sc-pending-roster'
const b64uToBytes = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) }

// Accepts a full link, "#roster=..." or the bare code. Returns the raw JSON string or null.
export async function decodeRoster(text) {
  const t = String(text || '').trim()
  const m = /roster=([A-Za-z0-9_-]+)/.exec(t) || /^([A-Za-z0-9_-]{40,})$/.exec(t)
  if (!m) return null
  try {
    const stream = new Blob([b64uToBytes(m[1])]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    const json = await new Response(stream).text()
    const arr = JSON.parse(json)
    return Array.isArray(arr) && arr.length ? json : null
  } catch { return null }
}
export const toRosterList = (json) => JSON.parse(json).map(([cls, full_name, student_code, nameEn, bdate, email, parentQid, phones]) => ({
  cls, full_name, student_code, info: { nameEn, bdate, email, parentQid, phones: (phones || []).map((num, k) => ({ label: `رقم ${k + 1}`, num })) },
}))

export async function captureRosterLink() {
  const pk = /pack=([0-9a-f]{8,32}\.[A-Za-z0-9_-]{40,})/.exec(location.hash)
  if (pk) { sessionStorage.setItem('sc-pending-pack', pk[1]); history.replaceState(null, '', location.pathname + location.search); return }
  if (!/roster=/.test(location.hash)) return
  const json = await decodeRoster(location.hash)
  if (json) sessionStorage.setItem(KEY, json); else sessionStorage.setItem('sc-bad-roster', '1')
  history.replaceState(null, '', location.pathname + location.search)
}

export function takePendingRoster() {
  const j = sessionStorage.getItem(KEY)
  if (!j) return null
  sessionStorage.removeItem(KEY)
  try { return toRosterList(j) } catch { return null }
}
export const hasPendingRoster = () => !!sessionStorage.getItem(KEY)
export const takeBadRoster = () => { const b = sessionStorage.getItem('sc-bad-roster'); sessionStorage.removeItem('sc-bad-roster'); return !!b }

// Stale-build guard: if the cached page is older than the one on the server, reload once.
export async function ensureLatestBuild() {
  try {
    const cur = [...document.scripts].map((x) => x.src).find((u) => /\/assets\/index-[^/]+\.js/.test(u))
    if (!cur || sessionStorage.getItem('sc-reloaded')) return
    const html = await (await fetch(location.pathname + '?v=' + Date.now(), { cache: 'no-store' })).text()
    const m = /assets\/(index-[A-Za-z0-9_-]+\.js)/.exec(html)
    if (m && !cur.endsWith(m[1])) { sessionStorage.setItem('sc-reloaded', '1'); location.reload(); await new Promise(() => {}) }
  } catch { /* offline */ }
}

export const takePendingPack = () => { const v = sessionStorage.getItem('sc-pending-pack'); sessionStorage.removeItem('sc-pending-pack'); if (!v) return null; const [name, key] = v.split('.'); return { name, key } }
