import { useEffect, useRef, useState } from 'react'
import { Modal, Btn } from './ui'
import { supabase } from '../lib/supabase'
import { isDemoMode } from '../lib/store'
import { lessonState, loadLesson, TIMETABLE_KEY as KEY, TIMETABLE_OWNER_KEY } from '../lib/lesson'

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس']
const PERIODS = 7
const CLASS_HUES = [210, 150, 33, 280, 356, 184, 50, 240, 104, 317, 12, 198, 72, 261, 166]
function classColor(index) {
  const hue = CLASS_HUES[index % CLASS_HUES.length]
  const depth = Math.floor(index / CLASS_HUES.length)
  const light = Math.max(68, 87 - depth * 9)
  return { backgroundColor: `hsl(${hue} 78% ${light}%)`, borderColor: `hsl(${hue} 52% ${light - 22}%)`, color: `hsl(${hue} 50% 19%)` }
}
const empty = () => DAYS.map(() => Array(PERIODS).fill(''))
const readLocal = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(v) && v.length === DAYS.length) return v } catch {} return null }

export function TimetableIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M3 9.5h18M8.5 9.5v11M3 15h18M8 2.8v3M16 2.8v3" />
    </svg>
  )
}

export default function Timetable({ open, onClose, owner, classNames = [] }) {
  const [t, setT] = useState(() => readLocal() || empty())
  const [state, setState] = useState('')
  const [noticePermission, setNoticePermission] = useState('')
  useEffect(() => { if (open) setNoticePermission(('Notification' in window && 'serviceWorker' in navigator) ? Notification.permission : 'unsupported') }, [open])
  const allowNotices = async () => {
    try { setNoticePermission(await Notification.requestPermission()); window.dispatchEvent(new Event('sc-preclass-permission')) }
    catch { setNoticePermission('unsupported') }
  }
  const [slot, setSlot] = useState(null)
  const [now, setNow] = useState(() => new Date())
  const selectedButton = useRef(null)
  const picker = useRef(null)
  const edits = useRef(0)
  useEffect(() => {
    if (!open) { setSlot(null); return }
    const update = () => setNow(new Date())
    update()
    const clock = setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('sc-lesson', update)
    return () => { clearInterval(clock); document.removeEventListener('visibilitychange', update); window.removeEventListener('sc-lesson', update) }
  }, [open])
  useEffect(() => { if (slot) { picker.current?.focus(); picker.current?.scrollIntoView({ block: 'nearest' }) } }, [slot])
  const dismissPicker = () => { setSlot(null); requestAnimationFrame(() => selectedButton.current?.focus({ preventScroll: true })) }
  const close = () => { if (slot) dismissPicker(); else onClose() }
  const writeLocal = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)); if (owner && !isDemoMode()) localStorage.setItem(TIMETABLE_OWNER_KEY, owner); else localStorage.removeItem(TIMETABLE_OWNER_KEY); window.dispatchEvent(new Event('sc-timetable')); return true } catch { return false }
  }
  const timer = useRef(null)
  const loaded = useRef(false)
  useEffect(() => {
    if (!open || loaded.current || isDemoMode()) return
    loaded.current = true
    const revision = edits.current
    supabase.auth.getUser().then(({ data }) => {
      const v = data?.user?.user_metadata?.timetable
      if (edits.current === revision && Array.isArray(v) && v.length === DAYS.length && v.every(Array.isArray)) { setT(v); writeLocal(v) }
    }).catch(() => {})
  }, [open])
  const save = (next) => {
    const revision = ++edits.current
    const localOK = writeLocal(next)
    if (isDemoMode()) { setState(localOK ? 'تجريبي: لا يُحفظ في حسابك' : 'تعذّر الحفظ على الجهاز'); return }
    const failed = localOK ? 'تعذّر الحفظ في الحساب (محفوظ على الجهاز)' : 'تعذّر حفظ الجدول'
    setState('جارٍ الحفظ…')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try { const { error } = await supabase.auth.updateUser({ data: { timetable: next } }); if (edits.current === revision) setState(error ? failed : 'تم الحفظ في حسابك') } catch { if (edits.current === revision) setState(failed) }
    }, 700)
  }
  const set = (d, p, v) => { const next = t.map((r) => Array.from({ length: Math.max(PERIODS, r?.length || 0) }, (_, i) => r?.[i] || '')); next[d][p] = v; setT(next); save(next); dismissPicker() }
  const clear = () => { if (!confirm('مسح كل الجدول؟')) return; const e = empty(); setT(e); save(e) }
  if (!open) return null
  const names = [...new Set([...classNames, ...t.flat().filter(name => typeof name === 'string' && name.trim())])].sort((a, b) => a.localeCompare(b, 'ar'))
  const colors = new Map(names.map((name, index) => [name, classColor(index)]))
  const cfg = loadLesson()
  const current = lessonState(cfg, now, t)?.period
  const pickedPeriod = slot && cfg.periods?.[slot.p]
  const range = pr => pr?.s && pr?.e ? <bdi dir="ltr">{pr.s}–{pr.e}</bdi> : null
  return (
    <Modal open onClose={close} wide title="جدول الحصص" footer={<><span className="text-xs text-slate-500 ml-auto">{state}</span><Btn variant="danger" onClick={clear}>مسح</Btn><Btn variant="primary" onClick={onClose}>تم</Btn></>}>
      {!isDemoMode() && <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
        <span>تنبيه قبل الحصة بـ١٥ دقيقة أثناء تشغيل التطبيق.</span>
        {noticePermission === 'default' && <Btn size="sm" onClick={allowNotices}>تفعيل إشعار الجهاز</Btn>}
        {noticePermission === 'granted' && <strong>إشعارات الجهاز مفعّلة</strong>}
      </div>}
      {current?.cls && <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-950" data-tt-current role="status"><strong>الحصة الآن</strong><span>· {DAYS[now.getDay()]} · {current.n || `الحصة ${current.idx + 1}`}</span><strong>{current.cls}</strong><span className="whitespace-nowrap">{range(current)}</span></div>}
      {slot && <section ref={picker} tabIndex={-1} aria-label="اختيار الصف" className="mb-3 rounded-xl border border-blue-200 bg-blue-50 p-3" data-tt-picker>
        <h4 className="text-sm font-extrabold text-blue-950">{DAYS[slot.d]} · الحصة {slot.p + 1} {range(pickedPeriod) || <span className="text-slate-600">(لم يُضبط وقتها)</span>}</h4>
        {classNames.length ? <div className="mt-2 grid max-h-48 grid-cols-2 gap-2 overflow-y-auto">{[...new Set(classNames)].map(name => <button key={name} type="button" data-tt-class style={colors.get(name)} onClick={() => set(slot.d, slot.p, name)} className="min-h-[44px] break-words rounded-lg border border-blue-200 bg-white px-2 py-1.5 text-sm font-bold text-blue-900">{name}</button>)}</div> : <p className="mt-2 text-sm text-slate-700">لا توجد صفوف للاختيار.</p>}
        <div className="mt-2 flex gap-2">{t[slot.d]?.[slot.p] && <Btn variant="danger" onClick={() => set(slot.d, slot.p, '')}>إفراغ الخانة</Btn>}<Btn onClick={dismissPicker}>إلغاء</Btn></div>
      </section>}
      <div className="overflow-x-auto -mx-1">
        <table className="text-center border-separate" style={{ borderSpacing: 3, minWidth: PERIODS * 78 + 70 }}>
          <thead><tr><th className="w-16" />{Array.from({ length: PERIODS }, (_, p) => { const pr = cfg.periods?.[p]; return <th key={p} className="text-xs font-extrabold py-1 rounded-lg text-white" style={{ background: '#1f6fc5', minWidth: 74 }}>الحصة {p + 1}{pr?.s ? <div className="font-semibold opacity-80" style={{ fontSize: 10 }} dir="ltr">{pr.s}-{pr.e}</div> : null}</th> })}</tr></thead>
          <tbody>
            {DAYS.map((dn, d) => (
              <tr key={d}>
                <td className="text-xs font-extrabold rounded-lg px-1 py-2 sticky right-0" style={{ background: '#e1eef5', color: '#1a5499' }}>{dn}</td>
                {Array.from({ length: PERIODS }, (_, p) => {
                  const name = t[d]?.[p] || ''
                  const running = !!current?.cls && now.getDay() === d && current.idx === p
                  return <td key={p}><button type="button" data-tt-slot={`${d}:${p}`} style={name ? colors.get(name) : undefined} aria-current={running ? 'time' : undefined} aria-expanded={slot?.d === d && slot?.p === p} aria-label={`${dn}، الحصة ${p + 1}، ${name || 'اختر صفًا'}`} onClick={e => { selectedButton.current = e.currentTarget; setSlot({ d, p }) }} className={`w-full min-h-[44px] rounded-lg border px-1 py-1.5 text-xs font-bold [overflow-wrap:anywhere] ${running ? 'ring-2 ring-inset ring-emerald-800' : ''} ${name ? 'border-blue-200' : 'border-slate-200 bg-white'}`}>{name}{running && <span className="block text-[10px]">الآن</span>}</button></td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
