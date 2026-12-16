// Sync boundary. Does not read classroom names, student names or photos.
// Cache, setup intents and sent-but-unconfirmed operations are keyed by teacher.
// The legacy database is never overwritten by cloud reads or by activation.
export function createCoinSyncClient(api, journal) {
  let owner = null, generation = 0, flight = null, fetchNumber = 0
  let snapshot = { owner: null, mode: 'checking', wallets: new Map(), rules: new Map(), stale: true }
  const listeners = new Set()
  const changes = (patch) => { snapshot = { ...snapshot, ...patch }; listeners.forEach(fn => fn()) }
  const assertCurrent = stamp => { if (stamp !== generation || !owner) throw new Error('coin-account-changed') }
  const syncError = name => new Error(name)
  const rejectUnavailable = () => syncError('coin-sync-unavailable')
  const mapWallets = rows => new Map(rows.map(r=>[r.student_id, Number(r.manual_balance)]))
  const mapRules = rows => new Map(rows.map(r=>[r.column_id, {enabled:true, tiers:r.tiers}]))
  const cacheKey = id => `cached:${id}`
  const pendingKey = (id,student) => `event:${id}:${student}`
  const initKey = id => `setup:${id}`
  const saveCache = async id => {
    if (owner === id && snapshot.mode === 'active') await journal.set(cacheKey(id), {
      wallets: [...snapshot.wallets], rules: [...snapshot.rules],
    }).catch(() => {})
  }
  const refresh = async () => {
    if (flight) return flight
    if (!owner) throw rejectUnavailable()
    const stamp = generation, id = owner, version = ++fetchNumber
    const run = (async () => {
      try {
        const setup = await api.setup(id)
        assertCurrent(stamp)
        if (!setup) {
          // Do not let an unexpected missing row turn a synced account back into local-only edits.
          if (snapshot.mode === 'active') throw rejectUnavailable()
          changes({mode:'local', stale:false})
          return snapshot
        }
        const [wallets, rules] = await Promise.all([api.wallets(id),api.rules(id)])
        assertCurrent(stamp)
        if (version !== fetchNumber) return snapshot
        changes({mode:'active',stale:false,wallets:mapWallets(wallets),rules:mapRules(rules)})
        await saveCache(id)
        return snapshot
      } catch (error) {
        if (stamp === generation) changes({mode:snapshot.mode==='active'?'active':'unavailable',stale:true})
        throw error
      }
    })()
    flight = run
    try { return await run } finally { if (flight === run) flight = null }
  }
  const bind = async id => {
    generation++; fetchNumber++; owner = id; flight=null
    const stamp=generation
    changes({owner:id,mode:'checking',stale:true,wallets:new Map(),rules:new Map()})
    if (!id) return
    const cached = await journal.get(cacheKey(id)).catch(() => null)
    if (generation!==stamp) return
    if (cached) changes({mode:'active',stale:true,wallets:new Map(cached.wallets),rules:new Map(cached.rules)})
    await refresh()
  }
  const initialize = async ({ balances, rules }) => {
    if (!owner || snapshot.mode!=='local' || snapshot.stale) throw rejectUnavailable()
    const stamp=generation, id=owner, key=initKey(id)
    const staged = await journal.addOrFind(key, {p_request:crypto.randomUUID(),p_balances:balances,p_rules:rules})
    assertCurrent(stamp)
    // Lost network response: retry the exact same reviewed snapshot, never substitute newer values silently.
    if (JSON.stringify(staged.p_balances)!==JSON.stringify(balances) || JSON.stringify(staged.p_rules)!==JSON.stringify(rules))
      throw syncError('coin-setup-needs-review')
    const result=await api.initialize(id,staged)
    assertCurrent(stamp)
    await journal.removeIf(key,'p_request',staged.p_request)
    await refresh()
    return result
  }
  const send = async (student, operation) => {
    if (!owner || snapshot.mode!=='active' || snapshot.stale) throw rejectUnavailable()
    const stamp=generation, id=owner, key=pendingKey(id,student)
    const requested={p_student:student,p_event:operation.id || crypto.randomUUID(),p_kind:operation.kind,p_amount:operation.amount,p_related:operation.related??null,p_reward:operation.reward??null}
    const staged = await journal.addOrFind(key,requested)
    assertCurrent(stamp)
    if (['p_student','p_kind','p_amount','p_related','p_reward'].some(k=>staged[k]!==requested[k]) || (operation.id && staged.p_event!==requested.p_event))
      throw syncError('coin-event-needs-review')
    return apply(id,stamp,key,staged)
  }
  const apply = async (id,stamp,key,staged) => {
    let result
    try { result = await api.apply(id,staged) } catch (error) {
      if (error.definitive===true) {
        await journal.removeIf(key,'p_event',staged.p_event)
        throw error
      }
      // Unknown commit state: leave the ID in durable local storage for safe retry.
      throw syncError('coin-event-unconfirmed')
    }
    await journal.removeIf(key,'p_event',staged.p_event)
    assertCurrent(stamp)
    fetchNumber++
    const wallets = new Map(snapshot.wallets)
    wallets.set(staged.p_student,Number(result.manual_balance))
    changes({wallets})
    // Apply succeeded; a failed cache refresh must never be presented as a failed spend.
    await saveCache(id)
    return result.event
  }
  const retry = async student => {
    if (!owner || snapshot.mode!=='active' || snapshot.stale) throw rejectUnavailable()
    const id=owner, stamp=generation, key=pendingKey(id,student)
    const staged=await journal.get(key)
    assertCurrent(stamp)
    return staged ? apply(id,stamp,key,staged) : null
  }
  return { bind, refresh, initialize, send, retry, get:()=>snapshot,
    subscribe(fn) { listeners.add(fn); return ()=>listeners.delete(fn) },
  }
}
