import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ico } from './Icon'
import { Modal, Btn } from './ui'
import { sfx, isMuted } from '../lib/sound'
import { newTopic, syncPush, cancelAll, testPush, pushStatus } from '../lib/push'
import { DEFAULT_PERIODS, loadLesson, saveLesson, lessonState, passedBoundaries, fmtClock, DEFAULT_SECTIONS, dayKey, readOwnedTimetable } from '../lib/lesson'

const COLS = ['#0ea5e9', '#f59e0b', '#22c55e', '#a855f7', '#ef4444', '#14b8a6', '#ec4899', '#6366f1']
const DAYS = [['0', 'الأحد'], ['1', 'الاثنين'], ['2', 'الثلاثاء'], ['3', 'الأربعاء'], ['4', 'الخميس'], ['5', 'الجمعة'], ['6', 'السبت']]
const FIRED = 'sc-lesson-fired'

// ~1 s of silence as a WAV data URL (keeps iOS audio session alive when "background mode" is on)
function silentWav() {
  const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer)
  const w = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i) }
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true)
  b.fill(128, 44)
  let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i])
  return 'data:audio/wav;base64,' + btoa(s)
}

function speak(text) {
  try {
    if (isMuted() || !('speechSynthesis' in window)) return
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = 0.9
    const v = (speechSynthesis.getVoices() || []).find((x) => /^ar/i.test(x.lang || '')); if (v) u.voice = v
    speechSynthesis.cancel(); speechSynthesis.speak(u)
  } catch {}
}

export function useLesson() {
  const [cfg, setCfg] = useState(loadLesson)
  useEffect(() => { const f = () => setCfg(loadLesson()); window.addEventListener('sc-lesson', f); return () => window.removeEventListener('sc-lesson', f) }, [])
  return cfg
}

export default function LessonBar({ owner, timetable, launchTimetable = null }) {
  const cfg = useLesson()
  const [, setTick] = useState(0)
  const [alert, setAlert] = useState(null)
  const [edit, setEdit] = useState(false)
  const audio = useRef(null)
  useEffect(() => { const f = () => setEdit(true); window.addEventListener('sc-lesson-edit', f); return () => window.removeEventListener('sc-lesson-edit', f) }, [])
  const st = cfg.show || launchTimetable ? lessonState(cfg, new Date(), readOwnedTimetable(owner) || launchTimetable || timetable) : null
  const autoShow = !!launchTimetable && !!st?.period?.cls
  useEffect(() => {
    if (!launchTimetable || cfg.show) return
    const timer = setInterval(() => setTick(x => x + 1), 1000)
    return () => clearInterval(timer)
  }, [launchTimetable, cfg.show])
  // off-app alerts (ntfy): top up the server queue whenever the app opens or the settings change
  useEffect(() => {
    if (!cfg.push?.on) return
    const t = setTimeout(() => syncPush(cfg), 1500)
    const vis = () => { if (!document.hidden) syncPush(cfg) }
    document.addEventListener('visibilitychange', vis)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', vis) }
  }, [cfg])

  // clock + alerts: one 1-second timer, only while the bar is shown; recomputed from the clock so it catches up after the app was in the background
  useEffect(() => {
    if (!cfg.show) return
    const run = () => {
      const now = new Date(), s = lessonState(cfg, now, readOwnedTimetable(owner) || launchTimetable || timetable)
      setTick((x) => x + 1)
      let fired = {}
      try { fired = JSON.parse(localStorage.getItem(FIRED) || '{}') } catch {}
      const dk = dayKey(now)
      if (fired.d !== dk) fired = { d: dk, k: [] }
      let changed = false
      for (const b of passedBoundaries(cfg, s, now)) {
        if (fired.k.includes(b.key)) continue
        fired.k.push(b.key); changed = true
        if (b.ago > 150) continue // too old: already over, stay silent
        const text = b.last ? `انتهى ${b.name}، وانتهت الحصة` : `انتهى ${b.name}`
        setAlert({ text, until: Date.now() + 9000 })
        try { sfx.bell(); setTimeout(() => sfx.bell(), 450) } catch {}
        if (cfg.voice) setTimeout(() => speak(text), 900)
        if (cfg.bg && 'Notification' in window && Notification.permission === 'granted') {
          try { navigator.serviceWorker?.ready.then((r) => r.showNotification('شريط الحصة', { body: text, tag: 'lesson', renotify: true })) } catch {}
        }
      }
      if (changed) { fired.k = fired.k.slice(-60); try { localStorage.setItem(FIRED, JSON.stringify(fired)) } catch {} }
      // period finished: mark its end once
      if (s && s.none && !s.off && !s.empty) { /* nothing running */ }
    }
    run()
    const t = setInterval(run, 1000)
    const vis = () => { if (!document.hidden) run() }
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [cfg, launchTimetable, timetable, owner])
  useEffect(() => { if (alert) { const t = setTimeout(() => setAlert(null), Math.max(100, alert.until - Date.now())); return () => clearTimeout(t) } }, [alert])

  // experimental: silent looping audio so iOS/Android keep the page running with the screen off or another app in front
  useEffect(() => {
    const want = cfg.show && cfg.bg
    if (!want) { try { audio.current?.pause() } catch {} return }
    if (!audio.current) { const a = new Audio(silentWav()); a.loop = true; a.volume = 0.02; audio.current = a }
    const go = () => { audio.current?.play().then(() => {
      try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: 'شريط وقت الحصة', artist: 'الفصل الذكي' }) } catch {}
    }).catch(() => {}) }
    go()
    const f = () => { go(); window.removeEventListener('pointerdown', f) }
    window.addEventListener('pointerdown', f)
    return () => window.removeEventListener('pointerdown', f)
  }, [cfg.show, cfg.bg])

  if (!cfg.show && !autoShow) return edit ? createPortal(<LessonSettings onClose={() => setEdit(false)} />, document.body) : null
  return (
    <>
      <div className="no-print px-3 sm:px-5 pb-2" style={{ direction: 'rtl' }}>
        {alert && Date.now() < alert.until ? (
          <button onClick={() => setAlert(null)} className="w-full rounded-xl py-2.5 px-3 font-extrabold text-base text-amber-950 bg-amber-300 text-center lesson-alert">🔔 {alert.text}</button>
        ) : st && !st.none ? (
          <Running st={st} onGear={() => setEdit(true)} />
        ) : (
          <div role="button" tabIndex={0} onClick={() => setEdit(true)} className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-sm font-bold cursor-pointer" style={{ touchAction: 'manipulation' }}>
            <span className="flex-1 truncate">{st?.off ? 'اليوم خارج أيام الدراسة' : st?.empty ? 'أضف مواعيد الحصص من الإعدادات' : st?.next ? `لا توجد حصة الآن • ${st.next.n || 'الحصة التالية'} بعد ${fmtClock(st.nextIn)}` : 'انتهى اليوم الدراسي'}</span>
          </div>
        )}
      </div>
      {edit && createPortal(<LessonSettings onClose={() => setEdit(false)} />, document.body)}
    </>
  )
}

