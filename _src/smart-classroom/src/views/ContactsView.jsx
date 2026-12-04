import { useState, useMemo, useEffect } from 'react'
import { Empty, inputCls, Avatar } from '../components/ui'
import { phonesOf, waLink, showNum, normPhone, infoOf } from '../lib/contacts'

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
        <input className={inputCls + ' max-w-xs ms-auto'} placeholder="بحث بالاسم…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {!withPhones && <Empty icon="📇" title="لا توجد أرقام بعد"><p>من «البيانات والنسخ» استورد ملف قائمة المدرسة (طلاب وأرقام).</p></Empty>}
      <div className="bg-white rounded-2xl border border-slate-200 divide-y">
        {list.map((s, i) => (
          <div key={s.id} className="p-3 flex flex-col sm:flex-row sm:items-center gap-2">
            <button onClick={() => openStudent(s.id)} className="flex items-center gap-3 text-start min-w-0 sm:w-72">
              <span className="text-xs text-slate-400 w-5">{i + 1}</span><Avatar student={s} size={36} />
              <span className="font-semibold truncate">{s.full_name}</span>
            </button>
            <ContactButtons s={s} />
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400 mt-3">الأرقام محفوظة في متصفح هذا الجهاز فقط، لا في الموقع العام ولا في السحابة. لفتحها على جهاز آخر استورد ملف القائمة من «البيانات والنسخ». الضغط على 💬 يفتح محادثة واتساب مع الرقم مباشرة.</p>
    </div>
  )
}
