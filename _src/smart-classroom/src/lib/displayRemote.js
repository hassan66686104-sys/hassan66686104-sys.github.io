import { supabase } from './supabase'

export async function remoteCall(action, session, value = null, seq = null) {
  const { data, error } = await supabase.rpc('sc_remote_call', {
    p_action:action, p_session:session?.id || null, p_key:session?.key || null, p_value:value,p_seq:seq,
  })
  if (error) return {error:['PGRST202','42883'].includes(error.code) ? 'setup' : 'network'}
  return data || {error:'network'}
}
export async function readRemote(id) {
  const {data,error} = await supabase.from('sc_remote_display').select('id,expires_at,heartbeat,paired,seq,command,command_at,claimed_seq,ack_seq,result').eq('id',id).maybeSingle()
  return error ? undefined : data
}
export function watchRemote(id, change, connection) {
  const channel = supabase.channel('sc-display-remote:'+id)
  channel.on('postgres_changes',{event:'UPDATE',schema:'public',table:'sc_remote_display',filter:'id=eq.'+id}, event => {
    if(event.new?.id===id) change(event.new)
  }).subscribe(connection)
  return () => { supabase.removeChannel(channel) }
}
