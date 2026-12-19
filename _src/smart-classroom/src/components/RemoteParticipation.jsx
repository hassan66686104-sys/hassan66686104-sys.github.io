import { useRef, useState } from 'react'
import { Btn, inputCls } from './ui'

export default function RemoteParticipation({classrooms, roster, onAward, onBack}) {
  const [classId,setClassId]=useState(''),[kind,setKind]=useState('student'),[target,setTarget]=useState(''),[review,setReview]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)
  const lock=useRef(false)
  const cls=classrooms.find(c=>c.id===classId), model=cls?roster(classId):null
  const choices=kind==='student' ? model?.students : model?.groups
  const current=choices?.find(x=>x.id===target)
  const name=current?.full_name||current?.name
  const reset = fn => e => {fn(e.target.value);setTarget('');setReview(null);setNotice('')}
  const submit=async()=>{
    if(lock.current || !review) return
    lock.current=true;setBusy(true)
    try {
      const result=await onAward(review)
      const messages={queued:'سُجلت النقطة على هذا الجهاز، وتنتقل بالمزامنة المعتادة.',offline:'الاتصال متوقف. لم تُضَف أي نقطة.',changed:'تغيّر الصف أو الاسم قبل الحفظ. اختر من جديد.',error:'لم يمكن تسجيل النقطة.'}
      setNotice(messages[result]||messages.error)
      if(result==='queued')setTarget('')
      setReview(null)
    } catch {setReview(null);setNotice('لم يمكن تأكيد الحفظ. راجع سجل المشاركة قبل المحاولة مرة أخرى.')} finally {lock.current=false;setBusy(false)}
  }
  return <div className="space-y-3" data-remote-participation>
    <p className="rounded-lg bg-blue-50 p-2 text-sm font-bold text-blue-950">تظهر النقاط على شاشة العرض مع المزامنة إذا كانت فاتحة الفصل نفسه. لا تُضاف عملات هنا.</p>
    <label className="block font-bold" htmlFor="sc-points-class">الفصل</label>
    <select id="sc-points-class" className={inputCls} value={classId} disabled={busy} onChange={reset(setClassId)}><option value="">اختر الفصل</option>{classrooms.map(c=><option value={c.id} key={c.id}>{c.name}</option>)}</select>
    <label className="block font-bold" htmlFor="sc-points-kind">نوع النقاط</label>
    <select id="sc-points-kind" className={inputCls} value={kind} disabled={busy} onChange={reset(setKind)}><option value="student">نقطة لطالب</option><option value="team">نقطة لمجموعة</option></select>
    <label className="block font-bold" htmlFor="sc-points-target">{kind==='student'?'الطالب':'المجموعة'}</label>
    <select id="sc-points-target" className={inputCls} value={target} disabled={!classId||busy} onChange={e=>{setTarget(e.target.value);setReview(null);setNotice('')}}><option value="">{kind==='student'?'اختر الطالب':'اختر المجموعة'}</option>{(choices||[]).map(x=><option value={x.id} key={x.id}>{x.full_name||x.name}</option>)}</select>
    {review ? <div className="space-y-2 rounded-xl border border-blue-200 p-3" data-remote-award-review>
      <p className="text-sm font-bold">{review.className} · {review.name} · +١ نقطة مشاركة</p>
      <p className="text-xs text-slate-600">{kind==='student'?'تُضاف نقطة أيضًا إلى مجموعة الطالب إن وُجدت.':'تُضاف أيضًا إلى أعضاء المجموعة غير المسجلين غائبين.'}</p>
      <div className="flex flex-wrap gap-2"><Btn data-remote-confirm-score variant="primary" disabled={busy} onClick={submit}>تأكيد إضافة نقطة</Btn><Btn disabled={busy} onClick={()=>setReview(null)}>إلغاء</Btn></div>
    </div> : <Btn data-remote-review-score variant="primary" disabled={!current||busy} onClick={()=>{setNotice('');setReview({classId,kind,id:target,name,className:cls.name})}}>مراجعة إضافة نقطة</Btn>}
    <p role="status" className="text-sm font-bold text-blue-900" data-remote-score-status>{notice}</p>
    <Btn onClick={onBack} disabled={busy}>العودة إلى الريموت</Btn>
  </div>
}
