import { useEffect, useState } from 'react'
import { dayKey, preClassReminder, readOwnedTimetable } from '../lib/lesson'

const STORE_KEY = 'sc-preclass-notice:'
const capability = () => ('Notification' in window && 'serviceWorker' in navigator) ? Notification.permission : 'unsupported'
const displayNotice = async (tag, reminder) => {
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.active) return false
  await registration.showNotification(`حصة قادمة: ${reminder.cls}`, {
    body: `تبدأ الساعة ${reminder.s} وتنتهي الساعة ${reminder.e}.`,
    tag, icon: './icon-192.png?v=5',
  })
  return true
}
export default function ClassReminder({ owner, cfg, timetable }) {
  const [local, setLocal] = useState(() => readOwnedTimetable(owner))
  const [now, setNow] = useState(() => new Date())
  const [permission, setPermission] = useState(capability)
  const [dismissed, setDismissed] = useState('')
  useEffect(() => {
    const clock = () => setNow(new Date())
    const refresh = () => { clock(); setLocal(readOwnedTimetable(owner)); setPermission(capability()) }
    const tick = setInterval(clock, 1000)
    window.addEventListener('sc-timetable', refresh)
    window.addEventListener('sc-preclass-permission', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => { clearInterval(tick); window.removeEventListener('sc-timetable', refresh); window.removeEventListener('sc-preclass-permission', refresh); window.removeEventListener('storage', refresh); window.removeEventListener('pageshow', refresh); document.removeEventListener('visibilitychange', refresh) }
  }, [owner])
  const reminder = preClassReminder(cfg, local || timetable, now)
  const tag = reminder ? `sc-preclass:${dayKey(now)}:${reminder.idx}:${reminder.s}:${reminder.cls}` : ''
  useEffect(() => {
    if (!tag || permission !== 'granted') return
    const key = STORE_KEY + owner
    try { if (localStorage.getItem(key) === tag) return; localStorage.setItem(key, tag) } catch { return }
    const clear = () => { try { if (localStorage.getItem(key) === tag) localStorage.removeItem(key) } catch {} }
    displayNotice(tag, reminder).then(ok => { if (!ok) clear() }, clear)
  }, [permission, owner, tag])
  if (!reminder || dismissed === tag) return null
  return <div data-preclass-reminder className="mx-3 mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
    <div role="status" className="min-w-0 flex-1"><strong>حصة قادمة: <bdi>{reminder.cls}</bdi></strong><div>الوقت <bdi dir="ltr" className="whitespace-nowrap">{reminder.s}–{reminder.e}</bdi> · بعد {Math.ceil(reminder.left / 60)} د</div></div>
    {permission === 'default' && <button data-preclass-enable type="button" className="min-h-[44px] rounded-lg bg-amber-900 px-3 font-bold text-white" onClick={async () => { try { setPermission(await Notification.requestPermission()) } catch { setPermission('unsupported') } }}>تفعيل إشعار الجهاز</button>}
    <button type="button" data-preclass-dismiss className="min-h-[44px] min-w-[44px] rounded-lg border border-amber-300 font-bold" aria-label="إخفاء تنبيه الحصة" onClick={() => setDismissed(tag)}>✕</button>
  </div>
}
