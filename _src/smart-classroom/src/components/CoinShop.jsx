import { coinSync } from '../lib/coinSync'
import { useEffect, useRef, useState } from 'react'
import { Ico } from './Icon'
import { shopItems, shopPriceValid } from '../lib/coinShop'
import { redeemShop, shopHistory } from '../lib/quickBalance'
const number = new Intl.NumberFormat('ar-QA').format
const primary = 'rounded-xl bg-blue-800 px-3 py-2 text-sm font-bold text-white disabled:opacity-50'
const quiet = 'rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-900'
export default function CoinShop({ coinKey, demo, credit, value, pricesKey, authorize, onBack, onBusy }) {
  const [prices, setPrices] = useState(() => {
    if (demo) return {}
    try { return JSON.parse(localStorage.getItem(pricesKey)) || {} } catch { return {} }
  })
  const [draft, setDraft] = useState(null), [selection, setSelection] = useState(null)
  const [ledger, setLedger] = useState([]), [busy, setBusy] = useState(false), [error, setError] = useState(''), [receipt, setReceipt] = useState(null)
  const saving = useRef(false)
  const priceOf = item => shopPriceValid(prices[item.id]) ? prices[item.id] : item.price
  useEffect(() => { let active = true; shopHistory(coinKey, demo).then(rows => { if (active) setLedger(previous => [...previous, ...rows.filter(row => !previous.some(x => x.id === row.id))]) }).catch(() => { if (active) setError('تعذّر تحميل سجل المتجر.') }); return () => { active = false } }, [coinKey, demo])
  const savePrices = async event => {
    event.preventDefault()
    const next = Object.fromEntries(shopItems.map(item => [item.id, Number(draft[item.id])]))
    if (saving.current || Object.values(next).some(value => !shopPriceValid(value))) return
    saving.current = true; setBusy(true); onBusy(true); setError('')
    try { if (!await authorize()) { setError('يلزم اتصال وحساب صاحب الفصل لحفظ الأسعار.'); return } if (!demo) localStorage.setItem(pricesKey, JSON.stringify(next)); setPrices(next); setDraft(null); setError('') }
    catch { setError('تعذّر حفظ الأسعار على هذا الجهاز.') }
    finally { saving.current = false; setBusy(false); onBusy(false) }
  }
  const buy = async event => {
    event.preventDefault()
    if (saving.current || !selection || value == null || value < selection.price) return
    saving.current = true; setBusy(true); onBusy(true); setError('')
    try {
      if (!await authorize()) { setError('يلزم اتصال وحساب صاحب الفصل لتأكيد الخصم.'); return }
      const row = await redeemShop(coinKey, demo, selection.item.id, selection.price, credit, selection.id)
      setLedger(prev => [row, ...prev.filter(x => x.id !== row.id)]); setReceipt(row); setSelection(null)
    } catch (err) { setError(err.message === 'insufficient' ? 'الرصيد الحالي لا يكفي. لم تُخصم أي عملة.' : err.message === 'coin-event-unconfirmed' || err.message === 'coin-event-needs-review' ? 'لم يتأكد تسجيل الخصم. أعد تأكيد نفس الطلب فقط، ولا تبدأ استبدالًا جديدًا.' : 'تعذّر تأكيد الاستبدال. تحقق من الاتصال.') }
    finally { saving.current = false; setBusy(false); onBusy(false) }
  }
  return <section className="space-y-3" aria-label="متجر الامتيازات">
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="text-base font-extrabold">متجر الامتيازات</h4><button className={quiet} onClick={onBack} disabled={busy}>رجوع للرصيد</button></div>
    <p className="text-sm text-slate-700">امتيازات صفّية بعد موافقة المعلم. الاستبدال لا يغيّر السجل أو الصلاحيات تلقائيًا. {coinSync.get().mode==='active'?'الأسعار على هذا الجهاز. الأرصدة والخصومات الجديدة مشتركة على الحساب.':'الأسعار والسجل على هذا الجهاز.'}</p>
    {error && <p role="alert" className="text-sm font-bold text-rose-800">{error}</p>}
    {draft ? <form className="space-y-2" onSubmit={savePrices}>
      <h5 className="font-bold">تعديل الأسعار</h5>
      {shopItems.map(item => <label key={item.id} className="flex items-center justify-between gap-2 text-sm font-bold">{item.name}<input aria-label={`سعر ${item.name}`} type="number" inputMode="numeric" min="1" max="9999" step="1" required className="w-20 rounded-lg border border-slate-300 p-2" value={draft[item.id]} onChange={event => setDraft(old => ({ ...old, [item.id]: event.target.value }))} /></label>)}
      <button className={primary} type="submit" disabled={busy}>حفظ الأسعار</button> <button className={quiet} type="button" disabled={busy} onClick={() => { setDraft(null); setError('') }}>إلغاء</button>
    </form> : selection ? <form className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3" onSubmit={buy}>
      <h5 className="font-bold">تأكيد: {selection.item.name}</h5>
      <p className="text-sm">سيُخصم {number(selection.price)} من عملات الطالب. أكّد فقط إذا وافقت على منح الامتياز.</p>
      <button className={primary} type="submit" disabled={busy || value == null || value < selection.price}>موافقة المعلم والخصم</button> <button className={quiet} type="button" disabled={busy} onClick={() => { setSelection(null); setError('') }}>إلغاء</button>
    </form> : <>
      {receipt && <p role="status" className="rounded-xl bg-emerald-50 p-2 text-sm font-bold text-emerald-900">خُصم {number(receipt.price)} · {receipt.label}. يمنح المعلم الامتياز يدويًا.</p>}
      <button className={quiet} onClick={() => { setDraft(Object.fromEntries(shopItems.map(item => [item.id, priceOf(item)]))); setError('') }}>تعديل الأسعار</button>
      <ul className="sc-shop-grid" aria-label="السلع المتاحة">{shopItems.map(item => {
        const price = priceOf(item), canBuy = value != null && value >= price
        return <li key={item.id} className="sc-shop-card" data-shop-item={item.id} data-shop-tone={item.tone}>
          <div className="sc-shop-art" aria-hidden="true"><span className="sc-shop-icon"><Ico n={item.icon} size="31" /></span><span className="sc-shop-tag"><span className="sc-shop-coin" />{number(price)}</span></div>
          <div className="sc-shop-details"><strong className="text-sm leading-tight">{item.name}</strong><span className="text-xs leading-snug text-slate-700">{item.description}</span></div>
          <button className={primary + ' sc-shop-buy'} disabled={!canBuy} aria-label={`${item.name}، ${number(price)} عملة${canBuy ? '' : '، الرصيد لا يكفي'}`} onClick={() => { setSelection({ item, price, id: crypto.randomUUID() }); setReceipt(null); setError('') }}>{canBuy ? 'اختيار' : 'الرصيد لا يكفي'}</button>
        </li>
      })}</ul>
      {ledger.length > 0 && <div><h5 className="text-sm font-extrabold">آخر الاستبدالات</h5><ul className="space-y-1 text-sm">{ledger.slice(0, 8).map(row => <li key={row.id}>{row.label} · {number(row.price)} عملة</li>)}</ul></div>}
    </>}
  </section>
}
