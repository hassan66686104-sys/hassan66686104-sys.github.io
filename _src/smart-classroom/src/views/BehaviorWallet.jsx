import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'
import { sfx } from '../lib/sound'
import { behaviorStudent, changeBehavior, readBehavior, rewardPrice, rewards } from '../lib/behavior'
import { dn } from '../lib/utils'

const fmt = new Intl.NumberFormat('ar-QA').format
const btn = 'rounded-xl px-3 py-2 font-extrabold disabled:opacity-50'
const box = 'rounded-2xl border border-blue-200 p-3 space-y-3'
const input = 'rounded-lg border border-slate-300 px-2 py-2 text-slate-900 w-full'
export const Coin = ({ size = 22 }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="m12 6 1.8 3.7 4.2.6-3 2.9.7 4.2-3.7-2-3.7 2 .7-4.2-3-2.9 4.2-.6Z" /></svg>

export default function BehaviorWallet({ student, initialReason }) {
  const { user, demo } = useStore()
  const [ledger, setLedger] = useState(null), [form, setForm] = useState(() => initialReason ? { kind: 'deposit', amount: 5, reason: initialReason } : null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [banner, setBanner] = useState(null), [clock, setClock] = useState(Date.now), [storeOpen, setStoreOpen] = useState(false)
  const formRef = useRef(null)
  const warningRef = useRef(null)
  useEffect(() => { if (banner?.kind === 'warning') warningRef.current?.scrollIntoView({ block: 'nearest' }) }, [banner])
  const active = useRef(false)
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  useEffect(() => { if (form && ledger) formRef.current?.scrollIntoView({ block: 'nearest' }) }, [form?.kind, form?.reward, Boolean(ledger)])
  const ctx = { user: user?.id, classroom: student.classroom_id, student: student.id, demo }
  useEffect(() => {
    let live = true
    if (user?.id) readBehavior(ctx).then(v => live && setLedger(v)).catch(() => live && setError('تعذر فتح سجل الرصيد على هذا الجهاز.'))
    return () => { live = false }
  }, [user?.id, demo, student.classroom_id])
  useEffect(() => { const t = setInterval(() => setClock(Date.now()), 30000); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (banner?.kind !== 'deposit') return
    const t = setTimeout(() => setBanner(null), 6000)
    return () => clearTimeout(t)
  }, [banner])
  const summary = ledger && behaviorStudent(ledger, student.id, clock)
  const act = async (action) => {
    if (busy || !ledger || !user?.id) return
    setBusy(true); setError('')
    try {
      const { ledger: next, entry } = await changeBehavior(ctx, action)
      if (!active.current) return
      setLedger(next); setForm(null)
      const now = Date.now(); setClock(now)
      const { balance, violations } = behaviorStudent(next, student.id, now)
      if (entry?.kind === 'deposit') { sfx.deposit(); setBanner({ kind: 'deposit', delta: entry.delta, balance }) }
      if (entry?.kind === 'deduct') {
        if (violations === 2) sfx.warn()
        setBanner({ kind: 'warning', violations, delta: entry.delta })
      }
    } catch (e) {
      setError(({ reason: 'اكتب السبب قبل الحفظ.', amount: 'أدخل عدد نقاط صحيحًا من ١ إلى ٩٩٩٩.', insufficient: 'الرصيد لا يكفي لهذه المكافأة.', changed: 'تغيّر السجل أو السعر. راجعه ثم حاول مرة أخرى.' })[e.message] || 'تعذر الحفظ على هذا الجهاز. لم يُسجل الإجراء.')
      if (e.message === 'changed' || e.message === 'insufficient') { setForm(null); readBehavior(ctx).then(setLedger).catch(() => {}) }
    } finally { setBusy(false) }
  }
  if (!summary) return <p role="status" className="p-3 text-slate-800">{error || 'جارٍ تحميل رصيد السلوك…'}</p>
  const { entries, balance, violations } = summary
  const last = entries.filter(e => !e.undone).at(-1)
  const open = (value) => { setError(''); setForm(value) }
  return <div className="space-y-3 text-slate-900 pb-16" dir="rtl">
    <div className="rounded-2xl p-4 text-white" style={{ background: '#1f6fc5' }}>
      <div className="flex items-center gap-2 font-extrabold"><Coin />رصيد السلوك</div>
      <p className="text-3xl my-1 font-extrabold" data-behavior-balance={balance}>{fmt(balance)} <span className="text-base">نقطة</span></p>
      <p className="text-sm">مخالفات هذا الأسبوع: {fmt(violations)} · النقاط تستمر للأسبوع التالي</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button disabled={busy} className={btn + ' bg-emerald-700 text-white'} onClick={() => open({ kind: 'deposit', amount: 5, reason: '' })}>+ إيداع نقاط</button>
      <button disabled={busy} className={btn + ' bg-rose-700 text-white'} onClick={() => open({ kind: 'deduct', amount: 2, reason: '' })}>− تسجيل مخالفة</button>
      <button aria-expanded={storeOpen} className={btn + ' bg-blue-700 text-white'} onClick={() => { setStoreOpen(!storeOpen); open(null) }}>متجر المكافآت</button>
      <button className={btn + ' bg-slate-100 text-slate-900'} onClick={() => setBanner({ kind: 'view', balance })}>عرض الرصيد</button>
    </div>
    {banner?.kind === 'warning' && <div role="status" ref={warningRef} className="rounded-2xl bg-amber-100 border border-amber-300 text-amber-950 p-3 shadow-lg"><strong>{banner.violations === 1 ? 'التنبيه الأول هذا الأسبوع' : banner.violations === 2 ? 'هذا تنبيهك الثاني هذا الأسبوع. عندك فرصة أخيرة.' : 'مراجعة مع المعلم: ثلاث مخالفات أو أكثر هذا الأسبوع.'}</strong><p className="text-sm">{fmt(Math.abs(banner.delta))} نقطة خُصمت.</p><button className="font-bold underline" onClick={() => setBanner(null)}>إغلاق التنبيه</button></div>}
    {error && <p role="alert" className="rounded-lg bg-rose-50 p-2 font-bold text-rose-800">{error}</p>}
    {form && <form ref={formRef} aria-label="تأكيد إجراء الرصيد" className={box} onSubmit={e => { e.preventDefault(); act({ ...form, amount: Number(form.amount) }) }}>
      <p className="font-extrabold">{({ deposit: 'تأكيد الإيداع', deduct: 'تأكيد تسجيل المخالفة', price: 'تعديل سعر المكافأة لهذا الفصل', redeem: 'تأكيد استخدام المكافأة', undo: 'إلغاء آخر حركة' })[form.kind]}</p>
      {['deposit', 'deduct', 'price'].includes(form.kind) && <label className="block text-sm">عدد النقاط<input required min="1" max="9999" step="1" type="number" inputMode="numeric" className={input} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} /></label>}
      {['deposit', 'deduct'].includes(form.kind) && <label className="block text-sm">السبب<input required maxLength="100" className={input} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} /></label>}
      {form.kind === 'deduct' && <p className="text-sm">لن يصبح الرصيد سالبًا. تُسجّل المخالفة حتى لو كان الرصيد صفرًا.</p>}
      {form.kind === 'redeem' && <p className="text-sm">{form.label}: يُخصم {fmt(form.amount)} نقطة. المعلم ينفذ المكافأة وفق نظام المدرسة.{form.reward === 'extra-break' && ' طلب الحمام أو أي احتياج أساسي لا يتطلب نقاطًا.'}</p>}
      {form.kind === 'undo' && <p className="text-sm">تُلغى الحركة ويُصحّح الرصيد وعدّاد المخالفات إن لزم. تبقى الحركة موثّقة في السجل.</p>}
      <button disabled={busy} className={btn + ' bg-blue-700 text-white'} type="submit">تأكيد</button>{' '}
      <button disabled={busy} className={btn + ' bg-slate-100 text-slate-800'} type="button" onClick={() => open(null)}>إلغاء</button>
    </form>}
    {storeOpen && <div className={box}>
      <h3 className="font-extrabold text-lg text-blue-900">متجر المكافآت</h3>
      <p className="text-sm text-slate-600">النقاط افتراضية. يعطي المعلم الموافقة على كل استخدام. الاستئذان الأساسي متاح بدون نقاط.</p>
      {rewards.map(reward => { const price = rewardPrice(ledger, reward); return <div key={reward[0]} className="flex items-center gap-2 border-t border-slate-200 py-2 flex-wrap">
        <div className="flex-1 min-w-[120px]"><div className="font-bold">{reward[1]}</div><div className="text-sm text-blue-800">{fmt(price)} نقطة {balance < price && '· الرصيد لا يكفي'}</div></div>
        <button disabled={busy || balance < price} aria-label={'استخدام: ' + reward[1]} className={btn + ' bg-emerald-700 text-white'} onClick={() => open({ kind: 'redeem', reward: reward[0], amount: price, label: reward[1] })}>استخدام</button>
        <button disabled={busy} aria-label={'سعر: ' + reward[1]} className={btn + ' bg-blue-50 text-blue-800'} onClick={() => open({ kind: 'price', reward: reward[0], amount: price })}>السعر</button>
      </div> })}
    </div>}
    <div className={box}><h3 className="font-extrabold">آخر الحركات</h3>
      {!entries.length && <p className="text-sm text-slate-600">لا توجد حركات بعد.</p>}
      {entries.slice(-8).reverse().map(e => <div key={e.id} className="text-sm flex justify-between gap-2 border-t border-slate-200 pt-2"><span>{e.reason}<span className="block text-xs text-slate-600">{new Date(e.at).toLocaleString('ar-QA', { timeZone: 'Asia/Qatar', dateStyle: 'short', timeStyle: 'short' })}{e.undone && ' · ملغاة'}</span></span><b dir="ltr">{e.delta > 0 ? '+' : e.delta < 0 ? '−' : ''}{fmt(Math.abs(e.delta))}</b></div>)}
      {last && <button disabled={busy} className={btn + ' bg-slate-100 text-slate-900'} onClick={() => open({ kind: 'undo', id: last.id })}>إلغاء آخر حركة</button>}
      <p className="text-xs text-slate-600">{demo ? 'تجريبي: لا تُحفظ البيانات بعد إغلاق الصفحة.' : 'يحفظ على هذا الجهاز والمتصفح فقط. لا يغيّر الدرجات الرسمية.'}</p>
    </div>

    {banner && banner.kind !== 'warning' && createPortal(<div role="status" className="fixed inset-0 grid place-items-center p-4" style={{ zIndex: 150, background: '#0f172a' }} dir="rtl">
      <div className="w-full max-w-lg text-center rounded-3xl p-6 bg-blue-800 border-4 border-amber-300 shadow-2xl text-white">
        <div className="mx-auto flex justify-center gap-2 text-amber-300">{[0, 1, 2].map(i => <span className={banner.kind === 'deposit' ? 'behavior-coin' : ''} style={{ animationDelay: `${i * .08}s` }} key={i}><Coin size={44} /></span>)}</div>
        <h3 className="mt-2 text-2xl font-extrabold">{banner.kind === 'deposit' ? 'إيداع نقاط' : 'رصيد السلوك'}</h3>
        <p className="text-xl mt-1 font-bold">{dn(student.full_name)}</p>
        {demo && <p className="text-xs mt-1 text-amber-200">وضع تجريبي</p>}
        {banner.kind === 'deposit' && <p className="text-4xl mt-2 font-extrabold text-amber-200" dir="ltr">+{fmt(banner.delta)}</p>}
        <p className="text-lg font-bold mt-1">الرصيد الآن: {fmt(banner.balance)} نقطة</p>
        <button className={btn + ' bg-white text-blue-900 mt-3'} onClick={() => setBanner(null)}>إغلاق العرض</button>
      </div>
    </div>, document.body)}
  </div>
}
