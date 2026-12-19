import {useCallback,useEffect,useRef,useState} from 'react'
import {Btn} from './ui'
import {acceptedFollowSnapshot,followSnapshot} from '../lib/followRoutes'

const isEpoch=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)
const frames=new Set(['follow:start','follow:view','follow:stop','follow:status'])
const paused={page:'paused'}
const MAX_WAIT=8200
const names={home:'الصفحة الرئيسية','class-list':'الفصول',class:'جلسة الصف',teams:'الفرق',grades:'الدرجات',board:'السبورة'}
const modalOpen=()=>document.hidden||Boolean(document.querySelector('[data-sc-private-modal]'))
const filteredGradeView=nav=>{
  if(nav?.tab!=='grades'||!nav.classId)return false
  try{return Boolean(localStorage.getItem('sc-gview-'+nav.classId))}catch{return true}
}

export default function FollowProjection({follow,local,exit,direct=false}) {
  const panel=useRef(null)
  const moveTo=edge=>{const box=panel.current?.querySelector('[data-remote-pointer-scroll]');if(box)box.scrollTo({top:edge==='top'?0:box.scrollHeight,behavior:'smooth'})}
  const page=follow?.snap?.page, cls=local?.cls
  const allowed=page&&!follow.safe&&page!=='paused'&&local?.verified&&(page!=='board'||local.boardVisible)
  const liveBoard=allowed&&page==='board'
  if(liveBoard)return <div dir="rtl" data-follow-board className="fixed z-[150] bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-blue-200 bg-blue-950 px-3 py-1 text-xs font-bold text-white shadow"><span>يتابع الجوال</span> <button type="button" data-follow-display-stop className="min-h-9 px-2 underline" onClick={exit}>إيقاف</button></div>
  return <section ref={panel} data-remote-pointer-surface={direct&&allowed?page:undefined} data-remote-pointer-epoch={direct&&allowed?follow.pointerKey:undefined} dir="rtl" data-follow-projection={allowed?page:'shield'} role="dialog" aria-modal="true" aria-label={direct?'عرض من ريموت الفصل':'عرض متابعة الجوال'} className="fixed inset-0 z-[151] flex min-h-0 flex-col bg-slate-100 text-blue-950">
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-blue-100 bg-white px-4 pb-2" style={{paddingTop:'max(.65rem,env(safe-area-inset-top))'}}>
      <div><p className="text-xs font-bold text-blue-700">{direct?'ريموت الفصل · عرض فقط':'متابعة الجوال · عرض فقط'}</p><h2 className="text-2xl font-black">{allowed?names[page]:'شاشة العرض'}</h2>{allowed&&cls&&<p data-follow-class className="font-bold text-blue-900">{cls.name}</p>}</div>
      <div className="flex flex-wrap gap-2">{direct&&allowed&&page!=='home'&&<><Btn data-remote-pointer-control="top" onClick={()=>moveTo('top')}>أعلى</Btn><Btn data-remote-pointer-control="bottom" onClick={()=>moveTo('bottom')}>أسفل</Btn></>}<Btn data-follow-display-stop className="min-h-11" onClick={exit}>{direct?'إخفاء لوحة العرض':follow.safe?'خروج من وضع العرض':'إيقاف المتابعة'}</Btn></div>
    </header>
    {!allowed?<div className="grid min-h-0 flex-1 place-items-center p-4 text-center"><div><h3 className="text-xl font-black">{follow.safe?'المتابعة متوقفة':'العرض مخفي'}</h3><p role="status" className="mt-2 font-bold text-slate-600">{follow.safe?'لا تظهر درجات أو بيانات على هذه الشاشة.':page==='paused'?'الصفحة المفتوحة على الجوال غير معروضة.':'الفصل أو البيانات غير متاحة على شاشة العرض.'}</p></div></div>
    :page==='grades'?<main data-remote-pointer-scroll className="min-h-0 flex-1 overflow-auto p-3 sm:p-5">
      {local.columns.length?<table data-follow-grade-grid className="min-w-full border-separate border-spacing-0 rounded-xl border border-blue-200 bg-white text-center">
        <thead className="sticky top-0 bg-blue-950 text-white"><tr><th scope="col" className="px-4 py-3 text-right">الطالب</th>{local.columns.map(c=><th key={c.id} scope="col" className="min-w-28 border-e border-blue-700 px-2 py-3"><div>{c.name.split('‖').at(-1)}</div><div className="text-xs text-blue-100">من {c.max_score}</div></th>)}</tr></thead>
        <tbody>{local.students.map(s=><tr key={s.id} className="even:bg-blue-50"><th scope="row" className="border-b border-blue-100 px-4 py-3 text-right font-bold">{s.full_name}</th>{local.columns.map(c=><td key={c.id} className="min-w-28 border-b border-e border-blue-100 px-3 py-2 text-lg font-extrabold tabular-nums">{local.grades.get(s.id)?.get(c.id)?.score??'·'}</td>)}</tr>)}</tbody>
      </table>:<p className="p-4 text-center font-bold">لا توجد درجات معروضة لهذا الفصل.</p>}
    </main>:<main data-remote-pointer-scroll className="min-h-0 flex-1 overflow-auto p-4">
      {page==='home'&&<div className="grid h-full place-items-center"><h3 className="text-4xl font-black">الفصل الذكي</h3></div>}
      {page==='class-list'&&<ul className="grid gap-3 sm:grid-cols-2">{local.classrooms.map(c=><li key={c.id} className="rounded-xl border border-blue-200 bg-white p-5 text-xl font-black">{c.name}</li>)}</ul>}
      {page==='class'&&<ul className="grid gap-3 sm:grid-cols-3">{local.students.map(s=><li key={s.id} className="rounded-xl border border-blue-200 bg-white p-4 text-lg font-bold">{s.full_name}</li>)}</ul>}
      {page==='teams'&&<ul className="sc-responsive-team-grid grid gap-3">{local.groups.map(g=><li key={g.id} className="flex items-center justify-between rounded-xl border border-blue-200 bg-white p-5"><strong>{g.name}</strong><span>{Number(g.points)||0} نقطة</span></li>)}</ul>}
    </main>}
  </section>
}

