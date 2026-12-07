import { useState } from 'react'
import { createPortal } from 'react-dom'
import { dn, fmt } from '../lib/utils'
import { rows } from '../lib/store'
import { phonesOf, normPhone, showNum, setParentPhone } from '../lib/contacts'

const SIGN = 'معلم التربية الإسلامية: الحسن علي\nمدرسة قطر للعلوم والتكنولوجيا'
const head = (n) => `السلام عليكم ورحمة الله وبركاته\nالفاضل ولي أمر الطالب ${n}، حفظه الله\n\n`
export const TEMPLATES = [
  ['عدم حل التدريبات', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يقم بحلّ التدريبات المطلوبة في مادة التربية الإسلامية. نأمل منكم متابعته وتشجيعه على إنجازها في أقرب وقت، فالمواظبة سبب للتفوّق بإذن الله.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم تأدية الاختبار الشفوي', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يؤدِّ الاختبار الشفوي المطلوب في مادة التربية الإسلامية. نأمل منكم تشجيعه على الاستعداد له وتسميعه في المنزل، ليتمكن من أدائه في أقرب فرصة.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم تسليم المشروع', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يسلّم المشروع المطلوب في مادة التربية الإسلامية. نأمل منكم متابعته وحثّه على تسليمه في أقرب وقت ممكن.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
  ['عدم حل الواجبات', (n) => `${head(n)}نفيدكم بأن ابنكم ${n} لم يقم بحلّ الواجبات المنزلية في مادة التربية الإسلامية. نأمل منكم متابعته يوميًا والتأكد من إنجازها وتسليمها في موعدها.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`],
]

const catOf = (n) => { const i = String(n || '').indexOf('‖'); return i < 0 ? ['', String(n || '').trim()] : [n.slice(0, i).trim(), n.slice(i + 1).trim()] }
const isBeh = (n) => /سلوك/.test(catOf(n)[0])
// Real marks only: read from the teacher's own grade columns. No score entered = not selectable.
const marksOf = (student) => {
  const cols = rows('sc_grade_columns').filter((c) => c.classroom_id === student.classroom_id).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  const gs = rows('sc_grades').filter((g) => g.student_id === student.id)
  return cols.map((c) => { const g = gs.find((x) => x.column_id === c.id); const [cat, nm] = catOf(c.name); return { id: c.id, cat, nm, max: c.max_score, score: g?.score == null || g.score === '' ? null : Number(g.score), beh: isBeh(c.name) } })
}
const gradeText = (n, m) => {
  const lab = m.beh ? m.nm : (m.cat ? `${m.cat} - ${m.nm}` : m.nm)
  const body = m.beh
    ? `نفيدكم بأن تقييم ابنكم ${n} في السلوك («${lab}») هو ${fmt(m.score)} من ${fmt(m.max)}.`
    : `نفيدكم بأن ابنكم ${n} حصل في «${lab}» على درجة ${fmt(m.score)} من ${fmt(m.max)}.`
  return `${head(n)}${body} نأمل منكم المتابعة والتشجيع المستمر.\n\nشاكرين لكم تعاونكم واهتمامكم.\n${SIGN}`
}

export default function ParentMessage({ student, onClose }) {
  const name = dn(student.full_name)
  const [tab, setTab] = useState('acad')
  const [sel, setSel] = useState(null)
  const [text, setText] = useState('')
  const [pi, setPi] = useState(0)
  const [newNum, setNewNum] = useState('')
  const [err, setErr] = useState('')
  const [, tick] = useState(0)
  const phones = phonesOf(student)
  const phone = phones[Math.min(pi, phones.length - 1)]?.num || ''
  const marks = marksOf(student)
  const list = marks.filter((m) => (tab === 'beh') === m.beh)
  const pick = (i) => { setSel('t' + i); setText(TEMPLATES[i][1](name)) }
  const pickM = (m) => { if (m.score == null) return; setSel('m' + m.id); setText(gradeText(name, m)) }
  const goTab = (t) => { setTab(t); setSel(null); setText('') }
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
          {[['acad', 'أكاديمية'], ['beh', 'سلوكية']].map(([k, l]) => <button key={k} onClick={() => goTab(k)} className={'rounded-xl py-2.5 text-base font-extrabold ' + (tab === k ? 'bg-white text-brand-900' : 'bg-white/10 text-white')} style={{ touchAction: 'manipulation' }}>{l}</button>)}
        </div>
        {tab === 'acad' && (
          <>
            <div className="text-white/70 text-xs">تقصير</div>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.map(([t], i) => <button key={i} onClick={() => pick(i)} className={'rounded-xl py-3 px-2 text-sm font-extrabold ' + (sel === 't' + i ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white')} style={{ touchAction: 'manipulation' }}>{t}</button>)}
            </div>
          </>
        )}
        <div className="text-white/70 text-xs">{tab === 'acad' ? 'درجة الطالب في عمود (اختر العمود)' : 'تقييم السلوك (اختر العمود)'}</div>
        {list.length === 0 ? (
          <div className="rounded-xl bg-white/10 p-3 text-white text-sm leading-6">{tab === 'beh' ? 'لا توجد أعمدة سلوك في هذا الفصل. من تبويب الدرجات أضف عمودًا ضمن تصنيف «سلوك» (مثل الانضباط أو الأدوات) وسجّل الدرجات، ثم ستظهر هنا.' : 'لا توجد أعمدة درجات في هذا الفصل. أضفها من تبويب الدرجات.'}</div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {list.map((m) => <button key={m.id} disabled={m.score == null} onClick={() => pickM(m)} className={'rounded-xl py-2.5 px-2 text-sm font-bold ' + (sel === 'm' + m.id ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white') + (m.score == null ? ' opacity-40' : '')} style={{ touchAction: 'manipulation' }}><div>{m.cat ? m.cat + ' - ' : ''}{m.nm}</div><div className="text-xs mt-0.5">{m.score == null ? 'لا توجد درجة' : <><span dir="ltr">{fmt(m.score)} / {fmt(m.max)}</span></>}</div></button>)}
          </div>
        )}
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
