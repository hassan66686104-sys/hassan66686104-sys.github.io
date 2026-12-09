import { useEffect, useRef, useState } from 'react'
import { Modal, Btn } from './ui'
import { supabase } from '../lib/supabase'
import { isDemoMode } from '../lib/store'
import { loadLesson } from '../lib/lesson'

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
const PERIODS = 8
const KEY = 'sc-timetable-v1'
const empty = () => DAYS.map(() => Array(PERIODS).fill(''))
const readLocal = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length === DAYS.length) return v } catch {} return null }

export function TimetableIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8.5 9.5v11M3 15h18M8 2.8v3M16 2.8v3" />
    </svg>
  )
}

export default function Timetable({ open, onClose, classNames = [] }) {
  const [t, setT] = useState(() => readLocal() || empty())
  const [state, setState] = useState('')
  const timer = useRef(null)
  const loaded = useRef(false)
  useEffect(() => {
    if (!open || loaded.current || isDemoMode()) return
    loaded.current = true
    supabase.auth.getUser().then(({ data }) => {
      const v = data?.user?.user_metadata?.timetable
      if (Array.isArray(v) && v.length === DAYS.length) { setT(v); try { localStorage.setItem(KEY, JSON.stringify(v)) } catch {} }
    }).catch(() => {})
  }, [open])
  const save = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
    if (isDemoMode()) { setState('تجريبي: لا يُحفظ في حسابك'); return }
    setState('جارٍ الحفظ…')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try { const { error } = await supabase.auth.updateUser({ data: { timetable: next } }); setState(error ? 'تعذّر الحفظ في الحساب (محفوظ على الجهاز)' : 'تم الحفظ في حسابك') } catch { setState('تعذّر الحفظ في الحساب (محفوظ على الجهاز)') }
    }, 700)
  }
  const set = (d, p, v) => { const next = t.map((r) => r.slice()); next[d][p] = v; setT(next); save(next) }
  const clear = () => { if (!confirm('مسح كل الجدول؟')) return; const e = empty(); setT(e); save(e) }
  if (!open) return null
  return (
    <Modal open onClose={onClose} title="جدول الحصص" footer={<><span className="text-xs text-slate-500 ml-auto">{state}</span><Btn variant="danger" onClick={clear}>مسح</Btn><Btn variant="primary" onClick={onClose}>تم</Btn></>}>
      <datalist id="tt-classes">{classNames.map((n) => <option key={n} value={n} />)}</datalist>
      <div className="overflow-x-auto -mx-1">
        <table className="text-center border-separate" style={{ borderSpacing: 3, minWidth: 8 * 78 + 70 }}>
          <thead><tr><th className="w-16" />{Array.from({ length: PERIODS }, (_, p) => { const pr = loadLesson().periods?.[p]; return <th key={p} className="text-xs font-extrabold py-1 rounded-lg text-white" style={{ background: '#1f6fc5', minWidth: 74 }}>الحصة {p + 1}{pr?.s ? <div className="font-semibold opacity-80" style={{ fontSize: 10 }} dir="ltr">{pr.s}-{pr.e}</div> : null}</th> })}</tr></thead>
          <tbody>
            {DAYS.map((dn, d) => (
              <tr key={d}>
                <td className="text-xs font-extrabold rounded-lg px-1 py-2 sticky right-0" style={{ background: '#e1eef5', color: '#1a5499' }}>{dn}</td>
                {Array.from({ length: PERIODS }, (_, p) => (
                  <td key={p}><input list="tt-classes" value={t[d][p] || ''} onChange={(e) => set(d, p, e.target.value)} className="w-full rounded-lg border border-slate-200 px-1 py-2.5 text-xs text-center font-bold outline-none focus:border-brand-500" style={{ background: t[d][p] ? '#e1eef5' : '#fff', minWidth: 0 }} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
