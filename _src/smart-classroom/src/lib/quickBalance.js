const snapshots = new Map(), listeners = new Map(), loads = new Map(), demoScores = new Map()
let database
const getDb = () => database ||= new Promise((resolve, reject) => {
  const q = indexedDB.open('smart-classroom-quick-balance', 1)
  q.onupgradeneeded = () => q.result.createObjectStore('balances')
  q.onsuccess = () => { const db = q.result; db.onversionchange = () => { db.close(); database = undefined }; resolve(db) }
  q.onerror = () => { database = undefined; reject(q.error) }
  q.onblocked = () => { database = undefined; reject(new Error('blocked')) }
})
export const quickKey = (user, classroom, student, demo) => JSON.stringify([demo ? 'demo' : 'local', user, classroom, student])
export const quickValue = k => snapshots.get(k) ?? null
export function subscribeQuick(k, fn) {
  if (!listeners.has(k)) listeners.set(k, new Set())
  listeners.get(k).add(fn)
  return () => { const set = listeners.get(k); if (set?.delete(fn) && !set.size) listeners.delete(k) }
}
function publish(k, value) { snapshots.set(k, value); listeners.get(k)?.forEach(fn => fn()) }
export function loadQuick(k, demo) {
  if (demo) { publish(k, demoScores.get(k) || 0); return Promise.resolve() }
  if (loads.has(k)) return loads.get(k)
  const read = getDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction('balances'), r = tx.objectStore('balances').get(k)
    const before = snapshots.get(k)
    tx.oncomplete = () => { if (snapshots.get(k) === before) publish(k, r.result || 0); resolve() }
    tx.onabort = () => reject(tx.error)
  })).finally(() => loads.delete(k))
  loads.set(k, read)
  return read
}
export function clearQuickDemo() { for (const k of demoScores.keys()) publish(k, 0); demoScores.clear() }
export async function addQuick(k, demo) {
  if (demo) { const value = (demoScores.get(k) || 0) + 5; demoScores.set(k, value); publish(k,value); return }
  const db = await getDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('balances', 'readwrite'), store = tx.objectStore('balances'), r = store.get(k)
    let value
    r.onsuccess = () => { value = (r.result || 0) + 5; store.put(value, k) }
    tx.oncomplete = () => { publish(k, value); resolve() }
    tx.onabort = () => reject(tx.error)
  })
}
