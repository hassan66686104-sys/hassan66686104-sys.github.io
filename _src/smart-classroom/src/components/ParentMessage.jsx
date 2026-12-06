import { useState } from 'react'
import { createPortal } from 'react-dom'
import { dn } from '../lib/utils'
import { phonesOf, normPhone, showNum, setParentPhone } from '../lib/contacts'

const SIGN = 'معلم التربية الإسلامية: الحسن علي\nمدرسة قطر للعلوم والتكنولوجيا'
const head = (n) => `السلام عليكم ورحمة الله وبركاته\nالفاضل ولي أمر الطالب ${n}، حفظه الله\n\n`
export const TEMPLATES = [
  ['عدم حل التدريبات', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يقم بحلّ التدريبات المطلوبة في مادة التربية الإسلامية. نأمل منكم متابعته وتشجيعه على إنجازها في أقرب وقت، فالمواظبة سبب للتفوّق بإذن الله.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم تأدية الاختبار الشفوي', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يؤدِّ الاختبار الشفوي المطلوب في مادة التربية الإسلامية. نأمل منكم تشجيعه على الاستعداد له وتسميعه في المنزل، ليتمكن من أدائه في أقرب فرصة.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم تسليم المشروع', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يسلّم المشروع المطلوب في مادة التربية الإسلامية. نأمل منكم متابعته وحثّه على تسليمه في أقرب وقت ممكن.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم حل الواجبات', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يقم بحلّ الواجبات المنزلية في مادة التربية الإسلامية. نأمل منكم متابعته يوميًا والتأكد من إنجازها وتسليمها في موعدها.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
]

export default function ParentMessage({ student, onClose }) {
  const name = dn(student.full_name)
  const [sel, setSel] = useState(null)
  const [text, setText] = useState('')
  const [pi, setPi] = useState(0)
  const [newNum, setNewNum] = useState('')
  const [err, setErr] = useState('')
  const [, tick] = useState(0)
  const phones = phonesOf(student)
  const phone = phones[Math.min(pi, phones.length - 1)]?.num || ''
  const pick = (i) => { setSel(i); setText(TEMPLATES[i][1](name)) }
  const save = () => { if (setParentPhone(student, newNum)) { setNewNum(''); setErr(''); tick((x) => x + 1) } else setErr('رقم غير صحيح') }
  const send = () => { const n = normPhone(phone); if (!n) return; window.location.href = `https://wa.me/${n}?text=${encodeURIComponent(text)}` }
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col items-center overflow-auto" style={{ background: 'rgba(10,30,40,.94)', paddingTop: 'max(12px, env(safe-area-inset-top))', paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
      <div className="w-full max-w-xl flex items-center justify-between px-3 text-white" style={{ direction: 'rtl' }}>
        <div className="font-extrabold">رسالة لولي أمر {name}</div>
        <button onClick={onClose} aria-label="إغلاق" className="w-11 h-11 rounded-full bg-white/20 grid place-items-center" style={{ touchAction: 'manipulation' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
      </div>
      <div className="w-full max-w-xl px-3 mt-3 space-y-2" style={{ direction: 'rtl' }}>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map(([t], i) => <button key={i} onClick={() => pick(i)} className={'rounded-xl py-3 px-2 text-sm font-extrabold ' + (sel === i ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white')} style={{ touchAction: 'manipulation' }}>{t}</button>)}
        </div>
        {sel !== null && <textarea value={text} onChange={(e) => setText(e.target.value)} rows={11} className="w-full rounded-xl p-3 text-base text-slate-900 leading-7" style={{ direction: 'rtl' }} />}
        {phone ? (
          <>
            {phones.length > 1 && <div className="flex gap-1.5 flex-wrap">{phones.map((p, i) => <button key={i} onClick={() => setPi(i)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${i === pi ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white'}`}>{p.label} <span dir="ltr">{showNum(p.num)}</span></button>)}</div>}
            <button disabled={sel === null} onClick={send} className="w-full rounded-xl py-3 font-extrabold text-white disabled:opacity-40" style={{ background: '#16a34a', fontSize: 16 }}>{sel === null ? 'اختر رسالة أولًا' : <>فتح واتساب لولي الأمر <span dir="ltr">({showNum(phone)})</span></>}</button>
          </>
        ) : (
          <div className="rounded-xl bg-white/10 p-2.5 text-white text-sm">
            <div className="mb-1.5 font-bold">رقم ولي الأمر (مرة واحدة، يُحفظ في جهازك)</div>
            <div className="flex gap-2"><input value={newNum} onChange={(e) => setNewNum(e.target.value)} inputMode="tel" dir="ltr" placeholder="مثال: 55123456" className="flex-1 min-w-0 rounded-lg px-3 py-2 text-slate-900 text-base" /><button onClick={save} className="px-4 rounded-lg bg-amber-300 text-amber-950 font-extrabold">حفظ</button></div>
            {err && <div className="mt-1 text-amber-200">{err}</div>}
          </div>
        )}
      </div>
    </div>, document.body)
}
