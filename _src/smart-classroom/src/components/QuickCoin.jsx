import { coinSync } from '../lib/coinSync'
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import CoinShop from './CoinShop'
import { createPortal } from 'react-dom'
import { getState, useStore } from '../lib/store'
import { supabase, verifySecuritySession } from '../lib/supabase'
import { prepareSfx, sfx } from '../lib/sound'
import { changeQuick, classGradeCredit, gradeRuleKey, gradeRules, loadQuick, quickKey, quickValue, resetGradeRules, subscribeQuick, undoQuick } from '../lib/quickBalance'

const fmt = new Intl.NumberFormat('ar-QA').format
const balanceFmt = new Intl.NumberFormat('ar-QA-u-nu-latn').format
const categories = [['سلوك', 5], ['مشاركة', 3], ['إجابة', 4], ['تعاون', 3], ['أخرى', 5]]
const button = 'px-3 py-2 rounded-xl font-extrabold disabled:opacity-50'
// The stack is illustrative; the companion text always gives the exact balance.
const stackSize = (value) => value == null || value < 10 ? 1 : value < 25 ? 2 : value < 50 ? 3 : 4
function CoinStack({ value, coinRef }) {
  const count = stackSize(value)
  return <svg ref={coinRef} data-coin-stack={count} aria-hidden="true" width="28" height="28" viewBox="0 0 30 28">
    {Array.from({ length: count - 1 }, (_, i) => <circle key={i} cx={19 - i * 2.8} cy={11 + i * 0.5} r="8.1" fill="#e9a518" stroke="#905004" strokeWidth="1.1" />)}
    <circle cx={count > 1 ? 11 : 15} cy={count > 1 ? 16 : 14} r="9" fill="#ffcd3c" stroke="#905004" strokeWidth="1.15" />
    <circle cx={count > 1 ? 11 : 15} cy={count > 1 ? 16 : 14} r="7" fill="#ffe681" stroke="#efa61f" />
    <path d="M12.9 11.2c-.5-.5-1.2-.7-2-.7-2.8 0-3 2.8-.1 3.4 2.9.7 2.8 3.6-.1 3.6-.9 0-1.7-.3-2.3-.8m2.5-7.3v9.1" transform={count > 1 ? 'translate(.3 2)' : 'translate(4.3 0)'} fill="none" stroke="#754100" strokeWidth="1.35" strokeLinecap="round" />
  </svg>
}
// Draw a pile seen from above the desk: one centered axis and a fixed rise per coin.
function DeskCoinStack({ value, coinRef, animated }) {
  const id = useId()
  const count = animated && value === 0 ? 0 : stackSize(value)
  const top = 36 - (count - 1) * 8
  return <svg ref={coinRef} className="sc-desk-coin-stack" data-desk-coin-stack={count} data-desk-coin-animated={animated || undefined} aria-hidden="true" viewBox="0 0 64 53" width="58" height="48">
    <defs>
      <linearGradient id={`${id}-edge`}><stop stopColor="#b16a0b"/><stop offset=".25" stopColor="#ffd45a"/><stop offset=".61" stopColor="#f6b831"/><stop offset="1" stopColor="#ad6508"/></linearGradient>
      <radialGradient id={`${id}-gold`} cx="32%" cy="26%" r="83%"><stop stopColor="#fffbd0"/><stop offset=".56" stopColor="#ffd359"/><stop offset="1" stopColor="#e8a016"/></radialGradient>
    </defs>
    <ellipse cx="32" cy="47" rx="27" ry="4" fill="#713e08" opacity=".18" />
    {Array.from({ length: count }, (_, i) => { const y = 36 - i * 8; return <g key={i} data-coin-layer={i}>
      <path d={`M6 ${y}a26 9 0 0 1 52 0v5a26 9 0 0 1-52 0z`} fill={`url(#${id}-edge)`} stroke="#8c4c08" strokeWidth="1.1" />
      <ellipse cx="32" cy={y} rx="26" ry="9" fill={`url(#${id}-gold)`} stroke="#8c4c08" strokeWidth="1.05" />
      <ellipse cx="32" cy={y} rx="21.5" ry="6.3" fill="none" stroke="#ecb039" strokeWidth=".85" />
      {animated && <text className="sc-animated-coin-mark" x="32" y={y + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill="#793d09">$</text>}
      {animated && <path className="sc-coin-drop-sparkle" data-coin-sparkle={i} d={`M50 ${y - 9}l1.2 3.1 3.1 1.2-3.1 1.2-1.2 3.1-1.2-3.1-3.1-1.2 3.1-1.2z`} fill="#fffce5" />}
    </g> })}
    {!animated && <text x="32" y={top + 4} textAnchor="middle" fontSize="12" fontWeight="900" fill="#793d09">$</text>}
    <path className="sc-desk-coin-glint" d={`M50 ${top-9}l1.2 3.1 3.1 1.2-3.1 1.2-1.2 3.1-1.2-3.1-3.1-1.2 3.1-1.2z`} fill="#fffce5" />
  </svg>
}
export default function QuickCoin({ student, compact, stacked = false, deskStack = false, trioMotion = false }) {
  const { status, user, demo, data } = useStore()
  const k = quickKey(user?.id, student.classroom_id, student.id, demo)
  const subscribe = useCallback(fn => subscribeQuick(k, fn), [k])
  const canOpenShop = status === 'ready' && !!user?.id && (demo || data.sc_students.get(student.id)?.owner_id === user.id)
  const approveShopAction = async () => {
    const ownsStudent = () => {
      const current = getState()
      return current.status === 'ready' && current.user?.id === user?.id && !!user?.id && current.demo === demo && (demo || current.data.sc_students.get(student.id)?.owner_id === user.id)
    }
    if (!ownsStudent()) return false
    if (demo) return true
    try {
      const { data: auth } = await supabase.auth.getSession()
      if (!auth.session?.access_token) return false
      const verified = await verifySecuritySession(auth.session.access_token)
      return verified.user?.id === user.id && ownsStudent()
    } catch { return false }
  }
  const multiplier = (data.sc_students.get(student.id) || student).info?.vip ? 2 : 1
  const manual = useSyncExternalStore(subscribe, () => quickValue(k))
  const ruleKey = gradeRuleKey(user?.id, student.classroom_id, demo)
  const subscribeRules = useCallback(fn => subscribeQuick(ruleKey, fn), [ruleKey])
  const rules = useSyncExternalStore(subscribeRules, () => gradeRules(ruleKey, demo))
  const credit = classGradeCredit(data, student.classroom_id, rules).get(student.id) || 0
  const value = manual == null ? null : Math.max(0, manual + credit)
  useEffect(() => {
    if (demo) return
    const refresh = e => { if (e.key === 'sc-balance-grade-rules:' + ruleKey) resetGradeRules(ruleKey) }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [demo, ruleKey])
  const [mode, setMode] = useState(null), [category, setCategory] = useState('سلوك'), [amount, setAmount] = useState(5), [error, setError] = useState(false), [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState(null), [undoError, setUndoError] = useState(false)
  useEffect(() => { if (!feedback) return; const t = setTimeout(() => setFeedback(null), 8000); return () => clearTimeout(t) }, [feedback])
  const saving = useRef(false), modal = useRef(null), trigger = useRef(null), coin = useRef(null)
  useEffect(() => { setMode(null); if (user?.id) loadQuick(k, demo).catch(() => {}) }, [k, demo, user?.id])
  useEffect(() => { if (mode) modal.current?.focus() }, [mode])
  useEffect(() => { if (mode === 'shop' && !canOpenShop) setMode(null) }, [mode, canOpenShop])
  if (!user?.id) return null
  const title = `خيارات رصيد ${student.full_name} • ${value == null ? 'الرصيد قيد التحميل' : `الرصيد: ${fmt(value)}`}`
  const close = () => { if (!saving.current) { setMode(null); trigger.current?.focus() } }
  const choose = next => { setError(false); setCategory('سلوك'); setAmount(next === 'deduct' ? 2 : 5); setMode(next) }
  const confirm = async e => {
    e.preventDefault()
    if (saving.current) return
    const n = Number(amount)
    if (!Number.isInteger(n) || n < 1 || n > 9999) return
    try { prepareSfx() } catch {}
    saving.current = true; setBusy(true); setError(false)
    try {
      const result = await changeQuick(k, demo, mode === 'deduct' ? -n : n * multiplier, credit)
      const rect = (coin.current || trigger.current)?.getBoundingClientRect()
      setMode(null); trigger.current?.focus({ preventScroll: true }); setUndoError(false)
      setFeedback({ ...result, label: mode === 'deduct' ? 'مخالفة' : category, delta: result.next - result.previous, x: rect ? rect.left + rect.width / 2 : innerWidth / 2, y: rect ? rect.top + rect.height / 2 : innerHeight / 2, at: Date.now() })
      try { mode === 'deduct' ? sfx.balanceDeduct() : sfx.balanceAdd() } catch {}
    }
    catch (e) { setError(e?.message === 'coin-event-unconfirmed' || e?.message === 'coin-event-needs-review' ? 'unconfirmed' : true) }
    finally { saving.current = false; setBusy(false) }
  }
  const revert = async () => {
    if (saving.current || !feedback) return
    saving.current = true; setBusy(true)
    try { await undoQuick(k, demo, feedback); setFeedback(null) } catch { setUndoError(true) }
    finally { saving.current = false; setBusy(false) }
  }
  return <>
    <button ref={trigger} type="button" data-quick-coin={student.id} data-balance={value ?? ''} title={title} aria-label={title} aria-haspopup="dialog" className={'sc-quick-coin' + (compact ? ' sc-quick-coin-small' : '') + (deskStack ? ' sc-desk-coin-button' : '')} onPointerDown={e => { if (!deskStack) e.stopPropagation() }} onKeyDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); setError(false); setMode('menu') }}>
      {deskStack ? <DeskCoinStack value={value} coinRef={coin} animated={trioMotion} /> : stacked ? <CoinStack value={value} coinRef={coin} /> : <svg ref={coin} aria-hidden="true" width="28" height="28" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#e9a518" stroke="#ac6a08" strokeWidth="1.2"/><circle cx="12" cy="12" r="7.4" fill="#ffdf58" stroke="#f8c12b"/><path d="m12 6.4 1.65 3.35 3.7.54-2.68 2.6.64 3.68L12 14.83l-3.31 1.74.64-3.68-2.68-2.6 3.7-.54Z" fill="#a76007"/></svg>}
      <span key={trioMotion ? 'animated' : 'still'} className={deskStack ? 'sc-metric-number sc-desk-coin-count' : 'sc-quick-coin-value'} dir="ltr" aria-hidden="true" data-count-to={trioMotion && value != null ? value : undefined} data-count-kind={trioMotion ? 'coin' : undefined}>{value == null ? '…' : balanceFmt(value)}</span>
    </button>
    {feedback && !mode && createPortal(<div key={feedback.at} dir="rtl" onPointerDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
      <div aria-hidden="true" className="sc-coin-effect" style={{ left: feedback.x, top: Math.max(44, feedback.y), '--coin-away': feedback.x > innerWidth / 2 ? '-1' : '1' }}>
        {feedback.delta > 0 && [[72,-78],[114,-20],[70,51],[14,-86],[136,26]].map(([x,y], i) => <svg key={i} className="sc-flying-coin" style={{ '--cx': x + 'px', '--cy': y + 'px', animationDelay: i * 0.045 + 's' }} width="36" height="36" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ffc735" stroke="#b97d11" strokeWidth="2"/><circle cx="20" cy="20" r="13.2" fill="#ffe582" stroke="#e49d12"/><path d="m20 11 2.7 5.5 6 .9-4.4 4.3 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.3 6-.9Z" fill="#d49118"/></svg>)}
        {feedback.delta !== 0 && <div dir="ltr" data-balance-effect={feedback.delta} className={'sc-coin-burst ' + (feedback.delta < 0 ? 'sc-coin-loss' : '')}>{feedback.delta > 0 ? '+' : '−'}{fmt(Math.abs(feedback.delta))}</div>}
      </div>
      <div className="sc-coin-undo"><span role="status">{undoError ? 'تغيّر الرصيد، تعذّر التراجع.' : feedback.delta === 0 ? 'الرصيد صفر، لم تُخصم نقاط.' : `${feedback.delta > 0 ? 'أُضيف' : 'خُصم'} ${fmt(Math.abs(feedback.delta))} · ${feedback.label}`}</span>{feedback.delta !== 0 && !undoError && <button type="button" disabled={busy} onClick={revert}>تراجع</button>}</div>
    </div>, document.body)}
    {mode && createPortal(<div dir="rtl" className="fixed inset-0 grid place-items-center p-3 bg-slate-900/70" style={{ zIndex: 151 }} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) close() }} onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close() } if (e.key === 'Tab') { const els = [...modal.current.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled])')]; if (!els.length) return; if (e.shiftKey && (document.activeElement === els[0] || document.activeElement === modal.current)) { e.preventDefault(); els.at(-1).focus() } else if (!e.shiftKey && document.activeElement === els.at(-1)) { e.preventDefault(); els[0].focus() } } }}>
      <div ref={modal} tabIndex={-1} role="dialog" aria-modal="true" aria-label="خيارات الرصيد" className="w-full max-w-sm max-h-[85dvh] overflow-auto rounded-3xl border-2 border-amber-400 bg-white p-4 shadow-2xl text-slate-900 space-y-3">
        <div className="flex items-start justify-between gap-2"><div><h3 className="text-lg font-extrabold">رصيد {student.full_name}</h3><p className="text-sm text-blue-800">الرصيد الحالي: {value == null ? '…' : fmt(value)} {mode === 'shop' ? 'عملة' : 'نقطة'}</p></div><button type="button" disabled={busy} className="p-2" aria-label="إغلاق خيارات الرصيد" onClick={close}>✕</button></div>
        {mode === 'shop' && canOpenShop ? <CoinShop authorize={approveShopAction} coinKey={k} demo={demo} credit={credit} value={value} pricesKey={'sc-coin-shop-prices:' + user.id + ':' + student.classroom_id} onBack={() => { if (!saving.current) setMode('menu') }} onBusy={next => { saving.current = next; setBusy(next) }} /> : mode === 'menu' ? <div className="grid grid-cols-2 gap-2"><button className={button + ' bg-emerald-700 text-white'} type="button" onClick={() => choose('add')}>إعطاء نقاط</button><button className={button + ' bg-rose-700 text-white'} type="button" onClick={() => choose('deduct')}>تسجيل مخالفة</button>{canOpenShop && <button className={button + ' col-span-2 bg-blue-800 text-white'} type="button" onClick={() => choose('shop')}>متجر الامتيازات</button>}</div> : <form className="space-y-3" onSubmit={confirm}>
          <h4 className="font-bold">{mode === 'add' ? 'إعطاء نقاط' : 'خصم نقاط لمخالفة'}</h4>
          {mode === 'add' && <label className="block text-sm font-bold">فئة النقاط<select value={category} onChange={e => { const choice = categories.find(c => c[0] === e.target.value); setCategory(choice[0]); setAmount(choice[1]) }} className="block w-full rounded-lg border border-slate-300 p-2 mt-1">{categories.map(([name]) => <option key={name}>{name}</option>)}</select></label>}
          <label className="block text-sm font-bold">عدد النقاط<input required value={amount} onChange={e => setAmount(e.target.value)} type="number" inputMode="numeric" min="1" max="9999" step="1" className="block w-full rounded-lg border border-slate-300 p-2 mt-1" /></label>
          {mode === 'add' && multiplier === 2 && <p className="text-sm font-bold text-amber-900">VIP ×٢: سيُضاف {fmt((Number(amount) || 0) * 2)} نقطة.</p>}
          {mode === 'deduct' && <p className="text-sm text-slate-700">الخصم لا ينزل الرصيد تحت الصفر.</p>}
          {error && <p className="text-sm font-bold text-rose-800" role="alert">{error==='unconfirmed'?'لم يتأكد حفظ العملية. تحقق منها قبل إضافة أو خصم رصيد جديد.':'تعذّر حفظ الرصيد. تحقق من الاتصال وحالة المزامنة.'}</p>}
          {error==='unconfirmed' && <button type="button" disabled={busy} className={button+' bg-blue-800 text-white'} onClick={async()=>{if (saving.current || coinSync.get().owner!==user.id) return; saving.current=true;setBusy(true);try{await coinSync.refresh();await coinSync.retry(student.id);setMode(null);setError(false)}catch{setError('unconfirmed')}finally{saving.current=false;setBusy(false)}}}>تحقق من العملية المعلقة</button>}
          <div className="flex gap-2"><button disabled={busy} type="submit" className={button + (mode === 'add' ? ' bg-emerald-700 text-white' : ' bg-rose-700 text-white')}>تأكيد {mode === 'add' ? 'الإضافة' : 'الخصم'}</button><button disabled={busy} type="button" className={button + ' bg-slate-100 text-slate-900'} onClick={() => setMode('menu')}>رجوع</button></div>
        </form>}
      </div>
    </div>, document.body)}
  </>
}
