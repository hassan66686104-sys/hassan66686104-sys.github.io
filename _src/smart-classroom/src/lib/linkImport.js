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
  if (!/roster=/.test(location.hash)) return
  const json = await decodeRoster(location.hash)
  if (json) sessionStorage.setItem(KEY, json)
  history.replaceState(null, '', location.pathname + location.search)
}

export function takePendingRoster() {
  const j = sessionStorage.getItem(KEY)
  if (!j) return null
  sessionStorage.removeItem(KEY)
  try { return toRosterList(j) } catch { return null }
}
export const hasPendingRoster = () => !!sessionStorage.getItem(KEY)
