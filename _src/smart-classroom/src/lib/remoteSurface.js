import { supabase } from './supabase'

// This is a private, live-only transport. No replay config, HTTP fallback or storage.
export async function connectRemoteSurface(session,onMessage,onStatus) {
  const {data:topic,error}=await supabase.rpc('sc_remote_live_topic',{p_session:session.id,p_key:session.key})
  if(error || typeof topic!=='string'||!/^sc-ink:[a-f0-9-]{36}:[a-f0-9]{64}$/.test(topic)) throw new Error('unavailable')
  await supabase.realtime.setAuth()
  const channel=supabase.channel(topic,{config:{private:true,broadcast:{ack:true,self:false}}})
  let joined=false,closed=false
  channel.on('broadcast',{event:'sc-surface-v1'},({payload})=>{if(joined&&!closed)onMessage(payload)})
  channel.subscribe(status=>{
    if(closed)return
    joined=status==='SUBSCRIBED'
    onStatus(joined)
  })
  return {
    async send(payload){
      if(!joined||closed)return false
      // Realtime send can fall back to REST when disconnected. Avoid it for this live surface.
      if(!channel.socket?.isConnected() || channel.state!=='joined')return false
      try {return await channel.send({type:'broadcast',event:'sc-surface-v1',payload})==='ok'}catch{return false}
    },
    close(){closed=true;joined=false;supabase.removeChannel(channel)},
  }
}
