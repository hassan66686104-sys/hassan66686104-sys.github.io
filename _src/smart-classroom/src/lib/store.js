import { clearQuickDemo } from './quickBalance'
// Central data store: in-memory tables, optimistic writes, a persistent outbox
// (so nothing is lost when the page closes or the network drops) and Supabase
// realtime so several devices stay in sync.
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

export const TABLES = [
  'sc_classrooms', 'sc_indicators', 'sc_groups', 'sc_students', 'sc_indicator_history',
  'sc_tasks', 'sc_task_assignments', 'sc_grade_columns', 'sc_grades', 'sc_notes', 'sc_attendance',
]

// children to remove locally when a parent row disappears
const CASCADE = {
  sc_classrooms: [['sc_students', 'classroom_id'], ['sc_groups', 'classroom_id'], ['sc_tasks', 'classroom_id'], ['sc_grade_columns', 'classroom_id']],
  sc_students: [['sc_indicator_history', 'student_id'], ['sc_task_assignments', 'student_id'], ['sc_grades', 'student_id'], ['sc_notes', 'student_id'], ['sc_attendance', 'student_id']],
  sc_tasks: [['sc_task_assignments', 'task_id']],
  sc_grade_columns: [['sc_grades', 'column_id']],
}
const SET_NULL = {
  sc_groups: [['sc_students', 'group_id']],
  sc_indicators: [['sc_students', 'indicator_id']],
}
// unique keys used to turn a duplicate insert into an update
const UNIQUE = {
  sc_grades: ['column_id', 'student_id'],
  sc_task_assignments: ['task_id', 'student_id'],
  sc_attendance: ['student_id', 'day'],
}

const emptyData = () => Object.fromEntries(TABLES.map((t) => [t, new Map()]))

let demoMode = false
export const isDemoMode = () => demoMode
let state = {
  status: 'loading', // loading | signed-out | syncing | ready
  user: null,
  data: emptyData(),
  pending: 0,
  online: true,
  version: 0,
  toasts: [],
}
const listeners = new Set()
let emitQueued = false
const dirty = new Set() // tables already copied during this emit cycle
function emit() {
  if (emitQueued) return
  emitQueued = true
  queueMicrotask(() => {
    emitQueued = false
    dirty.clear()
    state = { ...state, version: state.version + 1 }
    listeners.forEach((l) => l())
    scheduleSnap()
  })
}
function setState(patch) { state = { ...state, ...patch }; emit() }

export function useStore() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
}
export const getState = () => state
export const rows = (t) => Array.from(state.data[t].values())
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16) }))

// ---------- toasts ----------
let toastId = 0
export function toast(msg, kind = 'info') {
  const id = ++toastId
  setState({ toasts: [...state.toasts, { id, msg, kind }] })
  setTimeout(() => setState({ toasts: state.toasts.filter((t) => t.id !== id) }), 3500)
}

// ---------- local table helpers ----------
function touchTable(t) {
  if (dirty.has(t)) return
  dirty.add(t)
  state.data = { ...state.data, [t]: new Map(state.data[t]) }
}
function localSet(t, row) { touchTable(t); state.data[t].set(row.id, row); emit() }
function localDel(t, id) {
  if (!state.data[t].has(id)) return
  touchTable(t); state.data[t].delete(id)
  for (const [ct, key] of CASCADE[t] || []) {
    for (const r of rows(ct)) if (r[key] === id) localDel(ct, r.id)
  }
  for (const [ct, key] of SET_NULL[t] || []) {
    let touched = false
    for (const r of rows(ct)) if (r[key] === id) { if (!touched) { touchTable(ct); touched = true } state.data[ct].set(r.id, { ...r, [key]: null }) }
  }
  emit()
}


// ---------- offline snapshot (IndexedDB) ----------
// A copy of every table is kept on the device so the app opens and works with no internet.
const idbOpen = () => new Promise((res, rej) => { const r = indexedDB.open('smart-classroom', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
async function idbGet(k) { try { const db = await idbOpen(); return await new Promise((res) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined) }) } catch { return undefined } }
async function idbSet(k, v) { try { const db = await idbOpen(); await new Promise((res) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res }) } catch { /* ignore */ } }
const snapKey = () => `snap-${state.user?.id}`
let snapTimer = null
function scheduleSnap() {
  if (demoMode) return
  if (!state.user || state.status !== 'ready') return
  clearTimeout(snapTimer)
  snapTimer = setTimeout(() => {
    if (!state.user || state.status !== 'ready') return
    idbSet(snapKey(), Object.fromEntries(TABLES.map((t) => [t, Array.from(state.data[t].values())])))
  }, 1500)
}
async function loadSnap() {
  const snap = await idbGet(snapKey())
  if (!snap) return false
  const data = emptyData()
  for (const t of TABLES) for (const r of snap[t] || []) data[t].set(r.id, r)
  state.data = data
  return true
}

