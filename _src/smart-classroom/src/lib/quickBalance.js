import { shopItemById, shopPriceValid } from './coinShop'
const scores = v => typeof v === 'number' ? { value: v, version: null } : v || { value: 0, version: null }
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
  if (demo) { publish(k, scores(demoScores.get(k)).value); return Promise.resolve() }
  if (loads.has(k)) return loads.get(k)
  const read = getDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction('balances'), r = tx.objectStore('balances').get(k)
    const before = snapshots.get(k)
    tx.oncomplete = () => { if (snapshots.get(k) === before) publish(k, scores(r.result).value); resolve() }
    tx.onabort = () => reject(tx.error)
  })).finally(() => loads.delete(k))
  loads.set(k, read)
  return read
}
export function clearQuickDemo() { for (const k of configs.keys()) if (k.startsWith('["demo-rules",')) resetGradeRules(k); for (const k of demoScores.keys()) publish(k, 0); demoScores.clear(); demoShop.clear() }
async function updateQuick(k, demo, apply) {
  const version = crypto.randomUUID()
  if (demo) {
    const { value: previous, version: prior } = scores(demoScores.get(k)), next = apply(previous, prior)
    demoScores.set(k, { value: next, version }); publish(k, next); return { previous, next, version }
  }
  const db = await getDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('balances', 'readwrite'), store = tx.objectStore('balances'), r = store.get(k), versionKey = 'revision:' + k, rev = store.get(versionKey)
    let previous, next, error
    rev.onsuccess = () => { try { const old = scores(r.result); previous = old.value; next = apply(previous, rev.result ?? old.version); store.put(next, k); store.put(version, versionKey) } catch (e) { error = e; tx.abort() } }
    tx.oncomplete = () => { publish(k, next); resolve({ previous, next, version }) }
    tx.onabort = () => reject(error || tx.error)
  })
}
export async function changeQuick(k, demo, delta, credit = 0) {
  if (!Number.isInteger(delta) || !delta || Math.abs(delta) > 19998) throw new Error('invalid points')
  return updateQuick(k, demo, value => delta > 0 ? value + delta : value - Math.min(-delta, Math.max(0, value + credit)))
}
export function undoQuick(k, demo, result) {
  return updateQuick(k, demo, (value, version) => { if (version !== result.version || value !== result.next) throw new Error('changed'); return result.previous })
}
const shopLedgerKey = key => 'shop-ledger:' + key
const demoShop = new Map()
export async function shopHistory(key, demo) {
  if (demo) return demoShop.get(key) || []
  const db = await getDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('balances'), read = tx.objectStore('balances').get(shopLedgerKey(key))
    tx.oncomplete = () => resolve(read.result || [])
    tx.onabort = () => reject(tx.error)
  })
}
// Balance, revision and receipt commit together. Refuse insufficient funds instead of clipping the debit.
export async function redeemShop(key, demo, itemId, price, credit, requestId) {
  const item = shopItemById(itemId)
  if (!item || !shopPriceValid(price) || !Number.isFinite(credit) || credit < 0 || !requestId) throw new Error('invalid')
  const receipt = { id: requestId, item: item.id, label: item.name, price, at: new Date().toISOString() }
  const debit = value => {
    if (Math.max(0, value + credit) < price) throw new Error('insufficient')
    return value - price
  }
  if (demo) {
    const ledger = demoShop.get(key) || [], old = ledger.find(row => row.id === requestId)
    if (old) return old
    const next = debit(scores(demoScores.get(key)).value)
    demoScores.set(key, { value: next, version: crypto.randomUUID() })
    demoShop.set(key, [receipt, ...ledger]); publish(key, next); return receipt
  }
  const db = await getDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('balances', 'readwrite'), store = tx.objectStore('balances')
    const balance = store.get(key), log = store.get(shopLedgerKey(key))
    let next, result, error
    log.onsuccess = () => {
      try {
        const ledger = log.result || []
        result = ledger.find(row => row.id === requestId)
        if (result) return
        next = debit(scores(balance.result).value); result = receipt
        store.put(next, key); store.put(crypto.randomUUID(), 'revision:' + key)
        store.put([receipt, ...ledger], shopLedgerKey(key))
      } catch (e) { error = e; tx.abort() }
    }
    tx.oncomplete = () => { if (next !== undefined) publish(key, next); resolve(result) }
    tx.onabort = () => reject(error || tx.error)
  })
}
export const defaultGradeTiers = [{ pct: 100, points: 20 }, { pct: 90, points: 15 }, { pct: 50, points: 5 }]
const configs = new Map(), emptyRules = Object.freeze({})
export function gradeRuleKey(user, classroom, demo) { return JSON.stringify([demo ? 'demo-rules' : 'local-rules', user, classroom]) }
export function gradeRules(key, demo) {
  if (!configs.has(key)) {
    let value = emptyRules
    if (!demo) { try { value = JSON.parse(localStorage.getItem('sc-balance-grade-rules:' + key)) || emptyRules } catch {} }
    configs.set(key, value)
  }
  return configs.get(key)
}
export function saveGradeRule(key, demo, column, rule) {
  const updated = { ...gradeRules(key, demo), [column]: rule }
  if (!demo) localStorage.setItem('sc-balance-grade-rules:' + key, JSON.stringify(updated))
  configs.set(key, updated); listeners.get(key)?.forEach(fn => fn())
}
export function resetGradeRules(key) { configs.delete(key); listeners.get(key)?.forEach(fn => fn()) }
const gradeMemo = new WeakMap()
export function classGradeCredit(data, classroom, rules) {
  let cache = gradeMemo.get(rules)
  if (cache?.grades === data.sc_grades && cache?.columns === data.sc_grade_columns && cache?.classroom === classroom) return cache.values
  const values = new Map(), active = new Map()
  for (const [id, rule] of Object.entries(rules)) {
    const col = data.sc_grade_columns.get(id)
    if (rule.enabled && col?.classroom_id === classroom && Number(col.max_score) > 0) active.set(id, { max: Number(col.max_score), tiers: [...rule.tiers].sort((a, b) => b.pct - a.pct) })
  }
  if (active.size) for (const grade of data.sc_grades.values()) {
    const col = active.get(grade.column_id)
    if (!col || grade.score == null) continue
    const pct = Number(grade.score) / col.max * 100
    const tier = col.tiers.find(t => pct + 1e-8 >= t.pct)
    if (tier) values.set(grade.student_id, (values.get(grade.student_id) || 0) + tier.points)
  }
  gradeMemo.set(rules, { grades: data.sc_grades, columns: data.sc_grade_columns, classroom, values })
  return values
}
