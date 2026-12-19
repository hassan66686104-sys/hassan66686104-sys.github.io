import {useCallback,useEffect,useRef,useState} from 'react'
import {Btn,inputCls} from './ui'
import {followClassId} from '../lib/followRoutes'

const byClass=new Set(['teams','grades']), actions=new Set(['home','home-panel','teams','grades','timer','hide'])
const verdicts={ok:'تم على شاشة العرض.',busy:'أغلق النافذة المفتوحة على شاشة العرض أو أوقف متابعة الجوال أولًا.',missing:'الفصل المحدد أو بياناته غير متاحة على شاشة العرض.',hidden:'أظهر صفحة الفصل الذكي على الشاشة المقترنة أولًا.',offline:'تعذّر الاتصال بشاشة العرض.',error:'لم تُنفّذ شاشة العرض الأمر.'}
const fail='لم تؤكّد الشاشة تنفيذ الأمر. تحقّق منها قبل إعادة المحاولة.'
const ownFields=(m,allowed)=>Object.keys(m).every(k=>allowed.includes(k))
const common=['t','v','id','from']
export function useRemoteDisplayViews({enabled,session,ready,send,onAction,onNotice,isDisplayBusy}){
  const [busy,setBusy]=useState(false),[projection,setProjection]=useState(null)
  const active=useRef(null),pending=useRef(null),expiry=useRef(null),seen=useRef(new Map()),action=useRef(onAction),notes=useRef(onNotice),block=useRef(isDisplayBusy)
  action.current=onAction;notes.current=onNotice;block.current=isDisplayBusy
  const hide=useCallback(()=>{
    clearTimeout(expiry.current);expiry.current=null;active.current=null;setProjection(null)
  },[])
  const clearRequest=useCallback(()=>{clearTimeout(pending.current?.timer);pending.current=null;setBusy(false)},[])
  useEffect(()=>()=>{hide();clearRequest();seen.current.clear()},[session,ready,enabled,hide,clearRequest])
  useEffect(()=>{
    const visibility=()=>{if(document.hidden)hide()}
    document.addEventListener('visibilitychange',visibility)
    return()=>document.removeEventListener('visibilitychange',visibility)
  },[hide])
  const receive=useCallback(m=>{
    if(!enabled||!ready||!session)return
    if(session.role==='phone'){
      if(m.t!=='views:ack'||m.from!=='display'||pending.current?.id!==m.id||!ownFields(m,[...common,'result']))return
      clearRequest();notes.current?.(verdicts[m.result]||verdicts.error);return
    }
    if(m.t!=='views:show'||m.from!=='phone'||!actions.has(m.action)||!ownFields(m,[...common,'action','classId']))return
    if(byClass.has(m.action)?!followClassId(m.classId):m.classId!==undefined)return
    const reply=result=>send({from:'display',t:'views:ack',id:m.id,result})
    if(seen.current.has(m.id)){reply(seen.current.get(m.id));return}
    let result='error'
    try{
      if(m.action==='hide'){hide();result='ok'}
      else if(document.hidden){hide();result='hidden'}
      else if(block.current?.()){hide();result='busy'}
      else {
        const snap={page:m.action==='home-panel'?'home':m.action,...(m.classId?{classId:m.classId.toLowerCase()}:{})}
        result=action.current?.(snap)||'error'
        if(result!=='ok')hide()
        else {
          hide()
          if(byClass.has(m.action)||m.action==='home-panel'){
            const view={safe:false,snap,pointerKey:m.id};active.current=view;setProjection(view)
            if(m.action==='grades')expiry.current=setTimeout(()=>{if(active.current===view)hide()},60000)
          }
        }
      }
    }catch{hide();result='error'}
    seen.current.set(m.id,result);if(seen.current.size>64)seen.current.delete(seen.current.keys().next().value)
    reply(result)
  },[enabled,ready,session,send,hide,clearRequest])
  const show=useCallback(async(name,classId)=>{
    if(!enabled||!ready||session?.role!=='phone'||!actions.has(name)||pending.current)return
    if(byClass.has(name)&&!followClassId(classId))return
    const id=crypto.randomUUID(),cancel=(text)=>{if(pending.current?.id===id){clearRequest();notes.current?.(text)}}
    pending.current={id,timer:setTimeout(()=>cancel(fail),4500)};setBusy(true);notes.current?.('بانتظار تأكيد شاشة العرض…')
    if(!await send({from:'phone',t:'views:show',id,action:name,...(classId?{classId}:{})}))cancel(verdicts.offline)
  },[enabled,ready,session,send,clearRequest])
  return {busy,projection,hide,show,receive}
}

export default function RemoteDisplayButtons({classrooms,currentClass,canSend,send,mousePanel=false}){
  const [pick,setPick]=useState(null),[selected,setSelected]=useState('')
  const cls=classrooms.find(c=>c.id===selected)
  const choose=name=>{setSelected(currentClass?.id||'');setPick(name)}
  return <section data-remote-views className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-3">
    <h3 className="font-black text-blue-950">شاشة العرض</h3>
    {!pick?<div className="grid grid-cols-2 gap-2">
      <Btn data-remote-view="home" disabled={!canSend} onClick={()=>send(mousePanel?'home-panel':'home')}>الرئيسية</Btn>
      <Btn data-remote-view="teams" disabled={!canSend} onClick={()=>currentClass?send('teams',currentClass.id):choose('teams')}>الفرق{currentClass&&<small className="block truncate text-xs">{currentClass.name}</small>}</Btn>
      <Btn data-remote-view="grades" disabled={!canSend} onClick={()=>choose('grades')}>الدرجات</Btn>
      <Btn data-remote-view="timer" disabled={!canSend} onClick={()=>send('timer')} title="مؤقت الفصل المحدد على شاشة العرض">المؤقت</Btn>
    </div>:<div className="space-y-2">
      <label htmlFor="remote-display-class" className="block text-sm font-bold">{pick==='grades'?'درجات أي فصل؟':'فرق أي فصل؟'}</label>
      <select id="remote-display-class" className={inputCls} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">اختر الفصل</option>{classrooms.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
      {pick==='grades'&&<p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-sm font-bold">ستظهر أسماء الطلاب ودرجاتهم على الشاشة المختارة للعرض فقط. تختفي بعد دقيقة أو عند إخفائها أو تغيير العرض.</p>}
      <div className="flex flex-wrap gap-2"><Btn data-remote-view-confirm disabled={!canSend||!cls} variant="primary" onClick={()=>{send(pick,selected);setPick(null)}}>{pick==='grades'?'عرض الدرجات الآن':'عرض الفرق الآن'}</Btn><Btn onClick={()=>setPick(null)}>إلغاء</Btn></div>
    </div>}
    <div className="flex flex-wrap gap-2"><Btn data-remote-view="hide" disabled={!canSend} onClick={()=>{setPick(null);send('hide')}}>إخفاء لوحة العرض</Btn></div>
  </section>
}