// ---------- outbox ----------
let outbox = []
let flushing = false
const outboxKey = () => `smart-classroom-outbox-${state.user?.id}`
function saveOutbox() {
  try { localStorage.setItem(outboxKey(), JSON.stringify(outbox)) } catch (e) { /* storage full */ }
  setState({ pending: outbox.length })
}
function loadOutbox() {
  try { outbox = JSON.parse(localStorage.getItem(outboxKey()) || '[]') } catch { outbox = [] }
}
function enqueue(item) {
  if (demoMode) return // demo: nothing is ever saved or sent

  // coalesce with items that have not started sending
  const start = flushing ? 1 : 0
  if (item.op === 'update') {
    for (let i = outbox.length - 1; i >= start; i--) {
      const o = outbox[i]
      if (o.t !== item.t || (o.id || o.row?.id) !== item.id) continue
      if (o.op === 'insert') { o.row = { ...o.row, ...item.patch }; saveOutbox(); return }
      if (o.op === 'update') { o.patch = { ...o.patch, ...item.patch }; saveOutbox(); return }
      break
    }
  }
  if (item.op === 'delete') {
    const idx = outbox.findIndex((o, i) => i >= start && o.op === 'insert' && o.t === item.t && o.row.id === item.id)
    if (idx >= 0) {
      outbox = outbox.filter((o, i) => i < start || !(o.t === item.t && (o.id || o.row?.id) === item.id))
      saveOutbox(); return
    }
  }
  outbox.push(item)
  saveOutbox()
  flush()
}
const pendingIds = () => new Set(outbox.flatMap((o) => (o.rows ? o.rows.map((r) => r.id) : [o.id || o.row?.id])))

const isNetworkError = (e) => !e?.code || e?.message?.includes('Failed to fetch') || e?.message?.includes('NetworkError')

const NOCOL = JSON.parse(localStorage.getItem('sc-nocol') || '{}') // columns the server table does not have
const dropCols = (item) => {
  const bad = NOCOL[item.t] || []
  if (!bad.length) return item
  const clean = (o) => { if (!o) return o; const c = { ...o }; for (const k of bad) delete c[k]; return c }
  return { ...item, row: clean(item.row), patch: clean(item.patch), rows: item.rows?.map(clean) }
}
async function exec(raw) {
  const item = dropCols(raw)
  const q = supabase.from(item.t)
  if (item.op === 'insert') {
    const { error } = await q.insert(item.row)
    // same id already stored: an earlier attempt reached the server but the reply was lost (flaky mobile network), so it is done
    if (error?.code === '23505' && /_pkey/.test(error.message || '')) return null
    if (error?.code === '23505' && UNIQUE[item.t]) {
      // somebody (another device) already created the row: update it instead
      let u = supabase.from(item.t).update(strip(item.row))
      for (const k of UNIQUE[item.t]) u = u.eq(k, item.row[k])
      const r = await u.select()
      if (r.error) return r.error
      const real = r.data?.[0]
      if (real && real.id !== item.row.id) { localDel(item.t, item.row.id); localSet(item.t, real) }
      return null
    }
    return error
  }
  if (item.op === 'update') return (await q.update(item.patch).eq('id', item.id)).error
  if (item.op === 'delete') return (await q.delete().eq('id', item.id)).error
  if (item.op === 'bulk') {
    for (let i = 0; i < item.rows.length; i += 400) {
      const chunk = item.rows.slice(i, i + 400)
      const { error } = item.upsert ? await supabase.from(item.t).upsert(chunk, { onConflict: 'id' }) : await supabase.from(item.t).insert(chunk)
      if (error && !(!item.upsert && error.code === '23505' && /_pkey/.test(error.message || ''))) return error
    }
  }
  return null
}
const strip = (row) => { const { id, created_at, ...rest } = row; return rest }

