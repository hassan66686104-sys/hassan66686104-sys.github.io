import {useCallback,useEffect,useRef,useState} from 'react'
import {Btn} from './ui'
import {pairedPointerLayout} from './RemoteLaser'
import {clipLaserRect,describeLaserLayout,isLaserSpec,LASER_GRID,laserHit,mappedLaserPoint} from '../lib/laserGeometry'
import {slideMouseAction} from '../lib/slideMouseActions'

const scrolls=new Set(['up','down','left','right','top','bottom'])
const verbs=new Set(['primary','context','next','previous','dismiss',...scrolls])
const viewLayout=()=>{
  if(document.hidden)return null
  const root=document.fullscreenElement||document
  const node=root.querySelector('[data-remote-pointer-surface]')
  if(!node||!node.getClientRects().length)return null
  const rect=clipLaserRect(node.getBoundingClientRect(),{left:0,top:0,right:innerWidth,bottom:innerHeight})
  const geometry=rect&&describeLaserLayout([{node,rect,kind:'board'}])
  return geometry?{...geometry,area:'view'}:null
}
const scrollView=(root,verb)=>{
  if(!scrolls.has(verb)||!root.dataset.remotePointerSurface)return 'none'
  const el=root.querySelector('[data-remote-pointer-scroll]');if(!el)return 'none'
  if(verb==='top'||verb==='bottom')el.scrollTo({top:verb==='top'?0:el.scrollHeight,behavior:'smooth'})
  else { const d=verb==='up'||verb==='left'?-1:1,vertical=verb==='up'||verb==='down';el.scrollBy({top:vertical?d*Math.max(110,el.clientHeight*.66):0,left:vertical?0:d*Math.max(90,el.clientWidth*.55),behavior:'smooth'}) }
  return 'scrolled'
}
const words={revealed:'تم الضغط على العنصر التفاعلي.',none:'لا يوجد عنصر مدعوم في هذا الموضع.',context:'فُتحت قائمة الشريحة.',turned:'تم تقليب الشريحة.',boundary:'وصلت إلى أول أو آخر شريحة.',dismissed:'أُغلقت القائمة.',scrolled:'تم تمرير لوحة العرض.',viewcontext:'اختر اتجاه التمرير أو حرّك المؤشر.',stale:'تغيّر العرض أو لم يعد ظاهرًا. حرّك المؤشر مجددًا.'}
const Arrow=({className='',style,...rest})=><svg viewBox="0 0 28 33" fill="none" aria-hidden="true" className={'pointer-events-none absolute h-8 w-7 drop-shadow '+className} style={style} {...rest}><path d="M2 2v25l7-6 4 10 5-2-4-10h10L2 2Z" fill="#102b4f" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/></svg>
export default function useRemoteSlideMouse({enabled,expanded,session,ready,send,onNotice,onNavigate}){
 const role=session?.role,st=useRef(null),pad=useRef(null),drag=useRef(null),last=useRef(0),notice=useRef(onNotice);notice.current=onNotice
 const [open,setOpen]=useState(false),[waiting,setWaiting]=useState(false),[spec,setSpec]=useState(null),[pos,setPos]=useState(null),[cursor,setCursor]=useState(null),[menu,setMenu]=useState(null),[phoneMenu,setPhoneMenu]=useState(false),[feedback,setFeedback]=useState(''),[clicking,setClicking]=useState(false),[area,setArea]=useState(null)
 const reset=useCallback(()=>{clearTimeout(st.current?.wait);clearTimeout(st.current?.recheck);clearTimeout(st.current?.pending?.timer);st.current=null;drag.current=null;setOpen(false);setWaiting(false);setSpec(null);setPos(null);setCursor(null);setMenu(null);setPhoneMenu(false);setFeedback('');setClicking(false);setArea(null)},[])
 const say=useCallback(m=>{setFeedback(m);notice.current?.(m)},[])
 const post=useCallback(payload=>send({from:role,...payload}),[send,role])
 const refresh=useCallback((x,force=false)=>{
   const geo=(x.views&&viewLayout())||pairedPointerLayout('pptx')
   const key=JSON.stringify(geo?{area:geo.area||'pptx',spec:geo.spec,stages:geo.parts.map(p=>[p.node.dataset.slideMousePage||p.node.dataset.remotePointerEpoch||p.node.dataset.remotePointerSurface,Math.round(p.rect.left),Math.round(p.rect.top),Math.round(p.rect.right),Math.round(p.rect.bottom)])}:null)
   x.geo=geo
   if(force||key!==x.key){x.key=key;x.rev++;x.context=null;setCursor(null);setMenu(null);post({t:'mouse:layout',id:x.id,rev:x.rev,spec:geo?.spec||null,...(x.views&&geo?{area:geo.area||'pptx'}:{})})}
   return geo
 },[post])
 const receive=useCallback(m=>{
   if(!enabled||!ready||!role||m?.from!==(role==='phone'?'display':'phone'))return
   let x=st.current
   if(role==='display'&&m.t==='mouse:open'){
     if(x?.id===m.id)return
     x={id:m.id,rev:0,key:null,last:Date.now(),seen:0,views:Boolean(expanded&&m.views===true)};st.current=x;refresh(x,true);return
   }
   if(!x||m.id!==x.id)return
   if(m.t==='mouse:close'){reset();return}
   if(role==='phone'){
     if(m.t==='mouse:layout'&&Number.isInteger(m.rev)&&m.rev>x.rev&&(m.spec===null||isLaserSpec(m.spec)&&(m.area==='view'?expanded&&m.spec.parts.every(p=>p.kind==='board'):m.spec.parts.every(p=>p.kind==='pptx')))){
       clearTimeout(x.wait);clearTimeout(x.recheck);x.rev=m.rev;x.spec=m.spec;x.area=m.spec?(m.area==='view'?'view':'pptx'):null;setArea(x.area);x.pos=null;x.menu=false;setWaiting(false);setSpec(m.spec);setPos(null);setPhoneMenu(false)
       if(x.pending){clearTimeout(x.pending.timer);x.pending=null;setClicking(false);setFeedback(words.stale)}
       return
     }
     if(m.t==='mouse:ack'&&Number.isInteger(m.n)&&m.n===x.pending?.n&&Object.hasOwn(words,m.result)){
       clearTimeout(x.pending.timer);x.pending=null;setClicking(false);setFeedback(words[m.result]);x.menu=m.result==='context'||m.result==='viewcontext';setPhoneMenu(x.menu)
     }
     return
   }
   if(m.t==='mouse:beat'){x.last=Date.now();return}
   if(m.t==='mouse:probe'&&x.views){refresh(x,true);return}
   const click=m.t==='mouse:act'
   if(!click&&m.t!=='mouse:move')return
   if(click&&(!verbs.has(m.action)||!Number.isInteger(m.n)||m.n<=x.seen))return
   const reply=result=>{if(click)post({t:'mouse:ack',id:m.id,n:m.n,result})}
   if(click)x.seen=m.n
   const geo=refresh(x)
   if(!geo||m.rev!==x.rev){reply('stale');return}
   const p=mappedLaserPoint(geo,m.x,m.y)
   const target=p&&geo.parts[p.part]?.node, isView=geo.area==='view'
   const under=p&&document.elementFromPoint(p.x,p.y)
   if(!target||!under||!target.contains(under)){reply('stale');return}
   x.last=Date.now();if(!click||!scrolls.has(m.action))setCursor(p)
   if(!click){if(x.context&&(x.context.x!==m.x||x.context.y!==m.y)){x.context=null;setMenu(null)}return}
   let result='stale'
   if(m.action==='context'){
     x.context={target,x:m.x,y:m.y,rev:x.rev};setMenu({...p,view:isView});result=isView?'viewcontext':'context'
   }else if(m.action==='dismiss'){
     x.context=null;setMenu(null);result='dismissed'
   }else if(m.action==='primary'){
     x.context=null;setMenu(null)
     const control=isView&&under.closest('[data-remote-pointer-control]')
     result=isView?(control&&target.contains(control)?scrollView(target,control.dataset.remotePointerControl):'none'):slideMouseAction(target,'primary',p.x,p.y)
   }else if(isView&&scrolls.has(m.action)){
     x.context=null;setMenu(null);result=scrollView(target,m.action)
   }else if(!isView&&x.context?.target===target&&x.context.rev===x.rev&&x.context.x===m.x&&x.context.y===m.y){
     x.context=null;setMenu(null);result=slideMouseAction(target,m.action,p.x,p.y)
   }
   reply(result)
 },[enabled,expanded,ready,role,post,refresh,reset])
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
   if(!await post({t:'mouse:open',id,...(expanded?{views:true}:{})})&&st.current===x){reset();say('تعذّر تشغيل ماوس الشرائح.')}
 }
 const stop=()=>{if(st.current)post({t:'mouse:close',id:st.current.id});reset()}
 const move=(e,force=false)=>{
   const x=st.current;if(!pad.current||!x?.spec)return
   const time=performance.now();if(!force&&time-last.current<45)return
   const r=drag.current?.rect||pad.current.getBoundingClientRect(),p={x:Math.round((e.clientX-r.left)*LASER_GRID/r.width),y:Math.round((e.clientY-r.top)*LASER_GRID/r.height)}
   if(laserHit(x.spec,p.x,p.y)<0)return
   if(x.pos?.x!==p.x||x.pos?.y!==p.y){
     if(x.menu||x.pending?.action==='context'){
       if(x.pending?.action==='context'){clearTimeout(x.pending.timer);x.pending=null;setClicking(false)}
       x.menu=false;setPhoneMenu(false);setFeedback('')
     }else if(!x.pending)setFeedback('')
   }
   last.current=time;x.pos=p;setPos(p);post({t:'mouse:move',id:x.id,rev:x.rev,...p})
 }
 const act=async action=>{
   const x=st.current;if(!x||x.pending)return
   const where=x.area==='view'&&scrolls.has(action)?{x:5000,y:5000}:x.pos;if(!where)return
   const n=++x.serial
   const recover=()=>{if(st.current!==x||x.pending?.n!==n)return;clearTimeout(x.pending.timer);x.pending=null;x.menu=false;setPhoneMenu(false);setClicking(false);setFeedback('لم يصل تأكيد الضغطة. تحقّق من الشاشة، ثم حاول مرة أخرى إذا لزم.')}
   x.pending={n,action,timer:setTimeout(recover,2800)};setClicking(true);setFeedback('بانتظار شاشة العرض…')
   try{if(!await post({t:'mouse:act',id:x.id,rev:x.rev,n,action,...where}))recover()}catch{recover()}
 }
 const overlay=open&&role==='phone'?<section dir="rtl" role="dialog" aria-label={expanded?"ماوس الفصل":"ماوس الشرائح"} data-remote-mouse-panel className="fixed inset-0 z-[154] flex flex-col bg-blue-50 text-blue-950">
   <header className="flex items-center justify-between gap-3 border-b bg-white px-3 pb-2" style={{paddingTop:'max(.6rem,env(safe-area-inset-top))'}}><div><h2 className="text-lg font-black">{expanded?"ماوس الفصل":"ماوس الشرائح"}</h2><p className="text-sm">{expanded?"يعمل في لوحات العرض والشرائح المدعومة فقط.":"يعمل داخل شرائح الفصل الذكي فقط."}</p></div><div className="flex gap-2">{expanded&&<Btn data-mouse-open-views className="min-h-11" onClick={onNavigate}>لوحات العرض</Btn>}<Btn data-remote-mouse-stop className="min-h-11" onClick={stop}>إغلاق</Btn></div></header>
   <main className="grid min-h-0 flex-1 content-center justify-items-center gap-3 px-3 py-2" style={{containerType:'size'}}>
     <p role="status" data-remote-mouse-status className="grid min-h-12 max-w-lg place-content-center text-center text-sm font-bold">{feedback||(phoneMenu?'اختر أمرًا أو حرّك إصبعك لإغلاق القائمة.':waiting?'جارٍ الاتصال بشاشة العرض…':spec?'حرّك إصبعك لوضع المؤشر ثم اضغط الزر المطلوب.':expanded?'اختر لوحة عرض من الزر أعلاه، أو افتح عرض باوربوينت على الشاشة المقترنة.':'افتح عرض باوربوينت ظاهرًا على الشاشة المقترنة.')}</p>
     {spec&&<div ref={pad} data-remote-mouse-pad className="relative overflow-hidden rounded-xl border border-blue-300 bg-slate-900 shadow" data-mouse-area={area} style={{aspectRatio:spec.aspect,width:`min(100%, calc((100cqh - 110px) * ${spec.aspect}))`,touchAction:'none'}}
        onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();drag.current={id:e.pointerId,rect:e.currentTarget.getBoundingClientRect()};try{e.currentTarget.setPointerCapture?.(e.pointerId)}catch{}move(e,true)}} onPointerMove={e=>{if(drag.current?.id===e.pointerId)move(e)}} onPointerUp={e=>{if(drag.current?.id===e.pointerId){move(e,true);drag.current=null}}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
        {spec.parts.map((p,i)=><div key={i} className="pointer-events-none absolute grid place-items-center rounded border border-blue-400 bg-blue-50 text-sm font-black" style={{left:`${p.x0/100}%`,top:`${p.y0/100}%`,width:`${(p.x1-p.x0)/100}%`,height:`${(p.y1-p.y0)/100}%`,backgroundImage:'linear-gradient(#1e3a8a15 1px,transparent 1px),linear-gradient(90deg,#1e3a8a15 1px,transparent 1px)',backgroundSize:'20% 20%'}}>{area==='view'?'لوحة العرض':'الشريحة'}</div>)}
        {pos&&<Arrow style={{left:`${pos.x/100}%`,top:`${pos.y/100}%`}}/>}
     </div>}
     <div className="flex min-h-24 flex-wrap content-start justify-center gap-2">
       {phoneMenu&&area==='pptx'?<><Btn data-mouse-act="next" disabled={clicking} onClick={()=>act('next')}>الشريحة التالية</Btn><Btn data-mouse-act="previous" disabled={clicking} onClick={()=>act('previous')}>الشريحة السابقة</Btn><Btn data-mouse-act="dismiss" disabled={clicking} onClick={()=>act('dismiss')}>إغلاق القائمة</Btn></>:<><Btn data-mouse-act="primary" className="min-h-12" variant="primary" disabled={!pos||clicking} onClick={()=>act('primary')}>كليك شمال</Btn><Btn data-mouse-act="context" className="min-h-12" disabled={!pos||clicking} onClick={()=>act('context')}>كليك يمين</Btn></>}
     </div>
     {area==='view'&&<div className="flex flex-wrap justify-center gap-2" aria-label="تمرير لوحة العرض">{[['up','↑ أعلى'],['down','↓ أسفل'],['left','← يسار'],['right','→ يمين']].map(([verb,title])=><Btn key={verb} data-mouse-scroll={verb} disabled={clicking} className="min-h-10" onClick={()=>act(verb)}>{title}</Btn>)}</div>}
   </main>
 </section>:null
 const marker=role==='display'&&cursor?<><Arrow data-remote-mouse-cursor className="!fixed z-[153]" style={{left:cursor.x,top:cursor.y}}/>{menu&&<div dir="rtl" data-remote-mouse-context className="pointer-events-none fixed z-[153] w-44 space-y-2 rounded-xl border border-blue-200 bg-white p-3 text-sm font-bold text-blue-950 shadow-2xl" style={{left:Math.min(Math.max(6,menu.x+16),innerWidth-182),top:Math.min(Math.max(6,menu.y+12),innerHeight-120)}}>{menu.view?<><strong>لوحة العرض</strong><div>اختر اتجاه التمرير من الجوال</div></>:<><strong>قائمة الشريحة</strong><div>الشريحة التالية</div><div>الشريحة السابقة</div></>}</div>}</>:null
 const invalidateView=()=>{const x=st.current;if(!x||role!=='phone')return;clearTimeout(x.pending?.timer);clearTimeout(x.recheck);x.pending=null;x.pos=null;x.spec=null;x.menu=false;setSpec(null);setPos(null);setClicking(false);setPhoneMenu(false);setArea(null);setFeedback('');x.recheck=setTimeout(()=>{if(st.current===x&&!x.spec)post({t:'mouse:probe',id:x.id})},800)}
 return {start,open,overlay,marker,receive,invalidateView}
}
