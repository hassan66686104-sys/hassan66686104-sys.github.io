import { useEffect, useRef, useState } from 'react'
import { update } from '../lib/store'
import { Btn, inputCls } from './ui'
import { playAlarm } from '../lib/voice'
import { sfx } from '../lib/sound'
import { loadLesson, lessonState } from '../lib/lesson'
let lastTick = ''

// Lesson/activity timer, stored on the classroom row so every device shows the same countdown.
export default function Timer({ cls, big }) {
  const t = cls.timer || {}
  const [, tick] = useState(0)
  const beeped = useRef(null)
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(i) }, [])
  const remaining = t.running ? Math.max(0, t.endsAt - Date.now()) : (t.remaining ?? (t.duration || 0))
  const done = t.duration && remaining === 0
  useEffect(() => {
    if (t.running && remaining === 0 && beeped.current !== t.endsAt) { beeped.current = t.endsAt; playAlarm(); beep() }
  }, [remaining, t.running, t.endsAt])
  const secLeft = Math.ceil(remaining / 1000)
  useEffect(() => {
    if (!t.running || secLeft < 1 || secLeft > 10) return
    const k = t.endsAt + ':' + secLeft; if (lastTick === k) return; lastTick = k
    try { secLeft <= 3 ? sfx.countBeep(true) : sfx.countBeep(false) } catch {}
  }, [secLeft, t.running, t.endsAt])
  const set = (v) => update('sc_classrooms', cls.id, { timer: v })
  const per = lessonState(loadLesson())
  const inPeriod = per && per.period ? per : null
  const byPeriod = () => { if (!inPeriod) return; const ms = inPeriod.left * 1000; set({ duration: inPeriod.L * 1000, running: true, endsAt: Date.now() + ms, remaining: null, period: inPeriod.period.n }) }
  const start = () => { const rem = t.remaining ?? t.duration; if (!(rem > 0) && inPeriod) return byPeriod(); if (rem > 0) set({ ...t, running: true, endsAt: Date.now() + rem, remaining: null }) }
  const pause = () => set({ ...t, running: false, remaining, endsAt: null })
  const reset = () => set({ duration: t.duration, running: false, remaining: t.duration, endsAt: null })
  const preset = (m) => set({ duration: m * 60000, running: false, remaining: m * 60000, endsAt: null })
  const mm = Math.floor(remaining / 60000), ss = Math.floor((remaining % 60000) / 1000)
  const pct = t.duration ? (remaining / t.duration) * 100 : 0
  const warn = !!t.running && remaining > 0 && remaining <= 15000
  const color = done ? '#dc2626' : warn ? '#ca8a04' : '#16a34a'
  return (
    <div className={`bg-white rounded-2xl border border-slate-100 shadow-card p-3 ${done ? 'timer-done' : warn ? 'timer-warn' : ''}`} style={{ background: done ? '#fef2f2' : warn ? '#fefce8' : undefined }}>
      <div className="flex items-center gap-3">
        <div className={`font-bold tabular-nums ${big ? 'text-5xl' : 'text-3xl'}`} style={{ color }} dir="ltr">{String(mm).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
        <div className="flex gap-1">
          {t.running ? <Btn size="sm" onClick={pause}>⏸</Btn> : <Btn size="sm" variant="primary" onClick={start} disabled={!t.duration && !inPeriod}>▶</Btn>}
          <Btn size="sm" onClick={reset} disabled={!t.duration}>↺</Btn>
        </div>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden"><div className="h-full transition-all" style={{ width: pct + '%', background: color }} /></div>
      {inPeriod && <button onClick={byPeriod} className="mt-2 w-full rounded-xl py-2 font-extrabold text-sm text-white active:scale-95" style={{ background: '#0b4a68', border: '1.5px solid #f0cf72' }}>تشغيل حسب الحصة: {inPeriod.period.n} (حتى {inPeriod.period.e}) • باقي {Math.ceil(inPeriod.left / 60)} د</button>}
      {!inPeriod && <div className="mt-2 text-xs text-slate-500">لا توجد حصة جارية الآن حسب مواعيد الحصص.</div>}
      <div className="flex flex-wrap gap-1 mt-2 items-center">
        {[1, 3, 5, 10, 15, 45].map((m) => <button key={m} onClick={() => preset(m)} className="text-xs px-2 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200">{m}د</button>)}
        <input type="number" min="1" placeholder="دقائق" className={inputCls + ' !w-16 !py-0.5 !px-1.5 text-xs'} onKeyDown={(e) => e.key === 'Enter' && +e.target.value > 0 && preset(+e.target.value)} />
      </div>
    </div>
  )
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[0, 0.35, 0.7].forEach((d) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination)
      g.gain.setValueAtTime(0.25, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d + 0.3)
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.3)
    })
  } catch { /* no audio */ }
}