async function flush() {
  if (demoMode) return
  if (flushing || !state.user) return
  flushing = true
  while (outbox.length) {
    const item = outbox[0]
    let error
    try { error = await exec(item) } catch (e) { error = e }
    const mc = error && /Could not find the '([\w]+)' column of '([\w]+)'/.exec(error.message || '')
    if (mc && mc[1] !== 'id' && mc[1] !== 'owner_id') {
      // the server table lacks this column: remember it, drop it from writes and retry this item
      NOCOL[mc[2]] = [...new Set([...(NOCOL[mc[2]] || []), mc[1]])]
      localStorage.setItem('sc-nocol', JSON.stringify(NOCOL))
      continue
    }
    if (error && isNetworkError(error)) {
      setState({ online: false })
      flushing = false
      setTimeout(flush, 4000)
      return
    }
    if (error) {
      console.error('sync error', item, error)
      toast('تعذّر حفظ تعديل: ' + (error.message || ''), 'error')
    }
    outbox.shift()
    saveOutbox()
    if (!state.online) setState({ online: true })
  }
  flushing = false
}
window.addEventListener('online', () => { setState({ online: true }); flush().finally(() => { if (state.user && state.status === 'ready') loadAll() }) })
window.addEventListener('offline', () => setState({ online: false }))

// ---------- undo history ----------
let hist = [] // each entry: { label, steps: [fn] } ; ops within 700 ms form one entry
let lastOp = 0
let undoing = false
const histSubs = new Set()
const notifyHist = () => histSubs.forEach((f) => f())
export const undoCount = () => hist.length
export const onHistory = (f) => { histSubs.add(f); return () => histSubs.delete(f) }
function record(label, step) {
  if (undoing) return
  const now = Date.now()
  if (hist.length && now - lastOp < 700) hist[hist.length - 1].steps.push(step)
  else { hist.push({ label, steps: [step] }); if (hist.length > 60) hist.shift() }
  lastOp = now
  notifyHist()
}
export function undo() {
  const e = hist.pop()
  if (!e) { toast('لا يوجد ما يمكن التراجع عنه'); return false }
  undoing = true
  try { for (const s of e.steps.reverse()) s() } finally { undoing = false }
  notifyHist()
  toast('↩️ تم التراجع')
  return true
}
const snapRemove = (t, id, acc = [], nulls = []) => {
  const r = state.data[t].get(id)
  if (!r) return { acc, nulls }
  acc.push([t, r])
  for (const [ct, key] of CASCADE[t] || []) for (const c of rows(ct)) if (c[key] === id) snapRemove(ct, c.id, acc, nulls)
  for (const [ct, key] of SET_NULL[t] || []) for (const c of rows(ct)) if (c[key] === id) nulls.push([ct, c.id, key, id])
  return { acc, nulls }
}

// ---------- public mutation API ----------
export function insert(t, values) {
  const now = new Date().toISOString()
  const row = { id: uuid(), owner_id: state.user.id, created_at: now, updated_at: now, ...values }
  localSet(t, row)
  enqueue({ op: 'insert', t, row })
  record('إضافة', () => remove(t, row.id))
  if (t === 'sc_notes' && row.points) syncParticipation(row.student_id)
  return row
}

