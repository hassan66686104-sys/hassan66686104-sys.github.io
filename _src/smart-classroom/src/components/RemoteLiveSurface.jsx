import { useCallback, useEffect, useRef, useState } from 'react'
import { Btn } from './ui'
import { connectRemoteSurface } from '../lib/remoteSurface'
import { usePairedLaser } from './RemoteLaser'
import useRemoteSlideMouse from './RemoteSlideMouse'

const W=1200,H=900
const inks=['#142440','#1d4ed8','#b91c1c','#047857','erase']
const idOK=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)
const goodPoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=4096)
const commands=new Set(['begin','ready','path','clear','pulse','stop','lost','dismiss','dismissed'])
function stroke(surface, data) {
  const c=surface?.getContext('2d');if(!c||!inks.includes(data.color)||!Array.isArray(data.points)||!data.points.length||data.points.length>48||!data.points.every(goodPoint))return false
  const [start,...others]=data.points, width=data.color==='erase'?38:7
  c.save();c.strokeStyle=data.color==='erase'?'#fff':data.color;c.fillStyle=c.strokeStyle;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath()
  const xy=point=>[W*point[0]/4096,H*point[1]/4096]
  if(!others.length){c.arc(...xy(start),width/2,0,2*Math.PI);c.fill()}
  else {c.moveTo(...xy(start));for(const p of others)c.lineTo(...xy(p));c.stroke()}
  c.restore();return true
}
const clear=c=>c?.getContext('2d')?.clearRect(0,0,W,H)

