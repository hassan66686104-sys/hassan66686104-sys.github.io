import {useCallback,useEffect,useRef,useState} from 'react'
import {Btn} from './ui'
import {clipLaserRect,describeLaserLayout,isLaserSpec,LASER_GRID,laserHit,mappedLaserPoint} from '../lib/laserGeometry'

const idOK=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)
const types=new Set(['laser:open','laser:layout','laser:point','laser:pulse','laser:close'])
const HOLD_MS=1050, EXPIRE_MS=12000
export const pairedPointerLayout=(onlyKind)=>{
  if(document.hidden)return null
  const screen={left:0,top:0,right:innerWidth,bottom:innerHeight}
  const root=document.fullscreenElement||document
  const parts=[]
  for(const node of root.querySelectorAll('[data-board-stage][data-board-pointable]')) {
    if(onlyKind&&node.dataset.boardPointable!==onlyKind)continue
    const viewport=node.closest('[data-board-viewport]'),pane=node.closest('[data-board-pane]')
    if(!viewport||!node.getClientRects().length)continue
    const viewportRect=viewport.getBoundingClientRect()
    const clips=[screen,viewportRect]
    if(pane)clips.push(pane.getBoundingClientRect())
    const rect=clipLaserRect(node.getBoundingClientRect(),...clips)
    if(rect)parts.push({node,rect,kind:node.dataset.boardPointable})
    if(parts.length>=2)break
  }
  return describeLaserLayout(parts)
}
export function usePairedLaser({enabled,session,ready,send,onNotice}){
  const mode=session?.role
  const [open,setOpen]=useState(false),[spec,setSpec]=useState(null),[pending,setPending]=useState(false),[dot,setDot]=useState(null),[phoneMark,setPhoneMark]=useState(null)
  const current=useRef(null),hideTimer=useRef(null),phoneTimer=useRef(null),probeTimer=useRef(null),drag=useRef(null),lastSent=useRef(0),pad=useRef(null),notice=useRef(onNotice)
  notice.current=onNotice
  const clearDisplay=useCallback(()=>{clearTimeout(hideTimer.current);hideTimer.current=null;setDot(null)},[])
  const clearPhone=useCallback(()=>{clearTimeout(phoneTimer.current);phoneTimer.current=null;setPhoneMark(null)},[])
  const reset=useCallback(()=>{clearTimeout(probeTimer.current);probeTimer.current=null;current.current=null;drag.current=null;setOpen(false);setPending(false);setSpec(null);clearDisplay();clearPhone()},[clearDisplay,clearPhone])
  const message=useCallback(payload=>send({from:mode,...payload}),[send,mode])
  const updateDisplay=useCallback((live,forced=false)=>{
    const geometry=pairedPointerLayout()
    live.geometry=geometry
    const next=JSON.stringify(geometry?.spec||null)
    if(forced||next!==live.signature){
      live.signature=next;live.rev++
      clearDisplay();message({t:'laser:layout',id:live.id,rev:live.rev,spec:geometry?.spec||null})
    }
    return geometry
  },[message,clearDisplay])
  const receive=useCallback(m=>{
    if(!enabled||!ready||!m||!types.has(m.t)||!idOK(m.id)||m.from!==(mode==='phone'?'display':'phone')||!mode)return
    let live=current.current
    if(mode==='display'&&m.t==='laser:open'){
      live={id:m.id,rev:0,signature:null,geometry:null,last:Date.now()};current.current=live
      updateDisplay(live,true);return
    }
    if(!live||live.id!==m.id)return
    if(m.t==='laser:close'){reset();return}
    if(mode==='phone'&&m.t==='laser:layout'){
      if(!Number.isInteger(m.rev)||m.rev<=live.rev||!(m.spec===null||isLaserSpec(m.spec)))return
      live.rev=m.rev;live.spec=m.spec;setSpec(m.spec);setPending(false);clearTimeout(probeTimer.current);clearPhone();return
    }
    if(mode!=='display')return
    if(m.t==='laser:pulse'){live.last=Date.now();return}
    if(m.t!=='laser:point'||m.rev!==live.rev)return
    const geometry=updateDisplay(live)
    if(!geometry||m.rev!==live.rev)return
    const point=mappedLaserPoint(geometry,m.x,m.y)
    if(!point)return
    const under=document.elementFromPoint(point.x,point.y)
    if(!under||!geometry.parts[point.part].node.contains(under))return
    live.last=Date.now();setDot({x:point.x,y:point.y});clearTimeout(hideTimer.current)
    hideTimer.current=setTimeout(clearDisplay,HOLD_MS)
  },[enabled,mode,ready,reset,updateDisplay,clearPhone,clearDisplay])
  useEffect(()=>{
    if(!enabled||!ready||!mode){reset();return}
    const cadence=setInterval(()=>{
      const live=current.current
      if(!live)return
      if(mode==='phone'){message({t:'laser:pulse',id:live.id});return}
      if(Date.now()-live.last>EXPIRE_MS){reset();return}
      const old=live.geometry;const latest=updateDisplay(live)
      if(!latest||!old||Math.abs(latest.left-old.left)>.6||Math.abs(latest.top-old.top)>.6||Math.abs(latest.width-old.width)>.6||Math.abs(latest.height-old.height)>.6)clearDisplay()
    },mode==='phone'?3600:240)
    return()=>{clearInterval(cadence);reset()}
  },[enabled,ready,mode,session?.id,message,updateDisplay,clearDisplay,reset])
  const start=async()=>{
    if(!enabled||!ready||mode!=='phone'||current.current)return
    const id=crypto.randomUUID();current.current={id,rev:0,spec:null};setOpen(true);setPending(true);notice.current?.('')
    probeTimer.current=setTimeout(()=>{if(current.current?.id===id&&current.current.rev===0){message({t:'laser:close',id});reset();notice.current?.('لم تؤكد الشاشة تشغيل الليزر. تأكد من الاقتران.')}},4500)
    if(!await message({t:'laser:open',id})&&current.current?.id===id){reset();notice.current?.('تعذّر اتصال مؤشر الليزر بالشاشة.')}
  }
  const end=()=>{
    if(current.current)message({t:'laser:close',id:current.current.id})
    reset()
  }
  const point=(e,force)=>{
    const live=current.current
    if(!live?.spec||!pad.current)return
    const now=performance.now()
    if(!force&&now-lastSent.current<72)return
    const r=pad.current.getBoundingClientRect()
    const x=Math.round((e.clientX-r.left)*LASER_GRID/r.width),y=Math.round((e.clientY-r.top)*LASER_GRID/r.height)
    if(laserHit(live.spec,x,y)<0)return
    lastSent.current=now;setPhoneMark({x,y});clearTimeout(phoneTimer.current);phoneTimer.current=setTimeout(clearPhone,HOLD_MS)
    message({t:'laser:point',id:live.id,rev:live.rev,x,y})
  }
  const overlay=open&&mode==='phone'?<section role="dialog" aria-label="مؤشر الليزر" data-remote-laser-panel dir="rtl" className="fixed inset-0 z-[154] flex flex-col bg-slate-100 text-blue-950">
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-100 bg-white px-3 pb-2" style={{paddingTop:'max(.5rem,env(safe-area-inset-top))'}}><div><h2 className="text-xl font-black">مؤشر الليزر</h2><p className="text-sm text-slate-700">المؤشر مؤقت ولا يرسم على الشريحة.</p></div><Btn data-remote-laser-stop className="min-h-11" onClick={end}>إغلاق الليزر</Btn></header>
    <main className="grid min-h-0 flex-1 content-center justify-items-center gap-4 p-4" style={{containerType:'size'}}>
      <p role="status" className="max-w-lg text-center font-bold">{pending?'جارٍ تجهيز المؤشر…':spec?'المس موضعًا أو حرّك إصبعك. هذه مساحة تحكم بنفس أبعاد العرض، من دون عرض محتوى الشريحة.':'افتح شريحة أو السبورة على الشاشة المقترنة.'}</p>
      {spec&&<div ref={pad} data-remote-laser-pad aria-label="مساحة التحكم بمؤشر الليزر" className="relative overflow-hidden rounded-lg bg-slate-800 shadow" style={{aspectRatio:spec.aspect,width:`min(100%, calc((100cqh - 115px) * ${spec.aspect}))`,touchAction:'none'}}
        onPointerDown={e=>{if(!e.isPrimary||e.button!==0)return;e.preventDefault();drag.current=e.pointerId;e.currentTarget.setPointerCapture?.(e.pointerId);point(e,true)}}
        onPointerMove={e=>{if(drag.current===e.pointerId)point(e,false)}} onPointerUp={e=>{if(drag.current===e.pointerId){drag.current=null;point(e,false)}}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
        {spec.parts.map((p,i)=><div key={i} data-laser-part={i} className="pointer-events-none absolute grid place-items-center rounded-sm border border-blue-400 bg-blue-50 p-1 text-center text-sm font-black text-blue-950" style={{left:`${p.x0/100}%`,top:`${p.y0/100}%`,width:`${(p.x1-p.x0)/100}%`,height:`${(p.y1-p.y0)/100}%`,backgroundImage:'linear-gradient(#1e3a8a17 1px,transparent 1px),linear-gradient(90deg,#1e3a8a17 1px,transparent 1px)',backgroundSize:'20% 20%'}}>{p.kind==='pptx'?'الشريحة':'السبورة'}</div>)}
        {phoneMark&&<span aria-hidden="true" className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-600 shadow" style={{left:`${phoneMark.x/100}%`,top:`${phoneMark.y/100}%`}}/>}
      </div>}
    </main>
  </section>:null
  const marker=dot&&mode==='display'?<span aria-hidden="true" data-remote-laser-dot className="pointer-events-none fixed z-[153] h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-red-600" style={{left:dot.x,top:dot.y,boxShadow:'0 0 0 2px #8f1539, 0 0 13px 4px #f43f5e8f'}}/>:null
  return {open,start,receive,overlay,marker}
}
