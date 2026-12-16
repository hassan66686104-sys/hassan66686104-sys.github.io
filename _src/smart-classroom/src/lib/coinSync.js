import { supabase } from './supabase'
import { createCoinSyncClient } from './coinSyncClient'
import { openCoinSyncJournal } from './coinSyncJournal'

const unwrap = async op => {
  const { data, error } = await op.abortSignal(AbortSignal.timeout(8000))
  if (error) {
    const problem = new Error(error.message === 'insufficient coin balance' ? 'insufficient' : 'coin-sync-unavailable')
    // These are explicit database rollbacks. An HTTP/network failure is not one.
    problem.definitive = ['22003','22P02','23505','23514','42501','P0001'].includes(error.code)
    throw problem
  }
  return data
}
const session = async owner => {
  const { data, error } = await supabase.auth.getSession()
  if (error || data.session?.user?.id !== owner) throw new Error('coin-account-changed')
}
async function all(table, fields, key, owner) {
  const rows=[]
  for (let i=0;;i+=500) {
    const page=await unwrap(supabase.from(table).select(fields).eq('owner_id',owner).order(key).range(i,i+499))
    rows.push(...page)
    if (page.length<500) return rows
  }
}
const api = {
  setup: async owner => {await session(owner); return unwrap(supabase.from('sc_coin_setup').select('owner_id').eq('owner_id',owner).maybeSingle())},
  wallets: owner=>all('sc_coin_wallets','student_id,manual_balance','student_id',owner),
  rules: owner=>all('sc_coin_grade_rules','column_id,tiers','column_id',owner),
  initialize: async (owner,payload)=>{await session(owner);return unwrap(supabase.rpc('sc_coin_initialize',{...payload,p_owner:owner}))},
  apply: async (owner,payload)=>{await session(owner);return unwrap(supabase.rpc('sc_coin_apply',payload))},
}
export const coinSync=createCoinSyncClient(api,openCoinSyncJournal())
export async function cloudCoinRule(owner,column,rule) {
  await session(owner)
  await unwrap(supabase.rpc('sc_coin_set_rule',{p_column:column,p_tiers:rule.enabled?rule.tiers:null}))
  await coinSync.refresh().catch(()=>{})
}
export async function cloudShopHistory(owner,student) {
  await session(owner)
  return unwrap(supabase.from('sc_coin_events').select('event_id,reward,amount,created_at').eq('owner_id',owner).eq('student_id',student).eq('kind','redeem').order('created_at',{ascending:false}).limit(8))
}
export function connectCoinSync(owner) {
  coinSync.bind(owner).catch(()=>{})
  if (!owner) return
  let scheduled
  const refresh=()=>{clearTimeout(scheduled);scheduled=setTimeout(()=>coinSync.refresh().catch(()=>{}),200)}
  const onVisible=()=>{if (!document.hidden) refresh()}
  const channel=supabase.channel('sc-coin-sync-'+owner)
  for (const table of ['sc_coin_setup','sc_coin_wallets','sc_coin_grade_rules']) {
    channel.on('postgres_changes',{event:'*',schema:'public',table,filter:`owner_id=eq.${owner}`},refresh)
  }
  channel.subscribe(status=>{if(status==='SUBSCRIBED')refresh()})
  window.addEventListener('online',refresh)
  document.addEventListener('visibilitychange',onVisible)
  return ()=>{clearTimeout(scheduled);window.removeEventListener('online',refresh);document.removeEventListener('visibilitychange',onVisible);supabase.removeChannel(channel);coinSync.bind(null).catch(()=>{})}
}
