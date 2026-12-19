import { createPortal } from 'react-dom'
import { useEffect, useRef, useState } from 'react'
import { Btn, Modal, inputCls } from './ui'
import { readRemote, remoteCall, watchRemote } from '../lib/displayRemote'
import { prepareSfx } from '../lib/sound'
import RemoteParticipation from './RemoteParticipation'
import { useRemoteLiveSurface } from './RemoteLiveSurface'
import FollowProjection,{useRemoteFollow} from './RemoteFollow'
import {RemotePairQr,RemotePairScanner} from './RemotePairQr'
import RemoteDisplayButtons,{useRemoteDisplayViews} from './RemoteDisplayViews'

const commands = [ ['next','الشريحة التالية'],['previous','الشريحة السابقة'],['pick','اختيار عشوائي'],['whiteboard','السبورة'],['volume_up','رفع الصوت'],['volume_down','خفض الصوت'] ]
const errors = {
  setup:'الريموت غير متاح على هذا الإصدار.', network:'تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.',
  bad_code:'الرمز غير صالح أو انتهت صلاحيته. أنشئ رمزًا جديدًا على شاشة العرض، وتأكد من استخدام نفس الحساب.',
  offline:'شاشة العرض غير متصلة. افتح الفصل الذكي على شاشة العرض.',
  busy:'شاشة العرض مشغولة؛ انتظر قليلًا.', too_many:'هناك جلسات عرض مفتوحة كثيرة. أنهِ جلسة عرض أولًا.',
  denied:'هذا الجهاز غير مقترن.', ended:'انتهى الاقتران.',
}
const results = {ok:'تم على شاشة العرض.',boundary:'وصلت إلى أول أو آخر شريحة.',no_slides:'افتح عرض باوربوينت على شاشة العرض أولًا.',no_students:'اختر صفًا فيه طلاب على شاشة العرض.',busy:'أغلق النافذة المفتوحة على شاشة العرض أولًا.',hidden:'أظهر صفحة الفصل الذكي على شاشة العرض ثم حاول مرة أخرى.',error:'لم تنفّذ شاشة العرض الأمر.'}
const cleanCode=v=>v.replace(/[٠-٩]/g,x=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(x))).replace(/[۰-۹]/g,x=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(x))).toUpperCase().replace(/[^0-9A-F]/g,'').slice(0,8)
export default function DisplayRemote({ menu, onMenu, execute, points, dismissDraw, liveSurface, laserEnabled, mouseEnabled, expandedMouse, followEnabled, qrEnabled, directViewsEnabled, onViewAction, directClasses, navigation, loadProjection, applyBoard, leaveToHome }) {
  const [pointMenu,setPointMenu]=useState(false),[mouseViews,setMouseViews]=useState(false)
  const [scanning,setScanning]=useState(false),[scanned,setScanned]=useState(false)
  useEffect(()=>{if(!menu)setScanning(false)},[menu])
  const [mode,setMode]=useState(null),[pairCode,setPairCode]=useState(''),[data,setData]=useState(null),[row,setRow]=useState(null)
  const [connected,setConnected]=useState(false),[busy,setBusy]=useState(false),[note,setNote]=useState(''),[awaiting,setAwaiting]=useState(null),[pinExpired,setPinExpired]=useState(false)
  const resetDirect=useRef(null)
  const lastRow=useRef(null), session=useRef(null), dispatch=useRef(execute), lock=useRef(false), waitId=useRef(null), timer=useRef(null)
  dispatch.current=execute
  const clearAwait=()=>{clearTimeout(timer.current);waitId.current=null;setAwaiting(null)}
  const finish=(message)=>{
    session.current=null;lastRow.current=null;setPointMenu(false);setData(null);setRow(null);setConnected(false);setBusy(false);clearAwait();setNote(message||'')
  }
  const open=(kind)=>{
    if(session.current || lock.current) return
    setMode(kind);setNote('');setPairCode('');setScanning(false);setScanned(false)
  }
  const join=async()=>{
    if(lock.current || !mode) return
    lock.current=true;setBusy(true);setNote('')
    try {
      if(mode==='display') prepareSfx()
      const r=await remoteCall(mode==='display'?'start':'pair',null,mode==='phone'?pairCode:null)
      if(r.error){setNote(errors[r.error]||errors.network);return}
      const d={...r,role:mode};setPinExpired(false);session.current=d;setData(d)
    } catch {setNote(errors.network)} finally {lock.current=false;setBusy(false)}
  }
  useEffect(()=>{
    if(!data) return
    let stop=false, activeClaim=0
    const live=()=>!stop&&session.current===data
    const consume=async next=>{
      if(!live() || next===undefined) return
      if(!next || !next.paired && lastRow.current?.paired){finish(errors.ended);return}
      const previous=lastRow.current
      if(previous&&(next.seq<previous.seq || next.seq===previous.seq&&next.ack_seq<previous.ack_seq)) return
      lastRow.current=next;setRow(next)
      if(data.role==='phone') {
        if(waitId.current!==null&&next.ack_seq===waitId.current&&next.seq===waitId.current){clearAwait();setNote(results[next.result]||results.error)}
        return
      }
      if(next.paired && next.seq>next.claimed_seq && next.seq>activeClaim){
        activeClaim=next.seq
        const cmd=await remoteCall('claim',data,null,next.seq).catch(()=>null)
        if(!live()||!cmd?.command) return
        let verdict
        if(['pick','whiteboard'].includes(cmd.command))resetDirect.current?.()
        try { verdict=document.visibilityState==='hidden'?'hidden':await dispatch.current(cmd.command) } catch {verdict='error'}
        if(live()) await remoteCall('ack',data,results[verdict]?verdict:'error',cmd.seq).catch(()=>{})
      }
    }
    const refresh=()=>readRemote(data.id).then(consume).catch(()=>{})
    const unsubscribe=watchRemote(data.id,consume,status=>{
      if(!live()) return
      setConnected(status==='SUBSCRIBED')
      if(status==='SUBSCRIBED') refresh()
    })
    const heartbeat=async()=>{
      const s=await remoteCall('heartbeat',data).catch(()=>null)
      if(!live())return
      if(s?.error==='ended') finish(errors.ended)
      else refresh()
    }
    const ticks=setInterval(data.role==='display'?heartbeat:refresh,data.role==='display'?25000:30000)
    const expiry=setTimeout(()=>{if(live())finish(errors.ended)},Math.max(0,Date.parse(data.expires_at)-Date.now()))
    const pinExpiry=data.pair_until?setTimeout(()=>{if(live())setPinExpired(true)},Math.max(0,Date.parse(data.pair_until)-Date.now())):null
    const visible=()=>{if(!document.hidden) (data.role==='display'?heartbeat:refresh)()}
    document.addEventListener('visibilitychange',visible)
    refresh()
    return()=>{stop=true;unsubscribe();clearInterval(ticks);clearTimeout(expiry);clearTimeout(pinExpiry);clearTimeout(timer.current);document.removeEventListener('visibilitychange',visible)}
  },[data])
  const end=async()=>{
    if(lock.current || !data)return
    lock.current=true;setBusy(true)
    try {
      const r=await remoteCall('end',data)
      if(!r.error || r.error==='ended'){finish('تم إنهاء الاقتران.');return}
      setNote(errors[r.error]||errors.network)
    } catch {setNote(errors.network)} finally {lock.current=false;setBusy(false)}
  }
  const send=async command=>{
    if(lock.current || waitId.current!==null || !connected || !data || data.role!=='phone')return
    lock.current=true;setBusy(true);setNote('')
    try {
      const r=await remoteCall('send',data,command)
      if(session.current!==data)return
      if(r.error){setNote(errors[r.error]||errors.network);return}
      if(lastRow.current?.ack_seq===r.seq && lastRow.current.seq===r.seq){setNote(results[lastRow.current.result]||results.error);return}
      waitId.current=r.seq;setAwaiting(r.seq)
      timer.current=setTimeout(async()=>{
        const fresh=await readRemote(data.id).catch(()=>undefined)
        if(session.current!==data || waitId.current!==r.seq)return
        clearAwait()
        setNote(fresh?.ack_seq===r.seq&&fresh.seq===r.seq ? results[fresh.result]||results.error : 'لم تؤكد شاشة العرض تنفيذ الأمر. تحقق منها قبل إعادة المحاولة.')
      },8000)
    } catch {setNote(errors.network)} finally {lock.current=false;setBusy(false)}
  }
  const followIncoming=useRef(null),viewIncoming=useRef(null)
  const surface=useRemoteLiveSurface({session:data,readyForPair:Boolean(connected&&row?.paired),enabled:liveSurface,laserEnabled,mouseEnabled,expandedMouse,onMouseNavigate:()=>{setNote('');setMouseViews(true)},onFollowMessage:m=>{if(m.t==='follow:start')resetDirect.current?.();followIncoming.current?.(m)},onViewMessage:m=>viewIncoming.current?.(m),onBeginDisplay:()=>resetDirect.current?.(),onDismiss:dismissDraw,onNotice:setNote})
  const follow=useRemoteFollow({enabled:followEnabled,session:data,ready:surface.ready,send:surface.send,navigation,loadProjection,applyBoard,leaveToHome,onCloseMenu:()=>onMenu(false),onNotice:setNote})
  const direct=useRemoteDisplayViews({enabled:directViewsEnabled,session:data,ready:surface.ready,send:surface.send,onAction:snap=>{const result=onViewAction?.(snap);if(result==='ok')follow.dismissShield();return result},onNotice:setNote,isDisplayBusy:()=>surface.visible||surface.laser.open||Boolean(follow.project&&!follow.project.safe)})
  followIncoming.current=follow.receive;viewIncoming.current=direct.receive;resetDirect.current=direct.hide
  useEffect(()=>{if(!surface.mouse.open)setMouseViews(false)},[surface.mouse.open])
  const activeClass=directClasses?.find(c=>c.id===navigation?.selectedClassId)
  return createPortal(<div className="relative z-[130] no-print">
    {data?.role==='display'&&!menu&&<button type="button" data-remote-indicator onClick={()=>onMenu(true)} className="fixed z-[69] top-2 left-1/2 -translate-x-1/2 rounded-full border border-blue-200 bg-blue-950 px-3 py-1 text-xs font-bold text-white shadow-lg" style={{top:'max(.5rem,env(safe-area-inset-top))'}}>{connected?(row?.paired?'الريموت متصل':pinExpired?'انتهت صلاحية الرمز':'بانتظار الريموت'):'اتصال الريموت متوقف'}</button>}
    {follow.project&&<FollowProjection follow={follow.project} local={loadProjection?.(follow.project.snap)} exit={follow.stopDisplay}/>}
    {direct.projection&&<FollowProjection direct follow={direct.projection} local={loadProjection?.(direct.projection.snap)} exit={direct.hide}/>}
    {follow.sending&&!menu&&<div dir="rtl" data-remote-follow-active className="fixed z-[150] top-2 left-1/2 -translate-x-1/2 rounded-xl border border-blue-200 bg-blue-950 px-2 text-xs font-bold text-white shadow" style={{top:'max(.5rem,env(safe-area-inset-top))'}}><span role="status">{follow.feedback}</span> <button className="min-h-10 px-1 underline" type="button" data-remote-follow-stop onClick={follow.stopPhone}>إيقاف المتابعة</button></div>}
    {surface.overlay}
    {surface.laser.overlay}
    {surface.laser.marker}
    {surface.mouse.overlay}
    {surface.mouse.marker}
    {expandedMouse&&surface.mouse.open&&mouseViews&&<section dir="rtl" data-mouse-view-menu role="dialog" aria-modal="true" aria-label="لوحات العرض من ماوس الفصل" className="fixed inset-0 z-[156] grid place-items-center overflow-auto bg-slate-950/65 p-4">
      <div className="w-full max-w-lg space-y-3 rounded-2xl border bg-white p-4">
        <RemoteDisplayButtons mousePanel classrooms={directClasses||[]} currentClass={activeClass} canSend={surface.ready&&!direct.busy&&!busy&&awaiting===null} send={(name,classId)=>{surface.mouse.invalidateView();direct.show(name,classId)}}/>
        <Btn data-mouse-open-board disabled={!surface.ready||busy||awaiting!==null} onClick={()=>{surface.mouse.invalidateView();send('whiteboard');setMouseViews(false)}}>السبورة والشرائح</Btn>
        <p data-mouse-view-notice role="status" className="text-sm font-bold text-blue-950">{note}</p>
        <Btn data-mouse-close-views className="min-h-11" onClick={()=>setMouseViews(false)}>رجوع للماوس</Btn>
      </div>
    </section>}
    <Modal open={menu&&!surface.visible&&!surface.laser.open&&!surface.mouse.open} title="ريموت الفصل" onClose={()=>onMenu(false)}>
      <div className="space-y-4" dir="rtl" data-display-remote>
        {!mode && <div className="space-y-3"><p>افتح الفصل الذكي على الجهازين بنفس الحساب. استخدم شاشة العرض لإظهار الرمز، ثم أدخله على جوالك أو امسحه بالكاميرا.</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><Btn data-remote-role="display" onClick={()=>open('display')}>هذا الجهاز شاشة العرض</Btn><Btn data-remote-role="phone" onClick={()=>open('phone')}>هذا الجهاز ريموت</Btn></div></div>}
        {mode==='display'&&!data&&<><p>سيظهر رمز خاص بهذه الشاشة لمدة خمس دقائق. افتح الريموت على الجوال وامسح الرمز أو اكتبه.</p><Btn data-remote-start disabled={busy} variant="primary" onClick={join}>إظهار رمز الاقتران</Btn></>}
        {mode==='phone'&&!data&&<form className="space-y-3" onSubmit={e=>{e.preventDefault();if(!scanning&&pairCode.length===8)join()}}><label htmlFor="sc-display-pin" className="block font-bold">رمز شاشة العرض</label><input id="sc-display-pin" aria-label="رمز شاشة العرض" className={inputCls+' font-mono tracking-widest text-center'} dir="ltr" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={pairCode} onChange={e=>{setPairCode(cleanCode(e.target.value));setScanned(false)}}/>
          {qrEnabled&&(menu&&scanning?<RemotePairScanner onScan={code=>{setPairCode(code);setScanned(true);setScanning(false)}} onClose={()=>setScanning(false)}/>:<Btn data-remote-scan type="button" disabled={busy} onClick={()=>{setNote('');setScanning(true)}}>مسح رمز QR من الشاشة</Btn>)}
          {scanned&&<p data-remote-qr-filled role="status" className="text-sm font-bold text-blue-950">تمّت قراءة الرمز. تأكّد أنه من شاشة العرض التي تريدها، ثم اضغط «اقتران».</p>}
          <Btn data-remote-pair type="submit" disabled={scanning||busy||pairCode.length!==8} variant="primary">اقتران</Btn></form>}
        {data?.role==='display'&&<div className="space-y-3"><p>{row?.paired?'هذه الشاشة مقترنة. أغلق هذه النافذة واعرض الشرائح أو السبورة كالمعتاد.':pinExpired?'انتهت صلاحية الرمز. أنهِ الاقتران ثم أظهر رمزًا جديدًا.':'امسح رمز QR أو أدخل الرمز على الجوال. الرمز يقبل مرة واحدة وينتهي بعد خمس دقائق.'}</p>{!row?.paired&&!pinExpired&&<>{qrEnabled&&<RemotePairQr code={data.code}/>}<output data-remote-code className="block rounded-2xl bg-blue-950 p-3 text-center font-mono text-3xl font-black tracking-widest text-white" dir="ltr">{data.code}</output></>}{!connected&&<p>جارٍ الاتصال بشاشة العرض…</p>}</div>}
        {data?.role==='phone'&&pointMenu&&points&&connected&&row?.paired&&<RemoteParticipation classrooms={points.classrooms} roster={points.roster} onAward={r=>connected&&row?.paired?points.award(r):'offline'} onBack={()=>setPointMenu(false)}/>}
        {data?.role==='phone'&&(!pointMenu||!connected||!row?.paired)&&<><p>{connected?'مقترن بالشاشة التي اخترتها. افتح عرض الباوربوينت عليها لتقليب الشرائح.':'جارٍ الاتصال بشاشة العرض…'}</p>{directViewsEnabled&&<RemoteDisplayButtons classrooms={directClasses||[]} currentClass={activeClass} canSend={surface.ready&&!surface.working&&!follow.sending&&!direct.busy&&!busy&&awaiting===null} send={direct.show}/>}<div className="grid grid-cols-2 gap-2">{commands.map(([key,label])=><button key={key} type="button" data-remote-command={key} disabled={!connected||busy||awaiting!==null} className="min-h-14 rounded-xl border border-blue-300 bg-blue-50 p-2 font-extrabold text-blue-950 disabled:opacity-50" onClick={()=>send(key)}>{label}</button>)}</div><p className="text-xs text-slate-600">الصوت يتحكم بصوت الفصل الذكي على الشاشة، وليس بصوت الجهاز.</p>{liveSurface&&<div className="grid grid-cols-2 gap-2"><Btn data-remote-start-ink disabled={!surface.ready||surface.working||busy||awaiting!==null} onClick={surface.begin}>كتابة مباشرة</Btn><Btn data-remote-dismiss disabled={!surface.ready||surface.working||busy||awaiting!==null} onClick={surface.dismiss}>إغلاق نتيجة القرعة</Btn></div>}{laserEnabled&&<Btn data-remote-laser-start disabled={!surface.ready||surface.working||busy||awaiting!==null} onClick={surface.laser.start}>مؤشر ليزر</Btn>}{mouseEnabled&&<Btn data-remote-mouse-start disabled={!surface.ready||surface.working||busy||awaiting!==null||follow.sending} onClick={surface.mouse.start}>{expandedMouse?'ماوس الفصل':'ماوس الشرائح'}</Btn>}{followEnabled&&<div className="space-y-2">{follow.sending?<Btn data-remote-follow-stop onClick={follow.stopPhone}>إيقاف متابعة الجوال</Btn>:follow.review?<div data-remote-follow-review className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm font-bold"><p>عند فتح الدرجات واختيار «الكل»، ستظهر أسماء الطلاب ودرجاتهم على الشاشة المختارة. لا تُعرض جهات الاتصال أو الإعدادات أو النوافذ الخاصة.</p><div className="mt-2 flex gap-2"><Btn data-remote-follow-begin variant="primary" disabled={!surface.ready} onClick={follow.begin}>بدء المتابعة</Btn><Btn onClick={()=>follow.setReview(false)}>إلغاء</Btn></div></div>:<Btn data-remote-follow-review-open disabled={!surface.ready||surface.working||busy||awaiting!==null} onClick={()=>follow.setReview(true)}>متابعة الجوال</Btn>}</div>}{points&&<Btn data-remote-open-points disabled={!connected||!row?.paired} onClick={()=>{setNote('');setPointMenu(true)}}>نقاط المشاركة</Btn>}</>}
        {!pointMenu&&<p role="status" data-remote-status className="min-h-6 font-bold text-blue-950">{awaiting!==null?'بانتظار تأكيد شاشة العرض…':note}</p>}
        {data?<Btn data-remote-end disabled={busy} onClick={end}>إنهاء الاقتران</Btn>:mode&&<Btn disabled={busy} onClick={()=>{setMode(null);setNote('');setScanning(false);setScanned(false)}}>رجوع</Btn>}
      </div>
    </Modal>
  </div>,document.fullscreenElement || document.body)
}