export function useRemoteFollow({enabled,session,ready,send,navigation,loadProjection,applyBoard,leaveToHome,onCloseMenu,onNotice}){
  const [review,setReview]=useState(false),[sending,setSending]=useState(false),[project,setProject]=useState(null),[feedback,setFeedback]=useState('')
  const out=useRef(null),incoming=useRef(null),seen=useRef(new Set()),watchdog=useRef(null),nav=useRef(navigation),sendRef=useRef(send),apply=useRef(applyBoard),projectionRef=useRef(loadProjection),notify=useRef(onNotice)
  nav.current=navigation;sendRef.current=send;apply.current=applyBoard;projectionRef.current=loadProjection;notify.current=onNotice
  const post=useCallback(payload=>sendRef.current({from:session?.role,...payload}),[session?.role])
  const safe=useCallback(()=>{
    const display=incoming.current
    if(!display)return
    seen.current.add(display.id);if(seen.current.size>32)seen.current.delete(seen.current.values().next().value)
    clearTimeout(watchdog.current);watchdog.current=null;incoming.current=null
    apply.current?.(paused);setProject({safe:true,snap:paused})
  },[])
  const pulse=useCallback((force=false)=>{
    const stream=out.current
    if(!stream||!ready)return
    const now=Date.now(), snap=followSnapshot(nav.current,modalOpen()||filteredGradeView(nav.current)), key=JSON.stringify(snap)
    if(!force&&key===stream.key&&now-stream.last<2350)return
    stream.key=key;stream.last=now
    post({t:'follow:view',id:stream.id,rev:++stream.rev,snap})
  },[ready,post])
  const receive=useCallback(m=>{
    if(!enabled||!ready||!session||!frames.has(m?.t)||!isEpoch(m.id)||m.from!==(session.role==='phone'?'display':'phone'))return
    if(session.role==='phone'){
      if(!out.current||out.current.id!==m.id)return
      if(m.t==='follow:stop'){out.current=null;setSending(false);setFeedback('أُوقفت المتابعة من شاشة العرض.');notify.current?.('أُوقفت المتابعة من شاشة العرض.')}
      else if(m.t==='follow:status')setFeedback(m.visible===true?'شاشة العرض تتبع الجوال.':'العرض مخفي على الشاشة المقترنة.')
      return
    }
    if(m.t==='follow:start') {
      if(seen.current.has(m.id)||incoming.current?.id===m.id)return
      if(incoming.current)safe()
      incoming.current={id:m.id,rev:0};apply.current?.(paused);setProject({safe:false,snap:paused})
    }
    const d=incoming.current
    if(!d||d.id!==m.id)return
    if(m.t==='follow:stop'){safe();return}
    if(m.t==='follow:start'){clearTimeout(watchdog.current);watchdog.current=setTimeout(safe,MAX_WAIT);return}
    if(m.t!=='follow:view'||!Number.isInteger(m.rev)||m.rev<=d.rev)return
    clearTimeout(watchdog.current);watchdog.current=setTimeout(safe,MAX_WAIT)
    d.rev=m.rev
    const snap=acceptedFollowSnapshot(m.snap)||paused
    const local=projectionRef.current?.(snap)
    apply.current?.(snap.page==='board'&&local?.verified?snap:paused)
    setProject({safe:false,snap})
    const visible=snap.page!=='paused'&&Boolean(local?.verified)
    if(d.lastStatus!==visible){d.lastStatus=visible;post({t:'follow:status',id:d.id,visible})}
  },[enabled,ready,session,safe,post])
  useEffect(()=>{
    if(!enabled||!ready||!session){
      if(incoming.current)safe()
      if(out.current){out.current=null;setSending(false);setFeedback('انقطع الاتصال وأوقفت المتابعة.');notify.current?.('انقطع الاتصال وأوقفت المتابعة.')}
      return
    }
    if(session.role!=='phone')return
    const id=setInterval(()=>pulse(),165), visibility=()=>pulse(true)
    document.addEventListener('visibilitychange',visibility)
    return()=>{clearInterval(id);document.removeEventListener('visibilitychange',visibility)}
  },[enabled,ready,session,safe,pulse])
  useEffect(()=>{pulse()},[navigation?.tab,navigation?.classId,navigation?.blocked,pulse])
  useEffect(()=>()=>{clearTimeout(watchdog.current);watchdog.current=null},[])
  const begin=async()=>{
    if(!ready||!enabled||session?.role!=='phone'||out.current)return
    const stream={id:crypto.randomUUID(),rev:0,key:null,last:0};out.current=stream;setReview(false);setSending(true);setFeedback('بانتظار شاشة العرض…');notify.current?.('')
    const success=await post({t:'follow:start',id:stream.id})
    if(out.current!==stream)return
    if(!success){out.current=null;setSending(false);notify.current?.('تعذّر بدء المتابعة.');return}
    onCloseMenu?.();pulse(true)
  }
  const stopPhone=()=>{
    if(out.current)post({t:'follow:stop',id:out.current.id})
    out.current=null;setSending(false);setFeedback('أوقفت متابعة الجوال.')
  }
  const stopDisplay=()=>{
    if(incoming.current){post({t:'follow:stop',id:incoming.current.id});safe()}
    else {leaveToHome?.();setProject(null)}
  }
  const dismissShield=()=>{if(!incoming.current)setProject(null)}
  return {receive,project,review,setReview,begin,sending,feedback,stopPhone,stopDisplay,dismissShield}
}
