import { useState,useSyncExternalStore } from 'react'
import { useStore } from '../lib/store'
import { coinSync } from '../lib/coinSync'
import { readLegacyCoinSetup } from '../lib/quickBalance'

export default function CoinSyncSettings() {
  const st=useStore(), sync=useSyncExternalStore(coinSync.subscribe,coinSync.get)
  const [preview,setPreview]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
  const owner=st.user?.id
  if (!owner || st.demo || sync.owner!==owner) return null
  const read=()=>readLegacyCoinSetup(owner,[...st.data.sc_students.values()],[...st.data.sc_grade_columns.values()])
  const control='rounded-xl px-4 py-2 text-sm font-bold bg-blue-800 text-white disabled:opacity-50'
  const review=async()=>{
    setNotice('');setBusy(true)
    try { if (!st.online) throw new Error(); setPreview(await read()) }
    catch { setNotice('تعذّرت قراءة الأرصدة الموجودة. تحقق من الاتصال قبل المتابعة.') }
    finally {setBusy(false)}
  }
  const setup=async()=>{
    if (!preview || busy) return
    setBusy(true);setNotice('')
    try {
      const latest=await read()
      if (JSON.stringify(latest)!==JSON.stringify(preview)) {setPreview(latest);setNotice('تغيّرت الأرصدة على هذا الجهاز. راجع العدد ثم أكّد مرة أخرى.');return}
      const result=await coinSync.initialize(latest)
      setNotice(result==='other_source'?'بدأت المزامنة من جهاز آخر. لم تُضَف الأرصدة الموجودة هنا ولم تُمسح.':'تم تفعيل المزامنة للحساب. بقيت النسخة الأصلية على هذا الجهاز.');setPreview(null)
    } catch {setNotice('تعذّر تأكيد بدء المزامنة. لم تُمسح النسخة المحلية. تحقق من الاتصال ثم افحص الحالة.')} finally {setBusy(false)}
  }
  const refresh=async()=>{
    setBusy(true);setNotice('')
    try {await coinSync.refresh()} catch {setNotice('تعذّر الاتصال بخدمة مزامنة الرصيد.')}
    finally {setBusy(false)}
  }
  return <section className="p-3 space-y-2 text-slate-800" aria-label="مزامنة رصيد العملات">
    {sync.mode==='active' ? <><p className="text-sm">{sync.stale?'تعرض آخر نسخة محفوظة. يلزم اتصال لتغيير الرصيد.':'رصيد العملات متزامن مع الأجهزة التي تستخدم هذا الحساب.'}</p><p className="text-xs">الأرصدة الأصلية على هذا الجهاز لم تُمسح، ولا تُجمع تلقائيًا مع النسخة المشتركة.</p></> : sync.mode==='local' ? <>
      <p className="text-sm">قبل بدء المزامنة، افتح هذا الخيار على الجهاز الذي فيه الأرصدة الصحيحة. لا تجمع الأرصدة القديمة من عدة أجهزة؛ قد تحتوي على نفس الإضافات أو خصومات مختلفة.</p>
      {preview ? <div className="p-3 rounded-xl border border-amber-300 bg-amber-50 space-y-2"><p className="text-sm">سيبدأ الحساب من نسخة هذا الجهاز: {preview.balances.length} رصيد محفوظ، و{preview.rules.length} قاعدة تحويل درجات. تبقى كل النسخ الموجودة على أجهزتك دون مسح.</p><button type="button" className={control} disabled={busy||!st.online} onClick={setup}>اعتماد نسخة هذا الجهاز وبدء المزامنة</button> <button type="button" className="rounded-xl px-4 py-2 text-sm bg-white" disabled={busy} onClick={()=>setPreview(null)}>إلغاء</button></div> : <button type="button" className={control} disabled={busy||!st.online} onClick={review}>راجع نسخة هذا الجهاز</button>}
    </> : <p className="text-sm">{sync.mode==='checking'?'جارٍ التحقق من حالة المزامنة…':'تعذّر التأكد من حالة المزامنة. لم يُغيّر أي رصيد.'}</p>}
    {(sync.stale || sync.mode==='active')&&<button type="button" className={control} disabled={busy} onClick={refresh}>تحديث حالة المزامنة</button>}
    {notice&&<p role="status" className="text-sm font-semibold">{notice}</p>}
  </section>
}
