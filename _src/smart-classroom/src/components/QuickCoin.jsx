import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useStore } from '../lib/store'
import { addQuick, loadQuick, quickKey, quickValue, subscribeQuick } from '../lib/quickBalance'

const fmt = new Intl.NumberFormat('ar-QA').format
export default function QuickCoin({ student, compact }) {
  const { user, demo } = useStore()
  const k = quickKey(user?.id, student.classroom_id, student.id, demo)
  const subscribe = useCallback(fn => subscribeQuick(k, fn), [k])
  const value = useSyncExternalStore(subscribe, () => quickValue(k))
  const [error, setError] = useState(false)
  useEffect(() => { if (user?.id) loadQuick(k, demo).catch(() => {}); setError(false) }, [k, demo, user?.id])
  if (!user?.id) return null
  const title = `إضافة ٥ نقاط لرصيد ${student.full_name} • ${error ? 'لم تُحفظ النقاط، حاول مجددًا' : value == null ? 'الرصيد قيد التحميل' : `الرصيد: ${fmt(value)}`}`
  return <button type="button" data-quick-coin={student.id} data-balance={value ?? ''} title={title} aria-label={title} className={'sc-quick-coin' + (compact ? ' sc-quick-coin-small' : '')} onPointerDown={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()} onClick={e => {
    e.stopPropagation(); setError(false); addQuick(k, demo).catch(() => setError(true))
  }}>
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="m12 6 1.8 3.7 4.2.6-3 2.9.7 4.2-3.7-2-3.7 2 .7-4.2-3-2.9 4.2-.6Z" /></svg>
    <span aria-live="polite" dir="ltr">{error ? '!' : value == null ? '·' : fmt(value)}</span>
  </button>
}
