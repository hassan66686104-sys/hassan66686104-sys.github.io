export const rewards = [
  ['game', 'اختيار لعبة صفية قصيرة', 5], ['role', 'دور مساعد المعلم', 6],
  ['board', 'الرسم على السبورة لدقيقتين', 7], ['quiz', 'اختيار سؤال التحدي', 8],
  ['seat', 'اختيار مقعد متاح بإذن المعلم', 10], ['art', 'وقت رسم في نهاية النشاط', 10],
  ['book', 'اختيار قصة تُقرأ للصف', 12], ['partner', 'اختيار زميل لنشاط ثنائي بموافقته', 12],
  ['sticker', 'ملصق تشجيعي', 14], ['break', 'استراحة اختيارية قصيرة داخل الصف', 15],
  ['extra-break', 'استئذان إضافي بإشراف المعلم', 15], ['cert', 'شهادة تقدير', 18], ['gift', 'هدية بسيطة من المعلم', 25],
  ['chocolate', 'شوكولاتة إذا سمحت المدرسة ولا توجد حساسية', 25],
]
const memory = new Map()
const blank = () => ({ entries: [], prices: {} })
const key = ({ user, classroom }) => JSON.stringify([user, classroom])
const open = () => new Promise((resolve, reject) => {
  const r = indexedDB.open('smart-classroom-behavior', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('class-ledgers')
  r.onsuccess = () => resolve(r.result)
  r.onerror = () => reject(r.error)
  r.onblocked = () => reject(new Error('blocked'))
})
export function clearBehaviorDemo() { memory.clear() }
export async function readBehavior(ctx) {
  if (ctx.demo) return memory.get(key(ctx)) || blank()
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const req = db.transaction('class-ledgers').objectStore('class-ledgers').get(key(ctx))
      req.onsuccess = () => resolve(req.result || blank())
      req.onerror = () => reject(req.error)
    })
  } finally { db.close() }
}
async function writeBehavior(ctx, change) {
  const k = key(ctx)
  if (ctx.demo) {
    const result = change(memory.get(k) || blank()); memory.set(k, result); return result
  }
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('class-ledgers', 'readwrite'), store = tx.objectStore('class-ledgers')
      let result, error
      const req = store.get(k)
      req.onsuccess = () => {
        try { result = change(req.result || blank()); store.put(result, k) }
        catch (e) { error = e; tx.abort() }
      }
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(error || tx.error || new Error('aborted'))
    })
  } finally { db.close() }
}
const qatarDate = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Qatar', year: 'numeric', month: 'numeric', day: 'numeric' })
export function behaviorWeek(ms) {
  const parts = Object.fromEntries(qatarDate.formatToParts(ms).map(p => [p.type, Number(p.value)]))
  const d = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  d.setUTCDate(d.getUTCDate() - d.getUTCDay())
  return d.toISOString().slice(0, 10)
}
export function behaviorStudent(ledger, student, now = Date.now()) {
  const entries = ledger.entries.filter(e => e.student === student)
  const balance = entries.reduce((sum, e) => sum + (e.undone ? 0 : e.delta), 0)
  const week = behaviorWeek(now)
  const violations = entries.filter(e => e.kind === 'deduct' && !e.undone && e.week === week).length
  return { entries, balance, violations }
}
export const rewardPrice = (ledger, reward) => ledger.prices[reward[0]] ?? reward[2]
export function validBehaviorAmount(n) { return Number.isInteger(n) && n >= 1 && n <= 9999 }
export async function changeBehavior(ctx, action) {
  const student = ctx.student
  let entry
  const ledger = await writeBehavior(ctx, prev => {
    const { entries, balance } = behaviorStudent(prev, student)
    if (action.kind === 'price') {
      if (!rewards.some(r => r[0] === action.reward) || !validBehaviorAmount(action.amount)) throw new Error('amount')
      return { ...prev, prices: { ...prev.prices, [action.reward]: action.amount } }
    }
    if (action.kind === 'undo') {
      const last = entries.filter(e => !e.undone).at(-1)
      if (last?.id !== action.id) throw new Error('changed')
      return { ...prev, entries: prev.entries.map(e => e.id === action.id ? { ...e, undone: true } : e) }
    }
    let amount = action.amount, reason = action.reason?.trim().slice(0, 100)
    if (action.kind === 'redeem') {
      const reward = rewards.find(r => r[0] === action.reward)
      if (!reward) throw new Error('changed')
      amount = rewardPrice(prev, reward); reason = reward[1]
      if (amount !== action.amount) throw new Error('changed')
      if (balance < amount) throw new Error('insufficient')
    }
    if (!['deposit', 'deduct', 'redeem'].includes(action.kind) || !validBehaviorAmount(amount)) throw new Error('amount')
    if (!reason) throw new Error('reason')
    const at = Date.now()
    const delta = action.kind === 'deposit' ? amount : action.kind === 'deduct' ? -Math.min(amount, balance) : -amount
    entry = { id: crypto.randomUUID(), student, at, week: behaviorWeek(at), kind: action.kind, delta, reason }
    return { ...prev, entries: [...prev.entries, entry] }
  })
  return { ledger, entry }
}