function Running({ st, onGear }) {
  const { secs, el, L, cur, curLeft } = st
  const warn = curLeft <= 120
  return (
    <div role="button" tabIndex={0} onClick={onGear} className="rounded-xl bg-black/25 px-2.5 py-1.5 cursor-pointer" style={{ touchAction: 'manipulation' }} aria-label="إعدادات الحصص">
      <div className="flex items-center gap-2 text-[13px] font-bold leading-tight">
        <span className="truncate min-w-0" title={st.period.n}>{st.period.n ? st.period.n + ' • ' : ''}{st.period.cls ? st.period.cls + ' • ' : ''}{cur.n}</span>
        <span className="flex-1" />
        <span className={`tabular-nums text-sm shrink-0 ${warn ? 'text-amber-300' : ''}`} title="المتبقي في هذا القسم">{fmtClock(curLeft)}</span>
        <span className="tabular-nums text-xs opacity-80 shrink-0" title="المتبقي حتى نهاية الحصة">/ {fmtClock(st.left)}</span>
      </div>
      <div className="mt-1.5 flex gap-[3px]" style={{ direction: 'rtl' }}>
        {secs.map((x, i) => {
          const w = ((x.to - x.from) / L) * 100
          const f = el >= x.to ? 1 : el <= x.from ? 0 : (el - x.from) / (x.to - x.from)
          const isCur = x.i === cur.i
          return (
            <div key={i} style={{ width: w + '%' }} className="min-w-0">
              <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,.22)', outline: isCur ? '1.5px solid rgba(255,255,255,.9)' : 'none' }}>
                <div className="h-full rounded-full" style={{ width: f * 100 + '%', background: f >= 1 ? 'rgba(255,255,255,.5)' : COLS[i % COLS.length] }} />
              </div>
              <div className={`lesson-lbl text-[10px] leading-tight mt-0.5 truncate text-center ${isCur ? 'font-extrabold' : 'opacity-70'}`}>{x.n}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function LessonSettings({ onClose }) {
  const [c, setC] = useState(loadLesson)
  const up = (p) => setC((x) => ({ ...x, ...p }))
  const setP = (i, k, v) => up({ periods: c.periods.map((p, j) => (j === i ? { ...p, [k]: v } : p)) })
  const setS = (i, k, v) => up({ sections: c.sections.map((p, j) => (j === i ? { ...p, [k]: v } : p)) })
  const save = () => {
    const periods = c.periods.filter((p) => p.s && p.e)
    const old = loadLesson()
    if (old.push?.on && !c.push?.on) cancelAll(old)
    saveLesson({ ...c, periods, sections: c.sections.length ? c.sections : DEFAULT_SECTIONS })
    if (c.bg && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission() } catch {} }
    onClose()
  }
  const tot = c.sections.reduce((a, x) => a + (Number(x.m) || 0), 0)
  const inp = 'rounded-lg border border-slate-300 px-2 py-1.5 text-sm bg-white text-slate-900'
  return (
    <Modal open onClose={onClose} title={<span className="inline-flex items-center gap-2"><Ico n="hourglass" /> شريط وقت الحصة</span>} footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ</Btn></>}>
      <div className="space-y-5 text-sm text-slate-800">
        <label className="flex items-center gap-3 font-bold"><input type="checkbox" checked={c.show} onChange={(e) => up({ show: e.target.checked })} className="w-5 h-5" /> إظهار الشريط في كل الشاشات</label>

        <div>
          <div className="font-extrabold mb-2">مواعيد الحصص (جدول الجرس)</div>
          <div className="space-y-1.5">
            {c.periods.map((p, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <input className={inp + ' w-24 min-w-0'} value={p.n || ''} placeholder="الاسم" onChange={(e) => setP(i, 'n', e.target.value)} />
                <input type="time" className={inp} value={p.s || ''} onChange={(e) => setP(i, 's', e.target.value)} />
                <span>–</span>
                <input type="time" className={inp} value={p.e || ''} onChange={(e) => setP(i, 'e', e.target.value)} />
                <button className="w-8 h-8 rounded-full bg-slate-100 text-slate-500" onClick={() => up({ periods: c.periods.filter((_, j) => j !== i) })} aria-label="حذف">✕</button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Btn size="sm" onClick={() => up({ periods: [...c.periods, { n: `الحصة ${c.periods.length + 1}`, s: '', e: '' }] })}>＋ إضافة حصة</Btn>
            <Btn size="sm" onClick={() => up({ periods: DEFAULT_PERIODS })}>جدول المدرسة الافتراضي</Btn>
          </div>
        </div>

        <div>
          <div className="font-extrabold mb-1">أقسام الحصة</div>
          <div className="text-xs text-slate-500 mb-2">الدقائق نسبة فقط: تُوزَّع تلقائيًا على طول الحصة مهما كان (المجموع الآن {tot} دقيقة).</div>
          <div className="space-y-1.5">
            {c.sections.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full shrink-0" style={{ background: COLS[i % COLS.length] }} />
                <input className={inp + ' flex-1 min-w-0'} value={s.n} onChange={(e) => setS(i, 'n', e.target.value)} />
                <input type="number" min="1" className={inp + ' w-16'} value={s.m} onChange={(e) => setS(i, 'm', Math.max(1, Number(e.target.value) || 1))} />
                <span className="text-xs text-slate-500">د</span>
                <button className="w-8 h-8 rounded-full bg-slate-100 text-slate-500" onClick={() => up({ sections: c.sections.filter((_, j) => j !== i) })} aria-label="حذف">✕</button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-2"><Btn size="sm" onClick={() => up({ sections: [...c.sections, { n: `القسم ${c.sections.length + 1}`, m: 5 }] })}>＋ إضافة قسم</Btn><Btn size="sm" onClick={() => up({ sections: DEFAULT_SECTIONS })}>الأقسام الافتراضية</Btn></div>
        </div>

        <div>
          <div className="font-extrabold mb-2">أيام الدراسة</div>
          <div className="flex gap-1.5 flex-wrap">{DAYS.map(([d, l]) => { const on = c.days.includes(Number(d)); return <button key={d} onClick={() => up({ days: on ? c.days.filter((x) => x !== Number(d)) : [...c.days, Number(d)] })} className={`px-3 py-1.5 rounded-full text-xs border ${on ? 'bg-brand-600 text-white border-brand-600' : 'border-slate-300 text-slate-600'}`}>{l}</button> })}</div>
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-3"><input type="checkbox" checked={c.voice} onChange={(e) => up({ voice: e.target.checked })} className="w-5 h-5" /> نطق اسم القسم عند انتهائه (مع جرس)</label>
          <label className="flex items-center gap-3"><input type="checkbox" checked={c.bg} onChange={(e) => up({ bg: e.target.checked })} className="w-5 h-5" /> محاولة إبقاء التنبيهات تعمل في الخلفية (تجريبي)</label>
          <div className="text-xs text-slate-500">يشغّل صوتًا صامتًا ليبقي الصفحة تعمل أثناء وجودك في تطبيق آخر. على الآيباد قد لا يعمل دائمًا. الشريط نفسه دائمًا يتحدث من ساعة الجهاز عند الرجوع للتطبيق.</div>
        </div>

        <PushBox c={c} up={up} />
      </div>
    </Modal>
  )
}

function PushBox({ c, up }) {
  const p = c.push || { on: false, topic: '' }
  const [, f] = useState(0)
  const [msg, setMsg] = useState('')
  useEffect(() => { const h = () => f((x) => x + 1); window.addEventListener('sc-push-stat', h); return () => window.removeEventListener('sc-push-stat', h) }, [])
  const set = (o) => up({ push: { ...p, ...o } })
  const toggle = (on) => set({ on, topic: p.topic || newTopic() })
  const copy = async () => { try { await navigator.clipboard.writeText(p.topic); setMsg('تم النسخ') } catch { setMsg('انسخه يدويًا') } }
  const test = async () => { setMsg('جارٍ الإرسال…'); setMsg((await testPush(p.topic)) ? 'أُرسل. يجب أن يصلك إشعار خلال ثوانٍ' : 'تعذّر الإرسال، تحقق من الإنترنت') }
  const stat = pushStatus()
  return (
    <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-3 space-y-2">
      <label className="flex items-center gap-3 font-extrabold"><input type="checkbox" checked={!!p.on} onChange={(e) => toggle(e.target.checked)} className="w-5 h-5" /> تنبيه مضمون خارج التطبيق (ntfy)</label>
      <div className="text-xs text-slate-600">يصلك إشعار على الآيباد/الجوال عند نهاية كل قسم حتى لو كان البوربوينت أو أي تطبيق آخر أمامك، وحتى لو أُغلق الموقع. مجاني بدون حساب.</div>
      {p.on && (
        <div className="space-y-2">
          <ol className="text-xs text-slate-700 list-decimal pr-5 space-y-0.5">
            <li>نزّل تطبيق <b>ntfy</b> من App Store (مجاني).</li>
            <li>اضغط «فتح في ntfy» أدناه، أو في التطبيق: ＋ ثم اكتب اسم القناة (الخادم الافتراضي ntfy.sh).</li>
            <li>اسمح بالإشعارات عندما يسأل iOS، ثم اضغط «إرسال تجربة».</li>
            <li>اضغط «حفظ» هنا. افتح الموقع مرة على الأقل كل يومين ليُجدول التنبيهات.</li>
          </ol>
          <div className="flex items-center gap-2 flex-wrap">
            <code className="px-2 py-1 rounded bg-white border border-slate-300 text-xs select-all" style={{ direction: 'ltr' }}>{p.topic}</code>
            <Btn size="sm" onClick={copy}>نسخ</Btn>
            <a href={`ntfy://ntfy.sh/${p.topic}`} className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold">فتح في ntfy</a>
            <Btn size="sm" onClick={test}>إرسال تجربة</Btn>
          </div>
          <div className="text-[11px] text-slate-500">اسم القناة سرّي: لا تشاركه. {msg && <b className="text-brand-700">{msg}</b>}</div>
          <div className="text-[11px] text-slate-600">{stat ? (stat.off ? 'متوقف' : stat.fail && !stat.n ? 'تعذّر الجدولة (سيعيد المحاولة عند فتح الموقع)' : `مجدول الآن: ${stat.n} تنبيه${stat.last ? ' حتى ' + new Date(stat.last * 1000).toLocaleString('ar', { weekday: 'long', hour: 'numeric', minute: '2-digit' }) : ''}${stat.fail ? ' (الباقي عند فتح الموقع لاحقًا)' : ''}`) : 'سيُجدول التنبيه بعد الحفظ'}</div>
        </div>
      )}
    </div>
  )
}