// Student points (notes with points, e.g. from team points) feed the "المشاركة الصفية" grade column automatically.
// The grade is floor(total points / 5), capped at the column's maximum. Resetting team points never touches it.
const PART_RE = /(^|‖)\s*المشاركة( الصفية)?\s*$/
export function syncParticipation(studentId) {
  const st = state.data.sc_students.get(studentId)
  if (!st) return
  let total = 0
  for (const n of state.data.sc_notes.values()) if (n.student_id === studentId && n.points) total += Number(n.points)
  let col = null, count = 0
  for (const c of state.data.sc_grade_columns.values()) if (c.classroom_id === st.classroom_id) { count++; if (!col && PART_RE.test(c.name || '')) col = c }
  if (!col) {
    if (Math.floor(total / 5) <= 0) return
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
    col = insert('sc_grade_columns', { classroom_id: st.classroom_id, name: 'المشاركة الصفية', max_score: 10, sort: count, taken_on: d.toISOString().slice(0, 10) })
  }
  const score = Math.min(Number(col.max_score) || 10, Math.max(0, Math.floor(total / 5)))
  const cur = Array.from(state.data.sc_grades.values()).find((g) => g.column_id === col.id && g.student_id === studentId)
  if (cur && Number(cur.score) === score) return
  if (cur) update('sc_grades', cur.id, { score })
  else insert('sc_grades', { column_id: col.id, student_id: studentId, score })
}
export function update(t, id, patch) {
  const cur = state.data[t].get(id)
  if (!cur) return
  const old = {}
  for (const k of Object.keys(patch)) old[k] = cur[k] === undefined ? null : cur[k]
  localSet(t, { ...cur, ...patch, updated_at: new Date().toISOString() })
  enqueue({ op: 'update', t, id, patch })
  record('تعديل', () => update(t, id, old))
  if (t === 'sc_notes' && 'points' in patch) syncParticipation(cur.student_id)
}
export function remove(t, id) {
  const noteStu = t === 'sc_notes' && state.data.sc_notes.get(id)?.points ? state.data.sc_notes.get(id).student_id : null
  const { acc, nulls } = snapRemove(t, id)
  localDel(t, id)
  if (noteStu) syncParticipation(noteStu)
  enqueue({ op: 'delete', t, id })
  if (acc.length) record('حذف', () => {
    const by = {}
    for (const [tt, r] of acc) (by[tt] ||= []).push(r)
    for (const tt of Object.keys(by)) {
      touchTable(tt)
      for (const r of by[tt]) state.data[tt].set(r.id, r)
      enqueue({ op: 'bulk', t: tt, rows: by[tt], upsert: true })
    }
    emit()
    for (const [ct, cid, key, pid] of nulls) update(ct, cid, { [key]: pid })
  })
}
// many rows in one request (import, sample data, restore)
export function bulkInsert(t, list, { upsert = false } = {}) {
  if (!list.length) return []
  const now = new Date().toISOString()
  const out = list.map((v) => ({ id: uuid(), created_at: now, updated_at: now, ...v, owner_id: state.user.id }))
  touchTable(t)
  for (const r of out) state.data[t].set(r.id, r)
  emit()
  enqueue({ op: 'bulk', t, rows: out, upsert })
  record('إضافة', () => { for (const r of out) remove(t, r.id) })
  return out
}
// insert-or-update by a unique key combination (grades, attendance, assignments)
export function upsertBy(t, keys, values) {
  const hit = rows(t).find((r) => UNIQUE[t].every((k) => r[k] === keys[k]))
  if (hit) { update(t, hit.id, values); return hit.id }
  return insert(t, { ...keys, ...values }).id
}
export function findBy(t, keys) {
  return rows(t).find((r) => Object.keys(keys).every((k) => r[k] === keys[k]))
}

// ---------- loading & realtime ----------
async function fetchAll(t) {
  const out = []
  const size = 1000
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.from(t).select('*').order('created_at').range(from, from + size - 1)
    if (error) throw error
    out.push(...data)
    if (data.length < size) break
  }
  return out
}

let channel = null
async function loadAll() {
  if (demoMode) return true
  setState({ status: state.status === 'ready' ? 'ready' : 'syncing' })
  try {
    const results = await Promise.all(TABLES.map(fetchAll))
    const skip = pendingIds()
    const data = emptyData()
    TABLES.forEach((t, i) => {
      for (const r of results[i]) {
        const loc = state.data[t].get(r.id)
        data[t].set(r.id, loc && loc.updated_at && r.updated_at && loc.updated_at > r.updated_at ? loc : r)
      }
      // keep optimistic rows that are not on the server yet
      for (const [id, r] of state.data[t]) if (skip.has(id)) data[t].set(id, r)
    })
    state.data = data
    setState({ status: 'ready', online: true })
    return true
  } catch (e) {
    console.error(e)
    setState({ status: 'ready', online: false })
    if (navigator.onLine && state.data.sc_classrooms.size === 0) toast('تعذّر تحميل البيانات، تحقق من الاتصال', 'error')
    setTimeout(() => { if (state.user) loadAll() }, 8000)
    return false
  }
}

