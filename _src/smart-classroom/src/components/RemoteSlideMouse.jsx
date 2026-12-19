import {useCallback,useEffect,useRef,useState} from 'react'
import {Btn} from './ui'
import {pairedPointerLayout} from './RemoteLaser'
import {isLaserSpec,LASER_GRID,laserHit,mappedLaserPoint} from '../lib/laserGeometry'
import {slideMouseAction} from '../lib/slideMouseActions'

const verbs=new Set(['primary','context','next','previous','dismiss'])
const words={revealed:'تم الضغط على العنصر التفاعلي.',none:'لا يوجد عنصر مدعوم في هذا الموضع.',context:'فُتحت قائمة الشريحة.',turned:'تم تقليب الشريحة.',boundary:'وصلت إلى أول أو آخر شريحة.',dismissed:'أُغلقت قائمة الشريحة.',stale:'تغيّرت الشريحة أو لم تعد ظاهرة. حرّك المؤشر مجددًا.'}
const Arrow=({className='',style,...rest})=><svg viewBox="0 0 28 33" fill="none" aria-hidden="true" className={'pointer-events-none absolute h-8 w-7 drop-shadow '+className} style={style} {...rest}><path d="M2 2v25l7-6 4 10 5-2-4-10h10L2 2Z" fill="#102b4f" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/></svg>
export default function useRemoteSlideMouse({enabled,session,ready,send,onNotice}){
 const role=session?.role,st=useRef(null),pad=useRef(null),drag=useRef(null),last=useRef(0),notice=useRef(onNotice);notice.current=onNotice
 const [open,setOpen]=useState(false),[waiting,setWaiting]=useState(false),[spec,setSpec]=useState(null),[pos,setPos]=useState(null),[cursor,setCursor]=useState(null),[menu,setMenu]=useState(null),[phoneMenu,setPhoneMenu]=useState(false),[feedback,setFeedback]=useState('')
 const reset=useCallback(()=>{clearTimeout(st.current?.wait);st.current=null;drag.current=null;setOpen(false);setWaiting(false);setSpec(null);setPos(null);setCursor(null);setMenu(null);setPhoneMenu(false);setFeedback('')},[])
 const say=useCallback(m=>{setFeedback(m);notice.current?.(m)},[])
 const post=useCallback(payload=>send({from:role,...payload}),[send,role])
 const refresh=useCallback((x,force=false)=>{
   const geo=pairedPointerLayout('pptx')
   const key=JSON.stringify(geo?{spec:geo.spec,stages:geo.parts.map(p=>[p.node.dataset.slideMousePage,Math.round(p.rect.left),Math.round(p.rect.top),Math.round(p.rect.right),Math.round(p.rect.bottom)])}:null)
   x.geo=geo
   if(force||key!==x.key){x.key=key;x.rev++;x.context=null;setCursor(null);setMenu(null);post({t:'mouse:layout',id:x.id,rev:x.rev,spec:geo?.spec||null})}
   return geo
 },[post])
 const receive=useCallback(m=>{
   if(!enabled||!ready||!role||m?.from!==(role==='phone'?'display':'phone'))return
   let x=st.current
   if(role==='display'&&m.t==='mouse:open'){
     if(x?.id===m.id)return
     x={id:m.id,rev:0,key:null,last:Date.now(),seen:0};st.current=x;refresh(x,true);return
   }
   if(!x||m.id!==x.id)return
   if(m.t==='mouse:close'){reset();return}
   if(role==='phone'){
     if(m.t==='mouse:layout'&&Number.isInteger(m.rev)&&m.rev>x.rev&&(m.spec===null||isLaserSpec(m.spec)&&m.spec.parts.every(p=>p.kind==='pptx'))){
       clearTimeout(x.wait);x.rev=m.rev;x.spec=m.spec;x.pos=null;setWaiting(false);setSpec(m.spec);setPos(null);setPhoneMenu(false);return
     }
     if(m.t==='mouse:ack'&&Number.isInteger(m.n)&&m.n===x.serial&&Object.hasOwn(words,m.result)){setFeedback(words[m.result]);setPhoneMenu(m.result==='context')}
     return
   }
   if(m.t==='mouse:beat'){x.last=Date.now();return}
   if(!['mouse:move','mouse:act'].includes(m.t)||m.rev!==x.rev)return
   const geo=refresh(x);if(!geo||m.rev!==x.rev)return
   const p=mappedLaserPoint(geo,m.x,m.y)
   const target=p&&geo.parts[p.part]?.node
   const under=p&&document.elementFromPoint(p.x,p.y)
   if(!target||!under||!target.contains(under))return
   x.last=Date.now();setCursor(p)
   if(m.t!=='mouse:act'||!verbs.has(m.action)||!Number.isInteger(m.n)||m.n<=x.seen)return
   x.seen=m.n
   let result='stale'
   if(m.action==='context'){
     x.context={target,x:m.x,y:m.y,rev:x.rev};setMenu(p);result='context'
   }else if(m.action==='dismiss'){
     x.context=null;setMenu(null);result='dismissed'
   }else if(m.action==='primary'){
     x.context=null;setMenu(null);result=slideMouseAction(target,'primary',p.x,p.y)
   }else if(x.context?.target===target&&x.context.rev===x.rev&&x.context.x===m.x&&x.context.y===m.y){
     x.context=null;setMenu(null);result=slideMouseAction(target,m.action,p.x,p.y)
   }
   post({t:'mouse:ack',id:m.id,n:m.n,result})
 },[enabled,ready,role,post,refresh,reset])
 useEffect(()=>{
   if(!enabled||!ready||!role){reset();return}
   const iv=setInterval(()=>{
     const x=st.current;if(!x)return
     if(role==='phone'){post({t:'mouse:beat',id:x.id});return}
     if(Date.now()-x.last>9500||document.hidden){post({t:'mouse:close',id:x.id});reset();return}
     refresh(x)
   },role==='phone'?2500:220)
   const visibility=()=>{if(document.hidden&&st.current){post({t:'mouse:close',id:st.current.id});reset()}}
   document.addEventListener('visibilitychange',visibility)
   return()=>{clearInterval(iv);document.removeEventListener('visibilitychange',visibility);reset()}
 },[enabled,ready,role,session?.id,post,refresh,reset])
 const start=async()=>{
   if(!enabled||!ready||role!=='phone'||st.current)return
   const id=crypto.randomUUID(),x={id,rev:0,serial:0,spec:null,pos:null};st.current=x;setOpen(true);setWaiting(true);notice.current?.('')
   x.wait=setTimeout(()=>{if(st.current===x&&!x.rev){post({t:'mouse:close',id});reset();say('لم تتجاوب شاشة العرض. تأكد من اتصالها ومن إصدار التطبيق.')}},4500)
   if(!await post({t:'mouse:open',id})&&st.current===x){reset();say('تعذّر تشغيل ماوس الشرائح.')}
 }
 const stop=()=>{if(st.current)post({t:'mouse:close',id:st.current.id});reset()}
 const move=(e,force=false)=>{
   const x=st.current;if(!pad.current||!x?.spec||phoneMenu)return
   const time=performance.now();if(!force&&time-last.current<45)return
   const r=pad.current.getBoundingClientRect(),p={x:Math.round((e.clientX-r.left)*LASER_GRID/r.width),y:Math.round((e.clientY-r.top)*LASER_GRID/r.height)}
   if(laserHit(x.spec,p.x,p.y)<0)return
   last.current=time;x.pos=p;setPos(p);post({t:'mouse:move',id:x.id,rev:x.rev,...p})
 }
 const act=action=>{
   const x=st.current;if(!x?.pos)return
   setFeedback('بانتظار شاشة العرض…');post({t:'mouse:act',id:x.id,rev:x.rev,n:++x.serial,action,...x.pos})
 }
 const overlay=open&&role==='phone'?<section dir="rtl" role="dialog" aria-label="ماوس الشرائح" data-remote-mouse-panel className="fixed inset-0 z-[154] flex flex-col bg-blue-50 text-blue-950">
   <header className="flex items-center justify-between gap-3 border-b bg-white px-3 pb-2" style={{paddingTop:'max(.6rem,env(safe-area-inset-top))'}}><div><h2 className="text-lg font-black">ماوس الشرائح</h2><p className="text-sm">يعمل داخل شرائح الفصل الذكي فقط.</p></div><Btn data-remote-mouse-stop className="min-h-11" onClick={stop}>إغلاق</Btn></header>
   <main className="grid min-h-0 flex-1 content-center justify-items-center gap-3 px-3 py-2" style={{containerType:'size'}}>
     <p role="status" data-remote-mouse-status className="max-w-lg text-center text-sm font-bold">{feedback||(waiting?'جارٍ الاتصال بشاشة العرض…':spec?'حرّك إصبعك لوضع المؤشر ثم اضغط الزر المطلوب.':'افتح عرض باوربوينت ظاهرًا على الشاشة المقترنة.')}</p>
     {spec&&<div ref={pad} data-remote-mouse-pad className="relative overflow-hidden rounded-xl border border-blue-300 bg-slate-900 shadow" style={{aspectRatio:spec.aspect,width:`min(100%, calc((100cqh - 110px) * ${spec.aspect}))`,touchAction:'none'}}
        onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();drag.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);move(e,true)}} onPointerMove={e=>{if(drag.current===e.pointerId)move(e)}} onPointerUp={e=>{if(drag.current===e.pointerId){move(e,true);drag.current=null}}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
        {spec.parts.map((p,i)=><div key={i} className="pointer-events-none absolute grid place-items-center rounded border border-blue-400 bg-blue-50 text-sm font-black" style={{left:`${p.x0/100}%`,top:`${p.y0/100}%`,width:`${(p.x1-p.x0)/100}%`,height:`${(p.y1-p.y0)/100}%`,backgroundImage:'linear-gradient(#1e3a8a15 1px,transparent 1px),linear-gradient(90deg,#1e3a8a15 1px,transparent 1px)',backgroundSize:'20% 20%'}}>الشريحة</div>)}
        {pos&&<Arrow style={{left:`${pos.x/100}%`,top:`${pos.y/100}%`}}/>}
     </div>}
     <div className="flex flex-wrap justify-center gap-2">
       {phoneMenu?<><Btn data-mouse-act="next" onClick={()=>act('next')}>الشريحة التالية</Btn><Btn data-mouse-act="previous" onClick={()=>act('previous')}>الشريحة السابقة</Btn><Btn data-mouse-act="dismiss" onClick={()=>act('dismiss')}>إغلاق القائمة</Btn></>:<><Btn data-mouse-act="primary" className="min-h-12" variant="primary" disabled={!pos} onClick={()=>act('primary')}>كليك شمال</Btn><Btn data-mouse-act="context" className="min-h-12" disabled={!pos} onClick={()=>act('context')}>كليك يمين</Btn></>}
     </div>
   </main>
 </section>:null
 const marker=role==='display'&&cursor?<><Arrow data-remote-mouse-cursor className="!fixed z-[153]" style={{left:cursor.x,top:cursor.y}}/>{menu&&<div dir="rtl" data-remote-mouse-context className="pointer-events-none fixed z-[153] w-44 space-y-2 rounded-xl border border-blue-200 bg-white p-3 text-sm font-bold text-blue-950 shadow-2xl" style={{left:Math.min(Math.max(6,menu.x+16),innerWidth-182),top:Math.min(Math.max(6,menu.y+12),innerHeight-120)}}><strong>قائمة الشريحة</strong><div>الشريحة التالية</div><div>الشريحة السابقة</div></div>}</>:null
 return {start,open,overlay,marker,receive}
}
