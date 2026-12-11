import { Ico } from "../components/Icon"
import { useState, useMemo, useEffect } from 'react'
import { dn } from '../lib/utils'
import { Empty, inputCls, Avatar } from '../components/ui'
import { phonesOf, waLink, showNum, normPhone, infoOf, importFromText, importFromFile, exportParentsVcf } from '../lib/contacts'
import { toast } from '../lib/store'
import { savedPackRef, importPack, packMsg } from '../lib/pack'

export function ImportBox() {
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false)
  const run = async (f) => { setBusy(true); try { toast(await f(), 'success') } catch (e) { toast(e.message || 'تعذّر الاستيراد', 'error') } setBusy(false) }
  const saved = savedPackRef()
  const fetchNow = () => run(async () => packMsg(await importPack(saved)))
  useEffect(() => { if (saved && !sessionStorage.getItem('sc-auto-fetched')) { sessionStorage.setItem('sc-auto-fetched', '1'); fetchNow() } }, [])
  return (
    <div className="max-w-md mx-auto mt-3 space-y-2 text-start">
      {saved && <button disabled={busy} onClick={fetchNow} className="w-full px-4 py-4 rounded-2xl bg-emerald-600 text-white text-lg font-bold shadow-lg disabled:opacity-60">{busy ? '… جارٍ الجلب' : '📥 جلب الأرقام'}</button>}
      <label className="block w-full text-center px-4 py-3 rounded-xl bg-brand-700 text-white font-bold cursor-pointer"><Ico n="file" /> استيراد ملف Excel من الجهاز
        <input type="file" accept=".xlsx,.xls,.csv" className="hidden" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(() => importFromFile(f)) }} />
      </label>
      <textarea dir="ltr" rows={2} value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} placeholder="الصق رابط الاستيراد هنا" />
      <button disabled={busy || !code.trim()} onClick={() => run(async () => { const m = await importFromText(code); setCode(''); return m })} className="w-full px-4 py-2.5 rounded-xl bg-amber-400 font-bold disabled:opacity-50"><Ico n="download" /> استيراد من الرابط</button>
      <p className="text-xs text-slate-500">الأرقام تُحفظ مع طلابك في حسابك (بعد تسجيل دخولك)، فتظهر في المتصفح والتطبيق المثبّت وكل أجهزتك بعد استيراد واحد.</p>
    </div>
  )
}

export function WaPdfButton({ s, data, idx }) {
  const [busy, setBusy] = useState(false)
  const ph = phonesOf(s)
  if (!ph.length) return null
  const go = async () => {
    setBusy(true)
    try {
      const m = await import('./SendReportsView')
      const cls = data.sc_classrooms.get(s.classroom_id)
      const r = await m.shareStudentPdf(s, cls, idx, data)
      if (r.num) toast('نُسخ رقم الولي: ' + showNum(r.num) + (r.shared ? '' : ' (فتحت محادثة واتساب)'), 'success')
    } catch (e) { if (e?.name !== 'AbortError') toast('تعذّر الإرسال: ' + (e.message || e), 'error') }
    setBusy(false)
  }
  return <button onClick={go} disabled={busy} className="glossy pressable w-full py-3.5 rounded-2xl bg-emerald-600 text-white text-base font-bold shadow-lg disabled:opacity-60">{busy ? '⏳ جارٍ إنشاء PDF…' : '💬 إرسال PDF للولي عبر واتساب'}</button>
}

export function ContactButtons({ s, compact }) {
  const ph = phonesOf(s)
  if (!ph.length) return <span className="text-xs text-slate-400">لا توجد أرقام</span>
  return (
    <div className="flex flex-wrap gap-1.5">
      {ph.map((p, i) => (
        <span key={i} className="inline-flex rounded-lg overflow-hidden border border-emerald-200 text-sm">
          <a href={waLink(p.num)} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1.5 bg-emerald-600 text-white font-semibold hover:bg-emerald-700 flex items-center gap-1.5">
            <span>💬</span><span>{compact ? p.label.replace('رقم ', '') : p.label}</span><span dir="ltr" className="opacity-90 text-xs">{showNum(p.num)}</span>
          </a>
          <a href={`tel:+${normPhone(p.num)}`} className="px-2 py-1.5 bg-white text-emerald-700 hover:bg-emerald-50" title="اتصال">📞</a>
        </span>
      ))}
    </div>
  )
}

export default function ContactsView({ cls, idx, openStudent }) {
  const [q, setQ] = useState('')
  const [, tick] = useState(0)
  useEffect(() => { const f = () => tick((n) => n + 1); window.addEventListener('sc-contacts', f); return () => window.removeEventListener('sc-contacts', f) }, [])
  const list = useMemo(() => idx.students.filter((s) => !q || s.full_name.includes(q) || (infoOf(s)?.nameEn || '').toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar')), [idx, q])
  const withPhones = idx.students.filter((s) => phonesOf(s).length).length
  return (
    <div className="p-3 sm:p-5 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <div className="font-bold text-lg">📞 أولياء الأمور · {cls.name}</div>
        <span className="text-sm text-slate-500">{withPhones} من {idx.students.length} لديهم أرقام</span>
        {withPhones > 0 && <button onClick={async () => { const n = await exportParentsVcf(cls, idx.students); n ? toast(`تم تنزيل ملف جهات الاتصال (${n} رقم) — افتحه لحفظ الكل دفعة واحدة`, 'success') : toast('لا توجد أرقام', 'error') }} className="glossy pressable rounded-xl bg-emerald-600 text-white text-sm font-bold px-3 py-2 shadow" title="تنزيل ملف جهات اتصال فيه كل أرقام أولياء الأمور">📇 حفظ الأرقام</button>}
        <input className={inputCls + ' max-w-xs ms-auto'} placeholder="بحث بالاسم…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!withPhones && <Empty icon="📇" title="لا توجد أرقام بعد"><p>استورد ملف قائمة المدرسة (طلاب وأرقام) من هنا مباشرة.</p><ImportBox /></Empty>}
      <div className="glass-pane rounded-2xl border border-slate-200 divide-y">
        {list.map((s, i) => (
          <div key={s.id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <button onClick={() => openStudent(s.id)} className="flex items-center gap-3 text-start min-w-0 sm:w-72">
              <span className="text-xs text-slate-400 w-5">{i + 1}</span><Avatar student={s} size={36} />
              <span className="font-semibold truncate">{dn(s.full_name)}</span>
            </button>
            <ContactButtons s={s} />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 mt-3">الأرقام محفوظة مع طلابك في حسابك، لا في الموقع العام. الضغط على 💬 يفتح محادثة واتساب مع الرقم مباشرة.</p>
    </div>
  )
}