function subscribeRealtime() {
  if (demoMode) return
  if (channel) supabase.removeChannel(channel)
  const uid = state.user.id
  channel = supabase.channel('sc-' + uid)
  for (const t of TABLES) {
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: t, filter: `owner_id=eq.${uid}` }, (p) => onChange(t, p))
    channel.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: t, filter: `owner_id=eq.${uid}` }, (p) => onChange(t, p))
    channel.on('postgres_changes', { event: 'DELETE', schema: 'public', table: t }, (p) => onChange(t, p))
  }
  channel.subscribe((s) => {
    if (s === 'SUBSCRIBED' && state.status === 'ready') loadAll() // catch up after reconnect
  })
}
function onChange(t, p) {
  const id = p.new?.id || p.old?.id
  if (!id || pendingIds().has(id)) return
  if (p.eventType === 'DELETE') localDel(t, id)
  else {
    const cur = state.data[t].get(id)
    if (cur && cur.updated_at > p.new.updated_at) return
    // Realtime omits large unchanged columns (photo is TOASTed in Postgres), so merge instead of replacing:
    // replacing wiped the photo from the screen after any seat/indicator/points update.
    localSet(t, cur ? { ...cur, ...p.new } : p.new)
  }
}

const DEFAULT_INDICATORS = [
  ['ممتاز', '🟢', '#16a34a'], ['يعمل بتركيز', '🔵', '#2563eb'], ['يحتاج إلى متابعة', '🟡', '#ca8a04'],
  ['لم ينجز المهمة', '🟠', '#ea580c'], ['يحتاج إلى تدخل المعلم', '🔴', '#dc2626'], ['طالب متميز', '⭐', '#7c3aed'], ['إنجاز استثنائي', '🏆', '#b45309'],
]

async function startSession(user) {
  demoMode = false
  state.user = user
  state.data = emptyData()
  loadOutbox()
  localStorage.setItem('sc-lastuser', JSON.stringify({ id: user.id, email: user.email }))
  const had = await loadSnap()
  setState({ user, pending: outbox.length, ...(had ? { status: 'ready' } : {}) })
  const ok = await loadAll()
  if (ok && state.data.sc_indicators.size === 0) {
    DEFAULT_INDICATORS.forEach(([name, emoji, color], i) => insert('sc_indicators', { name, emoji, color, sort: i }))
  }
  subscribeRealtime()
  flush()
}

export function initAuth() {
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) startSession(data.session.user)
    else {
      let last = null
      try { last = JSON.parse(localStorage.getItem('sc-lastuser') || 'null') } catch { /* ignore */ }
      if (last?.id && (!navigator.onLine || localStorage.getItem('smart-classroom-auth'))) startSession(last) // offline: open with the saved data
      else setState({ status: 'signed-out' })
    }
  }).catch(() => {
    let last = null
    try { last = JSON.parse(localStorage.getItem('sc-lastuser') || 'null') } catch { /* ignore */ }
    if (last?.id) startSession(last); else setState({ status: 'signed-out' })
  })
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_IN' && session?.user && session.user.id !== state.user?.id) startSession(session.user)
    if ((event === 'USER_UPDATED' || event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') && session?.user?.id === state.user?.id && session?.user?.email !== state.user?.email) {
      setState({ user: session.user })
      try { localStorage.setItem('sc-lastuser', JSON.stringify({ id: session.user.id, email: session.user.email })) } catch { /* ignore */ }
    }
    if (event === 'SIGNED_OUT') {
      if (channel) supabase.removeChannel(channel)
      channel = null
      outbox = []
      state.user = null
      state.data = emptyData()
      setState({ status: 'signed-out', user: null, pending: 0 })
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.user) { flush(); loadAll() }
  })
}

export function startDemo() {
  clearQuickDemo()
  demoMode = true
  outbox = []
  state.data = emptyData()
  state.user = { id: 'demo-user', email: '' }
  setState({ status: 'ready', user: state.user, demo: true, pending: 0 })
  DEFAULT_INDICATORS.forEach(([name, emoji, color], i) => insert('sc_indicators', { name, emoji, color, sort: i }))
}
export function exitDemo() {
  clearQuickDemo()
  demoMode = false
  state.data = emptyData()
  state.user = null
  setState({ status: 'signed-out', user: null, demo: false, pending: 0 })
}
export async function signOut() {
  if (demoMode) { exitDemo(); return }
  if (outbox.length && !confirm('توجد تعديلات لم تُحفظ على الخادم بعد. هل تريد تسجيل الخروج؟')) return
  await supabase.auth.signOut()
}
export const reload = loadAll
