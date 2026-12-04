// One-tap private roster import. The data rides in the URL fragment (#roster=...),
// which browsers never send to any server and which is not stored in the public repo.
const KEY = 'sc-pending-roster'
const b64uToBytes = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) }

export async function captureRosterLink() {
  const m = /[#&]roster=([A-Za-z0-9_-]+)/.exec(location.hash)
  if (!m) return
  try {
    const stream = new Blob([b64uToBytes(m[1])]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
    const json = await new Response(stream).text()
    const arr = JSON.parse(json)
    if (Array.isArray(arr) && arr.length) sessionStorage.setItem(KEY, json)
  } catch { /* ignore a broken link */ }
  history.replaceState(null, '', location.pathname + location.search)
}

export function takePendingRoster() {
  const j = sessionStorage.getItem(KEY)
  if (!j) return null
  sessionStorage.removeItem(KEY)
  try {
    return JSON.parse(j).map(([cls, full_name, student_code, nameEn, bdate, email, parentQid, phones]) => ({
      cls, full_name, student_code, info: { nameEn, bdate, email, parentQid, phones: (phones || []).map((num, k) => ({ label: `رقم ${k + 1}`, num })) },
    }))
  } catch { return null }
}
export const hasPendingRoster = () => !!sessionStorage.getItem(KEY)
