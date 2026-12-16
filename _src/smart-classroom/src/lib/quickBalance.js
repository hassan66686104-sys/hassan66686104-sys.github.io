import { shopItemById, shopPriceValid } from './coinShop'
import { coinSync, cloudCoinRule, cloudShopHistory } from './coinSync'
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
const kParts = key => JSON.parse(key)
export const quickValue = k => {
  const [type,owner,,student] = kParts(k)
  const sync = coinSync.get()
  return type === 'local' && sync.owner === owner && sync.mode === 'active' ? sync.wallets.get(student) ?? 0 : snapshots.get(k) ?? null
}
coinSync.subscribe(() => { for (const [key,fns] of listeners) if (kParts(key)[0].startsWith('local')) fns.forEach(fn=>fn()) })
const modeForWrite = key => {
  const {owner,mode,stale}=coinSync.get()
  if (owner!==kParts(key)[1] || stale || !['active','local'].includes(mode)) throw new Error('coin-sync-unavailable')
  return mode
}
export function subscribeQuick(k, fn) {
  if (!listeners.has(k)) listeners.set(k, new Set())
  listeners.get(k).add(fn)
  return () => { const set = listeners.get(k); if (set?.delete(fn) && !set.size) listeners.delete(k) }
}
function publish(k, value) { snapshots.set(k, value); listeners.get(k)?.forEach(fn => fn()) }
export function loadQuick(k, demo) {
  if (demo) { publish(k, scores(demoScores.get(k)).value); return Promise.resolve() }
  if (coinSync.get().owner===kParts(k)[1] && coinSync.get().mode === 'active') return Promise.resolve()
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
  if (!demo && modeForWrite(k) === 'active') {
    const event = await coinSync.send(kParts(k)[3],{kind:delta>0?'add':'deduct',amount:Math.abs(delta)})
    return {previous:Number(event.before_balance),next:Number(event.after_balance),version:event.event_id}
  }
  return updateQuick(k, demo, value => delta > 0 ? value + delta : value - Math.min(-delta, Math.max(0, value + credit)))
}
export async function undoQuick(k, demo, result) {
  if (!demo && modeForWrite(k) === 'active') return coinSync.send(kParts(k)[3],{kind:'undo',amount:0,related:result.version})
  return updateQuick(k, demo, (value, version) => { if (version !== result.version || value !== result.next) throw new Error('changed'); return result.previous })
}
const shopLedgerKey = key => 'shop-ledger:' + key
const demoShop = new Map()
export async function shopHistory(key, demo) {
  if (demo) return demoShop.get(key) || []
  const db = await getDb()
  const local = await new Promise((resolve, reject) => {
    const tx = db.transaction('balances'), read = tx.objectStore('balances').get(shopLedgerKey(key))
    tx.oncomplete = () => resolve(read.result || [])
    tx.onabort = () => reject(tx.error)
  })
  const [,owner,,student] = kParts(key)
  if (coinSync.get().owner!==owner || coinSync.get().mode !== 'active') return local
  const cloud = await cloudShopHistory(owner,student)
  return [...cloud.map(e=>({id:e.event_id,itemId:e.reward,label:shopItemById(e.reward)?.name||e.reward,price:e.amount,at:e.created_at})),...local]
}
// Balance, revision and receipt commit together. Refuse insufficient funds instead of clipping the debit.
export async function redeemShop(key, demo, itemId, price, credit, requestId) {
  const item = shopItemById(itemId)
  if (!item || !shopPriceValid(price) || !Number.isFinite(credit) || credit < 0 || !requestId) throw new Error('invalid')
  const receipt = { id: requestId, item: item.id, label: item.name, price, at: new Date().toISOString() }
  if (!demo && modeForWrite(key) === 'active') {
    const event = await coinSync.send(kParts(key)[3],{id:requestId,kind:'redeem',amount:price,reward:itemId})
    return {...receipt,at:event.created_at}
  }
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
let cloudRuleViews = new Map(), lastRuleSnapshot
const activeColumns = new Map()
export function gradeRules(key, demo) {
  const sync=coinSync.get()
  if (!demo && sync.owner===kParts(key)[1] && sync.mode==='active') {
    if (lastRuleSnapshot!==sync.rules) { lastRuleSnapshot=sync.rules; cloudRuleViews.clear() }
    const [,,classroom]=kParts(key)
    if (!cloudRuleViews.has(key)) cloudRuleViews.set(key,Object.fromEntries([...sync.rules].filter(([id])=>activeColumns.get(id)===classroom)))
    return cloudRuleViews.get(key)
  }
  if (!configs.has(key)) {
    let value = emptyRules
    if (!demo) { try { value = JSON.parse(localStorage.getItem('sc-balance-grade-rules:' + key)) || emptyRules } catch {} }
    configs.set(key, value)
  }
  return configs.get(key)
}
export async function saveGradeRule(key, demo, column, rule) {
  if (!demo && modeForWrite(key) === 'active') return cloudCoinRule(kParts(key)[1],column,rule)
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

// Track only authenticated roster IDs to associate the account's rules to visible classes.
export function bindCloudGradeColumns(columns) {
  activeColumns.clear()
  for (const c of columns) activeColumns.set(c.id,c.classroom_id)
  cloudRuleViews.clear()
  for (const [key,fns] of listeners) if (kParts(key)[0]==='local-rules') fns.forEach(fn=>fn())
}

export async function readLegacyCoinSetup(owner, students, columns) {
  const db=await getDb()
  const balances=await new Promise((resolve,reject)=>{
    const tx=db.transaction('balances'), store=tx.objectStore('balances'), result=[]
    for (const s of students.filter(s=>s.owner_id===owner)) {
      const q=store.get(quickKey(owner,s.classroom_id,s.id,false))
      q.onsuccess=()=>{ if(q.result!==undefined)result.push({student_id:s.id,manual_balance:scores(q.result).value}) }
    }
    tx.oncomplete=()=>resolve(result.sort((a,b)=>a.student_id.localeCompare(b.student_id)))
    tx.onabort=()=>reject(tx.error)
  })
  const rules=[]
  for (const c of columns.filter(c=>c.owner_id===owner)) {
    const local=JSON.parse(localStorage.getItem('sc-balance-grade-rules:'+gradeRuleKey(owner,c.classroom_id,false))||'{}')
    const rule=local[c.id]
    if (rule?.enabled) rules.push({column_id:c.id, tiers:rule.tiers})
  }
  return {balances,rules:rules.sort((a,b)=>a.column_id.localeCompare(b.column_id))}
}