export function useRemoteLiveSurface({session,readyForPair,enabled,laserEnabled,mouseEnabled,expandedMouse,onMouseNavigate,onFollowMessage,onViewMessage,onBeginDisplay,onDismiss,onNotice}) {
  const [ready,setReady]=useState(false),[working,setWorking]=useState(false),[visible,setVisible]=useState(false),[inking,setInking]=useState(false)
  const [color,setColor]=useState(inks[0]),[warning,setWarning]=useState('')
  const wire=useRef(null), active=useRef(null), canvas=useRef(null), pending=useRef(null), lock=useRef(null), press=useRef(null), flushTimer=useRef(null), helloTimer=useRef(null), dismissMemo=useRef(new Map())
  const onDismissRef=useRef(onDismiss),onNoticeRef=useRef(onNotice);onDismissRef.current=onDismiss;onNoticeRef.current=onNotice
  const clean=useCallback(()=>{
    clearTimeout(flushTimer.current);clearTimeout(helloTimer.current);flushTimer.current=null;helloTimer.current=null
    active.current=null;press.current=null;clear(canvas.current);setVisible(false);setInking(false);setWorking(false)
  },[])
  const send=useCallback(payload=>wire.current?.send({v:1,...payload})||Promise.resolve(false),[])
  const halt=useCallback((message='')=>{clean();if(message)onNoticeRef.current?.(message)},[clean])
  const laser=usePairedLaser({enabled:laserEnabled&&enabled,session,ready,send,onNotice})
  const mouse=useRemoteSlideMouse({enabled:mouseEnabled&&enabled,expanded:expandedMouse,session,ready,send,onNotice,onNavigate:onMouseNavigate})
  const mouseReceive=useRef(mouse.receive);mouseReceive.current=mouse.receive
  const laserReceive=useRef(laser.receive);laserReceive.current=laser.receive
  const followReceive=useRef(onFollowMessage);followReceive.current=onFollowMessage
  const viewsReceive=useRef(onViewMessage);viewsReceive.current=onViewMessage
  const onBegin=useRef(onBeginDisplay);onBegin.current=onBeginDisplay
  useEffect(()=>{
    if(!enabled || !session || !readyForPair)return
    let ended=false, transport
    const role=session.role, own=payload=>send({from:role,...payload})
    const receive=async m=>{
      if(ended || !m || m.v!==1 || m.from===role || !['phone','display'].includes(m.from) || !idOK(m.id))return
      if(typeof m.t==='string'&&m.t.startsWith('mouse:')){mouseReceive.current(m);return}
      if(typeof m.t==='string'&&m.t.startsWith('laser:')){laserReceive.current(m);return}
      if(typeof m.t==='string'&&m.t.startsWith('follow:')){followReceive.current?.(m);return}
      if(typeof m.t==='string'&&m.t.startsWith('views:')){viewsReceive.current?.(m);return}
      if(!commands.has(m.t))return
      if(role==='display' && m.t==='dismiss') {
        if(dismissMemo.current.has(m.id)){own({t:'dismissed',id:m.id,result:dismissMemo.current.get(m.id)});return}
        if (document.hidden) {own({t:'dismissed',id:m.id,result:'hidden'});return}
        if(lock.current)return
        lock.current=m.id
        let result='error'
        try {result=await onDismissRef.current?.()||'none'} catch {}
        if(ended)return
        dismissMemo.current.set(m.id,result);if(dismissMemo.current.size>32)dismissMemo.current.delete(dismissMemo.current.keys().next().value)
        lock.current=null;own({t:'dismissed',id:m.id,result});return
      }
      if(role==='phone' && m.t==='dismissed' && pending.current?.id===m.id) {
        clearTimeout(pending.current.timer);pending.current=null;setWorking(false)
        const responses={ok:'أُغلقت نتيجة القرعة على الشاشة.',none:'لا توجد نتيجة قرعة مفتوحة على الشاشة.',hidden:'صفحة الفصل الذكي غير ظاهرة على شاشة العرض.'}
        onNoticeRef.current?.(responses[m.result]||'لم تتأكد إزالة نتيجة القرعة.')
        return
      }
      if(role==='display' && m.t==='begin') {
        if(document.hidden){own({t:'lost',id:m.id});return}
        if(active.current?.id===m.id)return
        onBegin.current?.();clean();active.current={id:m.id,seq:0,last:Date.now()};setWarning('');setVisible(true)
        // Acknowledge once the surface exists so the first mark is never lost during mount.
        requestAnimationFrame(()=>requestAnimationFrame(()=>{if(active.current?.id===m.id&&!ended)own({t:canvas.current?'ready':'lost',id:m.id})}))
        return
      }
      const stream=active.current
      if(!stream || stream.id!==m.id)return
      if(m.t==='stop'||m.t==='lost'){halt(m.t==='lost'?'انقطع بث السبورة. افتحها من جديد.':'');return}
      if(role==='phone'&&m.t==='ready') {
        clearTimeout(helloTimer.current);setWorking(false);setInking(true);setWarning('');return
      }
      if(role!=='display')return
      if(m.t==='pulse'){stream.last=Date.now();return}
      if(m.t!=='path'&&m.t!=='clear')return
      if(!Number.isInteger(m.seq)||m.seq<=stream.seq)return
      if(m.seq!==stream.seq+1 || !(m.t==='clear' || stroke(canvas.current,m))) {
        own({t:'lost',id:m.id});halt('انقطع بث السبورة. افتحها من جديد.');return
      }
      if(m.t==='clear')clear(canvas.current)
      stream.seq=m.seq;stream.last=Date.now()
    }
    connectRemoteSurface(session,receive,yes=>{
      if(ended)return
      setReady(yes)
      if(!yes&&active.current)halt('انقطع الاتصال بشاشة العرض.')
    }).then(ch=>{if(ended)ch.close();else {transport=ch;wire.current=ch}}).catch(()=>{if(!ended)setReady(false)})
    const liveness=setInterval(()=>{
      const stream=active.current
      if(!stream)return
      if(role==='phone'&&visibleRef.current)own({t:'pulse',id:stream.id})
      if(role==='display'&&Date.now()-stream.last>13000)halt()
    },4100)
    return()=>{ended=true;clearInterval(liveness);transport?.close();wire.current=null;setReady(false);clean();lock.current=null;dismissMemo.current.clear();if(pending.current){clearTimeout(pending.current.timer);pending.current=null}}
  },[session,readyForPair,enabled,send,clean,halt])
  const visibleRef=useRef(false);visibleRef.current=visible
  const begin=async()=>{
    if(!ready || !session || active.current || pending.current)return
    const id=crypto.randomUUID();active.current={id,seq:0};setWarning('بانتظار تأكيد شاشة العرض…');setWorking(true);setVisible(true);onNoticeRef.current?.('')
    helloTimer.current=setTimeout(()=>{if(active.current?.id===id){send({from:'phone',t:'stop',id});halt('لم تستجب شاشة العرض. تأكد من الاقتران وحاول مرة أخرى.')}},5000)
    const sent=await send({from:'phone',t:'begin',id})
    if(!sent && active.current?.id===id)halt('تعذّر فتح السبورة المباشرة.')
  }
  const close=()=>{const id=active.current?.id;if(id)send({from:session.role,t:'stop',id});halt()}
  const dismiss=async()=>{
    if(!ready||pending.current||active.current)return
    const id=crypto.randomUUID(), fail=()=>{if(pending.current?.id!==id)return;clearTimeout(pending.current.timer);pending.current=null;setWorking(false);onNoticeRef.current?.('لم تؤكد الشاشة إغلاق النتيجة.')}
    pending.current={id,timer:setTimeout(fail,4500)};setWorking(true);onNoticeRef.current?.('بانتظار تأكيد شاشة العرض…')
    if(!await send({from:'phone',t:'dismiss',id}))fail()
  }
  const point=e=>{
    const r=canvas.current.getBoundingClientRect()
    const k=(v,a,b)=>Math.max(0,Math.min(4096,Math.round((v-a)/Math.max(1,b)*4096)))
    return [k(e.clientX,r.left,r.width),k(e.clientY,r.top,r.height)]
  }
  const publish=(t,message={})=>{
    const stream=active.current;if(!stream)return
    send({from:'phone',t,id:stream.id,seq:++stream.seq,...message}).then(ok=>{if(!ok&&active.current?.id===stream.id)halt('انقطع بث السبورة. افتحها من جديد.')})
  }
  const flush=()=>{
    clearTimeout(flushTimer.current);flushTimer.current=null
    if(!press.current?.pending.length)return
    const p=press.current, points=[p.lastSent,...p.pending.splice(0,47)]
    p.lastSent=points.at(-1);publish('path',{points,color:p.color})
    if(p.pending.length)flushTimer.current=setTimeout(flush,75)
  }
  const down=e=>{
    if(!inking||!ready||!e.isPrimary||e.button!==0||press.current)return
    e.preventDefault();e.currentTarget.setPointerCapture?.(e.pointerId)
    const p=point(e);press.current={id:e.pointerId,last:p,lastSent:p,color,pending:[]}
    stroke(canvas.current,{points:[p],color});publish('path',{points:[p],color})
  }
  const move=e=>{
    const p=press.current;if(!p||p.id!==e.pointerId||!canvas.current)return
    const q=point(e);if(q[0]===p.last[0]&&q[1]===p.last[1])return
    stroke(canvas.current,{points:[p.last,q],color:p.color});p.last=q
    if(p.pending.length>=47)p.pending[p.pending.length-1]=q
    else p.pending.push(q)
    if(!flushTimer.current)flushTimer.current=setTimeout(flush,75)
  }
  const up=e=>{if(press.current?.id===e.pointerId){flush();press.current=null}}
  const eraseAll=()=>{if(press.current){clearTimeout(flushTimer.current);flushTimer.current=null;press.current=null};clear(canvas.current);publish('clear')}
  const phone=session?.role==='phone'
  const overlay=visible?<section dir="rtl" data-remote-live-surface={phone?'phone':'display'} role="dialog" aria-label="سبورة الجوال المباشرة" className="fixed inset-0 z-[155] flex min-h-0 flex-col bg-slate-100 text-blue-950">
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-blue-100 bg-white px-3 pb-2" style={{paddingTop:'max(.5rem,env(safe-area-inset-top))'}}>
      <div className="min-w-fit"><h2 className="text-base font-black sm:text-xl">سبورة الجوال المباشرة</h2><p className="text-xs text-slate-600">{phone?'الكتابة فقط تظهر على الشاشة المقترنة. لا تُحفظ بعد الإغلاق.':'يعرض الكتابة من الجوال المقترن فقط'}</p></div>
      <Btn data-ink-stop className="min-h-11" onClick={close}>إغلاق السبورة المباشرة</Btn>
    </header>
    {phone&&<div className="flex shrink-0 flex-wrap items-center justify-center gap-2 bg-white p-2">
      {inks.map((ink,i)=><button key={ink} type="button" aria-pressed={color===ink} data-ink-color={i} onClick={()=>setColor(ink)} className={'min-h-10 min-w-10 rounded-full border-2 px-2 text-xs font-black '+(ink==='erase'?'bg-slate-100 text-slate-800':'text-white')} style={{background:ink==='erase'?undefined:ink,borderColor:color===ink?'#e58a11':'#cbd5e1'}} aria-label={['قلم أسود','قلم أزرق','قلم أحمر','قلم أخضر','ممحاة'][i]}>{ink==='erase'?'ممحاة':'●'}</button>)}
      <Btn data-ink-clear disabled={!inking} className="min-h-10" onClick={eraseAll}>مسح الصفحة</Btn>
    </div>}
    <main className="relative grid min-h-0 flex-1 place-items-center p-2 sm:p-3" style={{containerType:'size'}}>
      <canvas ref={canvas} width={W} height={H} data-ink-canvas aria-label={phone?'مساحة الكتابة':'مساحة عرض كتابة الجوال'} className="block aspect-[4/3] border border-blue-200 bg-white shadow-sm" style={{width:'min(100%, calc((100cqh - 24px) * 4 / 3))',touchAction:'none'}} onPointerDown={phone?down:undefined} onPointerMove={phone?move:undefined} onPointerUp={phone?up:undefined} onPointerCancel={phone?up:undefined} onLostPointerCapture={phone?up:undefined}/>
      {phone&&warning&&<div role="status" className="pointer-events-none absolute rounded-xl bg-blue-950 px-4 py-2 font-bold text-white">{warning}</div>}
    </main>
  </section>:null
  return {ready,working,visible,begin,dismiss,overlay,laser,mouse,send}
}
