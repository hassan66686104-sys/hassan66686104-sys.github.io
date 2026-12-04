import { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Btn, Avatar, inputCls } from './ui'
import { sfx, playPoints } from '../lib/sound'
import { todayISO } from '../lib/utils'
import { insert, remove } from '../lib/store'

const TABS = [
  ['wheel', '🎡', 'عجلة الأسماء'],
  ['points', '⭐', 'نقاط الطلاب'],
  ['sotd', '🌟', 'طالب اليوم'],
  ['noise', '🔊', 'عداد الضجيج'],
  ['quiet', '🚦', 'إشارة الهدوء'],
  ['poll', '📊', 'استطلاع سريع'],
]
const COLORS = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444', '#eab308', '#14b8a6', '#ec4899']

export default function ClassTools({ open, onClose, cls, idx, data }) {
  const [tab, setTab] = useState('wheel')
  const [light, setLight] = useState(null) // fullscreen quiet light
  const absent = useMemo(() => {
    const day = todayISO(), set = new Set()
    for (const a of data.sc_attendance.values()) if (a.day === day && a.status === 'absent') set.add(a.student_id)
    return set
  }, [data, open])
  const present = useMemo(() => idx.students.filter((s) => !absent.has(s.id)), [idx.students, absent])
  if (!open && !light) return null
  return (
    <>
      <Modal open={open && !light} onClose={onClose} wide title="🧰 أدوات الصف" footer={<Btn onClick={onClose}>إغلاق</Btn>}>
        <div className="flex gap-1 overflow-x-auto scroll-thin mb-4 -mt-1">
          {TABS.map(([k, ic, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap border ${tab === k ? 'bg-brand-600 text-white border-brand-600' : 'bg-white border-slate-200 text-slate-600'}`}>{ic} {l}</button>
          ))}
        </div>
        {tab === 'wheel' && <Wheel present={present} absentCount={absent.size} />}
        {tab === 'points' && <StudentPoints idx={idx} data={data} present={present} />}
        {tab === 'sotd' && <Sotd cls={cls} idx={idx} present={present} />}
        {tab === 'noise' && <Noise active={open && tab === 'noise'} />}
        {tab === 'quiet' && <Quiet onShow={(l) => { setLight(l); sfx.hush() }} />}
        {tab === 'poll' && <Poll />}
      </Modal>
      {light && <QuietOverlay level={light} setLevel={(l) => { setLight(l); sfx.hush() }} onClose={() => setLight(null)} />}
    </>
  )
}

/* ---------- names wheel ---------- */
function Wheel({ present, absentCount }) {
  const [removed, setRemoved] = useState(() => new Set())
  const [removeWinner, setRemoveWinner] = useState(true)
  const [winner, setWinner] = useState(null)
  const [spinning, setSpinning] = useState(false)
  const rot = useRef(0)
  const cv = useRef(null)
  const raf = useRef(null)
  const items = present.filter((s) => !removed.has(s.id))
  const names = items.map((s) => s.full_name.split(/\s+/).slice(0, 2).join(' '))

  const draw = (angle) => {
    const c = cv.current; if (!c) return
    const ctx = c.getContext('2d'), W = c.width, R = W / 2 - 8, n = items.length
    ctx.clearRect(0, 0, W, W)
    ctx.save(); ctx.translate(W / 2, W / 2); ctx.rotate(angle)
    if (!n) { ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill() }
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath()
      ctx.fillStyle = COLORS[i % COLORS.length]; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke()
      ctx.save(); ctx.rotate((a0 + a1) / 2); ctx.fillStyle = '#fff'; ctx.font = `bold ${n > 20 ? 12 : n > 12 ? 15 : 18}px sans-serif`
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(names[i], R - 12, 0); ctx.restore()
    }
    ctx.restore()
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(W / 2, W / 2, 22, 0, 7); ctx.fill(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.stroke()
    // pointer (right side)
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(W - 2, W / 2); ctx.lineTo(W - 32, W / 2 - 14); ctx.lineTo(W - 32, W / 2 + 14); ctx.closePath(); ctx.fill()
  }
  useEffect(() => { draw(rot.current) }, [items.length, removed, present])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const spin = () => {
    if (spinning || !items.length) return
    setWinner(null); setSpinning(true); sfx.whoosh()
    const n = items.length, pick = Math.floor(Math.random() * n)
    // pointer at angle 0 (right). Slice i center at (i+.5)/n*2PI + rot  => need ≡ 0 mod 2PI
    const target = -((pick + 0.5) / n) * Math.PI * 2
    const start = rot.current, turns = 5 + Math.floor(Math.random() * 3)
    let end = target - Math.PI * 2 * turns
    while (end > start) end -= Math.PI * 2
    const dur = 4200, t0 = performance.now()
    let lastSlice = -1
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3.2)
      const a = start + (end - start) * e
      rot.current = a; draw(a)
      const slice = Math.floor((((-a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * n)
      if (slice !== lastSlice) { lastSlice = slice; sfx.tick(slice) }
      if (p < 1) raf.current = requestAnimationFrame(step)
      else { setSpinning(false); setWinner(items[pick]); sfx.fanfare() }
    }
    raf.current = requestAnimationFrame(step)
  }
  const afterWin = () => { if (winner && removeWinner) setRemoved((r) => new Set([...r, winner.id])); setWinner(null) }

  return (
    <div className="text-center">
      <div className="relative inline-block max-w-full">
        <canvas ref={cv} width={420} height={420} className="max-w-full h-auto" style={{ width: 420 }} />
      </div>
      <div className="min-h-[64px] mt-2">
        {winner ? (
          <div className="fade-in"><div className="text-3xl font-bold text-brand-700">🎉 {winner.full_name}</div></div>
        ) : <div className="text-slate-400 text-sm">{items.length ? `على العجلة ${items.length} طالب${absentCount ? ` • الغائبون مستثنون (${absentCount})` : ''}` : 'لا يوجد طلاب على العجلة'}</div>}
      </div>
      <label className="flex items-center justify-center gap-2 text-sm text-slate-600 my-2">
        <input type="checkbox" checked={removeWinner} onChange={(e) => setRemoveWinner(e.target.checked)} /> إزالة الفائز من العجلة (بدون تكرار)
      </label>
      <div className="flex gap-2 justify-center">
        <Btn variant="primary" size="lg" onClick={() => { afterWin(); setTimeout(spin, 0) }} disabled={spinning || !items.length}>{spinning ? '...' : '🎡 أدِر العجلة'}</Btn>
        <Btn onClick={() => { setRemoved(new Set()); setWinner(null) }} disabled={spinning}>إعادة الكل</Btn>
      </div>
    </div>
  )
}

/* ---------- per-student points (stored as participation notes, same as the student card) ---------- */
function StudentPoints({ idx, data, present }) {
  const [last, setLast] = useState(null)
  const total = useMemo(() => {
    const m = new Map()
    for (const n of data.sc_notes.values()) if (n.points) m.set(n.student_id, (m.get(n.student_id) || 0) + n.points)
    return m
  }, [data.sc_notes])
  const give = (s, p) => {
    const row = insert('sc_notes', { student_id: s.id, kind: 'participation', body: p === 1 ? 'مشاركة صفية' : `نقاط تميّز (+${p})`, points: p })
    setLast({ row, s, p }); playPoints(p)
  }
  const undo = () => { if (last) { remove('sc_notes', last.row.id); setLast(null); sfx.down() } }
  const board = [...idx.students].map((s) => ({ s, t: total.get(s.id) || 0 })).sort((a, b) => b.t - a.t).slice(0, 5)
  const groupSum = idx.groups.map((g) => ({ g, t: idx.students.filter((s) => s.group_id === g.id).reduce((a, s) => a + (total.get(s.id) || 0), 0) }))
  return (
    <div>
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 mb-3">
        <div className="font-semibold text-amber-800 mb-1">🏆 لوحة الصدارة (نقاط الطلاب)</div>
        {board.every((b) => !b.t) ? <div className="text-sm text-slate-500">لا توجد نقاط بعد. اضغط +1 / +2 / +5 بجانب الطالب.</div> : (
          <ol className="space-y-1">
            {board.filter((b) => b.t > 0).map((b, i) => (
              <li key={b.s.id} className="flex items-center gap-2 text-sm"><span className="w-6 text-center">{['🥇', '🥈', '🥉', '4', '5'][i]}</span><span className="flex-1 font-semibold">{b.s.full_name}</span><span className="font-bold text-amber-600 tabular-nums">{b.t}</span></li>
            ))}
          </ol>
        )}
        {groupSum.some((x) => x.t) && <div className="text-xs text-slate-500 mt-2">مجموع نقاط أعضاء كل مجموعة: {groupSum.map((x) => `${x.g.name} ${x.t}`).join(' • ')}</div>}
      </div>
      {last && <div className="flex items-center gap-2 text-sm bg-emerald-50 text-emerald-800 rounded-lg px-3 py-2 mb-2 fade-in"><span>+{last.p} ← {last.s.full_name}</span><div className="flex-1" /><Btn size="sm" onClick={undo}>↩ تراجع</Btn></div>}
      <div className="grid sm:grid-cols-2 gap-2">
        {present.map((s) => (
          <div key={s.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5">
            <Avatar student={s} size={30} />
            <div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{s.full_name}</div><div className="text-xs text-amber-600 font-bold tabular-nums">{total.get(s.id) || 0} نقطة</div></div>
            {[1, 2, 5].map((p) => <button key={p} onClick={() => give(s, p)} className="px-2 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 hover:bg-amber-200">+{p}</button>)}
          </div>
        ))}
      </div>
      {!present.length && <div className="text-center text-slate-400 py-6">لا يوجد طلاب</div>}
    </div>
  )
}

/* ---------- student of the day ---------- */
function Sotd({ cls, idx, present }) {
  const key = 'sc-sotd-' + cls.id
  const [sel, setSel] = useState(() => { try { const v = JSON.parse(localStorage.getItem(key)); return v && v.day === todayISO() ? v.id : null } catch { return null } })
  const [spin, setSpin] = useState(false)
  const [shown, setShown] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const s = idx.students.find((x) => x.id === sel)
  const pick = () => {
    if (!present.length || spin) return
    setSpin(true); sfx.whoosh()
    const win = present[Math.floor(Math.random() * present.length)]
    let i = 0
    const next = () => {
      i++
      if (i > 22) { setShown(null); setSpin(false); setSel(win.id); localStorage.setItem(key, JSON.stringify({ day: todayISO(), id: win.id })); sfx.fanfare(); return }
      setShown(present[Math.floor(Math.random() * present.length)]); sfx.tick(i)
      timer.current = setTimeout(next, 60 + i * 12)
    }
    next()
  }
  const cur = shown || s
  return (
    <div className="text-center">
      <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-amber-50 to-white py-8 px-4 min-h-[190px] grid place-items-center">
        {cur ? (
          <div className={spin ? '' : 'pop-in'}>
            <div className="text-4xl">{spin ? '🎲' : '🌟'}</div>
            <div className="flex justify-center my-2"><Avatar student={cur} size={spin ? 56 : 80} /></div>
            <div className="text-2xl font-bold text-amber-700">{cur.full_name}</div>
            {!spin && <div className="text-sm text-slate-500 mt-1">طالب اليوم • {new Date().toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' })}</div>}
          </div>
        ) : <div className="text-slate-400">لم يُختَر طالب اليوم بعد</div>}
      </div>
      <div className="flex gap-2 justify-center mt-3">
        <Btn variant="primary" size="lg" onClick={pick} disabled={spin || !present.length}>{s ? '🔁 اختيار آخر' : '🌟 اختر طالب اليوم'}</Btn>
        {s && <Btn onClick={() => { insert('sc_notes', { student_id: s.id, kind: 'positive', body: 'طالب اليوم 🌟', points: 5 }); playPoints(5) }}>+5 نقاط مكافأة</Btn>}
      </div>
      <div className="text-xs text-slate-400 mt-2">يُحفظ اختيار اليوم على هذا الجهاز • الغائبون مستثنون</div>
    </div>
  )
}

/* ---------- noise meter ---------- */
function Noise({ active }) {
  const [on, setOn] = useState(false)
  const [err, setErr] = useState('')
  const [level, setLevel] = useState(0)
  const [thr, setThr] = useState(() => +localStorage.getItem('sc-noise-thr') || 60)
  const [warns, setWarns] = useState(0)
  const ref = useRef({})
  const thrRef = useRef(thr)
  thrRef.current = thr
  const stop = () => {
    const r = ref.current
    cancelAnimationFrame(r.raf); r.stream?.getTracks().forEach((t) => t.stop()); r.ac?.close?.().catch(() => {})
    ref.current = {}; setOn(false); setLevel(0)
  }
  useEffect(() => { if (!active) stop() }, [active])
  useEffect(() => stop, [])
  const start = async () => {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
      const ac = new (window.AudioContext || window.webkitAudioContext)()
      const an = ac.createAnalyser(); an.fftSize = 1024
      ac.createMediaStreamSource(stream).connect(an)
      const buf = new Float32Array(an.fftSize)
      ref.current = { stream, ac }
      let over = 0, last = 0, smooth = 0
      const loop = () => {
        an.getFloatTimeDomainData(buf)
        let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
        const rms = Math.sqrt(sum / buf.length), db = 20 * Math.log10(rms || 1e-6)
        const v = Math.max(0, Math.min(100, ((db + 65) / 55) * 100))
        smooth = smooth * 0.8 + v * 0.2
        setLevel(smooth)
        const now = performance.now()
        if (smooth > thrRef.current) { over += 1 } else over = Math.max(0, over - 2)
        if (over > 45 && now - last > 4000) { last = now; over = 0; sfx.warn(); setWarns((w) => w + 1) }
        ref.current.raf = requestAnimationFrame(loop)
      }
      setOn(true); loop()
    } catch (e) { setErr('تعذّر تشغيل الميكروفون. اسمح للمتصفح باستخدام الميكروفون ثم أعد المحاولة.') }
  }
  const lv = Math.round(level), hot = level > thr
  const status = !on ? '' : level > thr ? '🔴 الصوت مرتفع!' : level > thr * 0.7 ? '🟡 انتبهوا، يعلو الصوت' : '🟢 هادئ'
  return (
    <div className="text-center">
      <div className="relative h-14 rounded-2xl bg-slate-100 overflow-hidden border border-slate-200">
        <div className="absolute inset-y-0 right-0 transition-[width] duration-100" style={{ width: lv + '%', background: hot ? '#ef4444' : level > thr * 0.7 ? '#eab308' : '#22c55e' }} />
        <div className="absolute inset-y-0 w-0.5 bg-slate-700" style={{ right: thr + '%' }} title="حدّ التنبيه" />
        <div className="absolute inset-0 grid place-items-center font-bold text-slate-800 text-lg">{on ? status : 'الميكروفون متوقف'}</div>
      </div>
      <div className="flex items-center gap-3 mt-4 text-sm text-slate-600">
        <span className="whitespace-nowrap">حدّ التنبيه</span>
        <input type="range" min="20" max="95" value={thr} onChange={(e) => { setThr(+e.target.value); localStorage.setItem('sc-noise-thr', e.target.value) }} className="flex-1" />
        <span className="tabular-nums w-8">{thr}</span>
      </div>
      <div className="text-xs text-slate-400 mt-1">إذا بقي الصوت فوق الحدّ نحو ثانيتين يصدر تنبيه صوتي (يحتاج الصوت غير مكتوم). مرات التنبيه: <b>{warns}</b></div>
      {err && <div className="text-sm text-rose-600 mt-2">{err}</div>}
      <div className="flex gap-2 justify-center mt-4">
        {!on ? <Btn variant="primary" size="lg" onClick={start}>🎙️ تشغيل العداد</Btn> : <Btn size="lg" onClick={stop}>⏹ إيقاف</Btn>}
        <Btn onClick={() => setWarns(0)}>تصفير التنبيهات</Btn>
      </div>
      <div className="text-xs text-slate-400 mt-3">الصوت يُحلَّل على الجهاز فقط ولا يُسجَّل ولا يُرسَل.</div>
    </div>
  )
}

/* ---------- quiet light ---------- */
const LIGHTS = {
  green: { c: '#16a34a', e: '🟢', t: 'اعملوا بصوت منخفض' },
  yellow: { c: '#eab308', e: '🟡', t: 'همس فقط' },
  red: { c: '#dc2626', e: '🔴', t: 'هدوء تام 🤫' },
}
function Quiet({ onShow }) {
  return (
    <div className="text-center">
      <div className="text-sm text-slate-500 mb-3">اختر الإشارة لتظهر بملء الشاشة (تُعرض على السبورة) مع صوت تنبيه.</div>
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(LIGHTS).map(([k, l]) => (
          <button key={k} onClick={() => onShow(k)} className="rounded-2xl py-6 text-white font-bold shadow-md hover:scale-[1.02] transition" style={{ background: l.c }}>
            <div className="text-4xl mb-1">{l.e}</div><div className="text-sm">{l.t}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
function QuietOverlay({ level, setLevel, onClose }) {
  const l = LIGHTS[level]
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center text-white text-center fade-in" style={{ background: l.c }}>
      <div>
        <div className="text-[120px] leading-none">{l.e}</div>
        <div className="text-5xl font-bold mt-4">{l.t}</div>
        <div className="flex gap-3 justify-center mt-10">
          {Object.entries(LIGHTS).map(([k, x]) => <button key={k} onClick={() => setLevel(k)} className={`w-14 h-14 rounded-full text-2xl bg-white/25 ${k === level ? 'ring-4 ring-white' : ''}`}>{x.e}</button>)}
        </div>
        <button onClick={onClose} className="mt-8 px-6 py-2 rounded-full bg-white/25 hover:bg-white/40">✕ إغلاق</button>
      </div>
    </div>
  )
}

/* ---------- quick poll (teacher taps votes) ---------- */
const PRESETS = [
  ['👍 / 👎', ['👍 موافق', '👎 غير موافق']],
  ['صح / خطأ', ['✅ صح', '❌ خطأ']],
  ['أ ب ج د', ['أ', 'ب', 'ج', 'د']],
  ['هل فهمتم؟', ['😀 فهمت', '🤔 أحتاج شرحًا', '😕 لم أفهم']],
]
function Poll() {
  const [q, setQ] = useState('')
  const [opts, setOpts] = useState(PRESETS[2][1])
  const [votes, setVotes] = useState(() => PRESETS[2][1].map(() => 0))
  const total = votes.reduce((a, b) => a + b, 0)
  const preset = (o) => { setOpts(o); setVotes(o.map(() => 0)) }
  const vote = (i, d) => { setVotes((v) => v.map((x, j) => (j === i ? Math.max(0, x + d) : x))); d > 0 ? sfx.pop(i) : sfx.down() }
  const max = Math.max(...votes)
  return (
    <div>
      <input className={inputCls + ' mb-2'} placeholder="السؤال (اختياري)" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="flex gap-1.5 flex-wrap mb-3">{PRESETS.map(([l, o]) => <button key={l} onClick={() => preset(o)} className="px-2.5 py-1 rounded-full text-xs border border-slate-200 hover:bg-slate-50">{l}</button>)}</div>
      {q && <div className="text-lg font-bold text-center mb-3">{q}</div>}
      <div className="space-y-2">
        {opts.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <button onClick={() => vote(i, 1)} className="w-28 sm:w-36 shrink-0 py-3 rounded-xl bg-brand-600 text-white font-bold text-sm hover:bg-brand-700 active:scale-95 transition">{o}</button>
            <div className="flex-1 h-10 rounded-xl bg-slate-100 overflow-hidden relative">
              <div className="h-full rounded-xl transition-all" style={{ width: total ? (votes[i] / total) * 100 + '%' : '0%', background: votes[i] === max && max > 0 ? '#f59e0b' : COLORS[i % COLORS.length] }} />
              <div className="absolute inset-0 flex items-center justify-between px-3 text-sm font-bold text-slate-700"><span>{votes[i]}</span><span>{total ? Math.round((votes[i] / total) * 100) + '%' : ''}</span></div>
            </div>
            <button onClick={() => vote(i, -1)} className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200" title="تراجع صوت">−</button>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between mt-3 text-sm text-slate-500"><span>إجمالي الأصوات: <b>{total}</b></span><Btn size="sm" onClick={() => setVotes(opts.map(() => 0))}>تصفير</Btn></div>
    </div>
  )
}
