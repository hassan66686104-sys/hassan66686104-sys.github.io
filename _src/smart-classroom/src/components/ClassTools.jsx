import { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Btn, Avatar, inputCls, Field } from './ui'
import { sfx, playPoints, speakName } from '../lib/sound'
import { todayISO, fmtDateTime, byName, dn, arN, AR_POINT } from '../lib/utils'
import { insert, remove, update, toast } from '../lib/store'
import { QBANK_CATS, loadCustomQuestions, saveCustomQuestion, deleteCustomQuestion, pickQuestion } from '../lib/qbank'

const TABS = [
  ['points', '⭐', 'نقاط الطلاب'],
  ['sotd', '🌟', 'طالب اليوم'],
  ['race', '🏁', 'سباق الأسئلة'],
  ['qbank', '📖', 'بنك الأسئلة'],
  ['gtimers', '⏱️', 'مؤقتات المجموعات'],
  ['badges', '🎖️', 'الشارات'],
  ['finale', '🏆', 'ختام الحصة'],
  ['noise', '🔊', 'عداد الضجيج'],
  ['quiet', '🚦', 'إشارة الهدوء'],
  ['poll', '📊', 'استطلاع سريع'],
]
const COLORS = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444', '#eab308', '#14b8a6', '#ec4899']

export default function ClassTools({ open, onClose, cls, idx, data }) {
  const [tab, setTab] = useState('points')
  const [light, setLight] = useState(null) // fullscreen quiet light
  const [finale, setFinale] = useState(false) // fullscreen end-of-lesson
  const absent = useMemo(() => {
    const day = todayISO(), set = new Set()
    for (const a of data.sc_attendance.values()) if (a.day === day && a.status === 'absent') set.add(a.student_id)
    return set
  }, [data, open])
  const present = useMemo(() => idx.students.filter((s) => !absent.has(s.id)), [idx.students, absent])
  if (!open && !light && !finale) return null
  return (
    <>
      <Modal open={open && !light && !finale} onClose={onClose} wide title="🧰 أدوات الصف" footer={<Btn onClick={onClose}>إغلاق</Btn>}>
        <div className="flex gap-1 overflow-x-auto scroll-thin mb-4 -mt-1">
          {TABS.map(([k, ic, l]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`px-3 py-1.5 rounded-lg text-sm whitespace-nowrap border ${tab === k ? 'bg-brand-600 text-white border-brand-600' : 'bg-white border-slate-200 text-slate-600'}`}>{ic} {l}</button>
          ))}
        </div>
        {tab === 'wheel' && <Wheel present={present} absentCount={absent.size} />}
        {tab === 'points' && <StudentPoints idx={idx} data={data} present={present} />}
        {tab === 'sotd' && <Sotd cls={cls} idx={idx} present={present} />}
        {tab === 'race' && <Race idx={idx} />}
        {tab === 'qbank' && <QBank />}
        {tab === 'gtimers' && <GroupTimers idx={idx} />}
        {tab === 'badges' && <Badges idx={idx} data={data} present={present} />}
        {tab === 'finale' && <FinaleTab idx={idx} data={data} onShow={() => setFinale(true)} />}
        {tab === 'noise' && <Noise active={open && tab === 'noise'} />}
        {tab === 'quiet' && <Quiet onShow={(l) => { setLight(l); sfx.hush() }} />}
        {tab === 'poll' && <Poll />}
      </Modal>
      {light && <QuietOverlay level={light} setLevel={(l) => { setLight(l); sfx.hush() }} onClose={() => setLight(null)} />}
      {finale && <FinaleOverlay cls={cls} idx={idx} data={data} onClose={() => setFinale(false)} />}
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
      else { setSpinning(false); setWinner(items[pick]); sfx.fanfare(); speakName(items[pick].full_name) }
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
          <div className="fade-in"><div className="text-3xl font-bold text-brand-700">🎉 {dn(winner.full_name)}</div></div>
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
              <li key={b.s.id} className="flex items-center gap-2 text-sm"><span className="w-6 text-center">{['🥇', '🥈', '🥉', '4', '5'][i]}</span><span className="flex-1 font-semibold">{dn(b.s.full_name)}</span><span className="font-bold text-amber-600 tabular-nums">{b.t}</span></li>
            ))}
          </ol>
        )}
        {groupSum.some((x) => x.t) && <div className="text-xs text-slate-500 mt-2">مجموع نقاط أعضاء كل مجموعة: {groupSum.map((x) => `${x.g.name} ${x.t}`).join(' • ')}</div>}
      </div>
      {last && <div className="flex items-center gap-2 text-sm bg-emerald-50 text-emerald-800 rounded-lg px-3 py-2 mb-2 fade-in"><span>+{last.p} ← {dn(last.s.full_name)}</span><div className="flex-1" /><Btn size="sm" onClick={undo}>↩ تراجع</Btn></div>}
      <div className="grid sm:grid-cols-2 gap-2">
        {present.map((s) => (
          <div key={s.id} className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1.5">
            <Avatar student={s} size={30} />
            <div className="flex-1 min-w-0"><div className="text-sm font-semibold truncate">{dn(s.full_name)}</div><div className="text-xs text-amber-600 font-bold tabular-nums">{arN(total.get(s.id), AR_POINT)}</div></div>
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
      if (i > 22) { setShown(null); setSpin(false); setSel(win.id); localStorage.setItem(key, JSON.stringify({ day: todayISO(), id: win.id })); sfx.fanfare(); speakName(win.full_name); return }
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
            <div className="text-2xl font-bold text-amber-700">{dn(cur.full_name)}</div>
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

/* ---------- question race between groups ---------- */
function Race({ idx }) {
  const [cat, setCat] = useState('')
  const [pts, setPts] = useState(5)
  const [secs, setSecs] = useState(30)
  const [q, setQ] = useState(null)
  const [showA, setShowA] = useState(false)
  const [left, setLeft] = useState(0)
  const [gains, setGains] = useState({}) // groupId -> points won in this race
  const [rounds, setRounds] = useState(0)
  const timer = useRef(null)
  const stopTimer = () => { clearInterval(timer.current); timer.current = null }
  useEffect(() => stopTimer, [])

  const next = () => {
    const question = pickQuestion(cat)
    if (!question) { toast('لا توجد أسئلة في هذا التصنيف', 'error'); return }
    stopTimer()
    setQ(question); setShowA(false); setLeft(secs); sfx.go()
    const t0 = Date.now()
    timer.current = setInterval(() => {
      const l = Math.max(0, secs - Math.floor((Date.now() - t0) / 1000))
      setLeft(l)
      if (l <= 5 && l > 0) sfx.tick(l)
      if (l === 0) { stopTimer(); sfx.warn() }
    }, 250)
  }
  const answer = (g) => {
    stopTimer()
    update('sc_groups', g.id, { points: (g.points || 0) + pts })
    setGains((m) => ({ ...m, [g.id]: (m[g.id] || 0) + pts }))
    setRounds((r) => r + 1)
    playPoints(pts)
    setTimeout(sfx.fanfare, Math.min(pts, 10) * 110 + 100)
    setQ(null); setShowA(false)
  }
  const nobody = () => { stopTimer(); sfx.down(); setShowA(true); setRounds((r) => r + 1) }
  const board = idx.groups.map((g) => ({ g, won: gains[g.id] || 0 })).sort((a, b) => b.won - a.won)
  const maxWon = Math.max(0, ...board.map((b) => b.won))
  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-3">
        <select className={inputCls + ' !w-auto !py-1.5 text-sm'} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">كل التصنيفات</option>
          {QBANK_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="text-sm text-slate-600 flex items-center gap-1">نقاط الإجابة <input type="number" min="1" max="50" className={inputCls + ' !w-16 !py-1 text-sm no-spin'} value={pts} onChange={(e) => setPts(Math.max(1, +e.target.value || 1))} /></label>
        <label className="text-sm text-slate-600 flex items-center gap-1">الوقت (ثانية) <input type="number" min="5" max="300" className={inputCls + ' !w-16 !py-1 text-sm no-spin'} value={secs} onChange={(e) => setSecs(Math.max(5, +e.target.value || 30))} /></label>
        <div className="flex-1" />
        <Btn variant="primary" onClick={next}>❓ سؤال جديد</Btn>
      </div>

      {q ? (
        <div className="rounded-2xl border-2 border-brand-300 bg-brand-50 p-4 text-center fade-in">
          <div className="text-xs text-slate-500 mb-1">{q.cat}{q.custom ? ' • سؤال المعلم' : ''}</div>
          <div className="text-xl font-bold text-slate-800 leading-relaxed">{q.q}</div>
          <div className="mt-3 h-3 rounded-full bg-white overflow-hidden border border-slate-200">
            <div className={`h-full transition-all duration-300 ${left <= 5 ? 'bg-rose-500' : 'bg-brand-500'}`} style={{ width: (left / secs) * 100 + '%' }} />
          </div>
          <div className={`mt-1 text-sm font-bold tabular-nums ${left <= 5 ? 'text-rose-600' : 'text-slate-500'}`}>{left} ثانية</div>
          {showA && <div className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 text-right fade-in">✅ {q.a}</div>}
          <div className="flex flex-wrap gap-2 justify-center mt-4">
            {!showA && <Btn onClick={() => setShowA(true)}>👁 إظهار الإجابة</Btn>}
            <Btn onClick={nobody}>🚫 لا أحد أجاب</Btn>
          </div>
          <div className="text-sm font-semibold text-slate-600 mt-4 mb-2">من أجاب صحيحًا؟ (+{pts})</div>
          <div className="flex flex-wrap gap-2 justify-center">
            {idx.groups.map((g) => (
              <button key={g.id} onClick={() => answer(g)} className="px-4 py-2.5 rounded-xl text-white font-bold shadow hover:scale-105 active:scale-95 transition" style={{ background: g.color }}>{g.name}</button>
            ))}
            {!idx.groups.length && <div className="text-sm text-slate-400">لا توجد مجموعات. أنشئها من صفحة المجموعات أو بتقسيمة 4×4.</div>}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 p-4">
          <div className="font-semibold text-slate-700 mb-2">🏁 نتائج السباق {rounds ? `(${rounds} أسئلة)` : ''}</div>
          {board.length ? (
            <div className="space-y-1.5">
              {board.map((b, i) => (
                <div key={b.g.id} className="flex items-center gap-2">
                  <span className="w-6 text-center">{b.won > 0 && b.won === maxWon ? '🥇' : i + 1}</span>
                  <span className="w-28 truncate font-semibold text-sm" style={{ color: b.g.color }}>{b.g.name}</span>
                  <div className="flex-1 h-6 rounded-lg bg-slate-100 overflow-hidden"><div className="h-full rounded-lg transition-all" style={{ width: maxWon ? (b.won / maxWon) * 100 + '%' : '0%', background: b.g.color }} /></div>
                  <span className="font-bold tabular-nums text-amber-600 w-10 text-left">{b.won}</span>
                </div>
              ))}
            </div>
          ) : <div className="text-sm text-slate-400 text-center py-4">أنشئ مجموعات أولًا، ثم اضغط «سؤال جديد» لتبدأ المنافسة.</div>}
          <div className="text-xs text-slate-400 mt-2">نقاط السباق تُضاف مباشرة إلى نقاط المجموعات في صفحة المجموعات.</div>
          {rounds > 0 && <Btn size="sm" className="mt-2" onClick={() => { setGains({}); setRounds(0) }}>سباق جديد من الصفر</Btn>}
        </div>
      )}
    </div>
  )
}

/* ---------- question bank ---------- */
function QBank() {
  const [cat, setCat] = useState('')
  const [q, setQ] = useState(null)
  const [showA, setShowA] = useState(false)
  const [custom, setCustom] = useState(loadCustomQuestions())
  const [addOpen, setAddOpen] = useState(false)
  const [f, setF] = useState({ cat: QBANK_CATS[0], q: '', a: '' })
  const draw = () => { const question = pickQuestion(cat); if (!question) return toast('لا توجد أسئلة', 'error'); setQ(question); setShowA(false); sfx.whoosh() }
  const save = () => {
    if (!f.q.trim() || !f.a.trim()) return
    setCustom(saveCustomQuestion({ cat: f.cat, q: f.q.trim(), a: f.a.trim() }))
    setF({ cat: f.cat, q: '', a: '' }); setAddOpen(false); sfx.chime(); toast('أُضيف سؤالك إلى البنك', 'success')
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-3">
        <select className={inputCls + ' !w-auto !py-1.5 text-sm'} value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">كل التصنيفات</option>
          {QBANK_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <Btn variant="primary" onClick={draw}>🎲 سؤال عشوائي</Btn>
        <div className="flex-1" />
        <Btn size="sm" onClick={() => setAddOpen(true)}>＋ أضف سؤالك</Btn>
      </div>
      {q ? (
        <div className="rounded-2xl border-[6px] border-slate-400 bg-white shadow-inner p-6 text-center fade-in" style={{ boxShadow: 'inset 0 0 18px #cbd5e1' }}>
          <div className="text-xs text-slate-400 mb-2">{q.cat}{q.custom ? ' • سؤال المعلم' : ''} • يُعرض على السبورة</div>
          <div className="text-2xl font-bold text-slate-800 leading-relaxed">{q.q}</div>
          {showA ? <div className="mt-4 text-lg text-emerald-700 font-semibold leading-relaxed fade-in">✅ {q.a}</div> : (
            <div className="mt-4"><Btn onClick={() => { setShowA(true); sfx.bell() }}>👁 إظهار الإجابة</Btn></div>
          )}
          <div className="mt-4"><Btn size="sm" onClick={draw}>🎲 سؤال آخر</Btn></div>
        </div>
      ) : (
        <div className="text-center text-slate-400 py-8 border border-dashed border-slate-200 rounded-2xl">اضغط «سؤال عشوائي» ليظهر السؤال بشكل كبير مناسب للعرض على السبورة.</div>
      )}
      {custom.length > 0 && (
        <div className="mt-4">
          <div className="font-semibold text-slate-700 text-sm mb-1.5">أسئلتي ({custom.length}) — تُحفظ على هذا الجهاز</div>
          <div className="max-h-44 overflow-y-auto scroll-thin space-y-1">
            {custom.map((c, i) => (
              <div key={i} className="flex items-center gap-2 text-sm bg-slate-50 rounded-lg px-2.5 py-1.5">
                <span className="text-xs text-slate-400 shrink-0">{c.cat}</span>
                <span className="flex-1 truncate">{c.q}</span>
                <button className="text-slate-400 hover:text-red-500" onClick={() => setCustom(deleteCustomQuestion(i))}>🗑</button>
              </div>
            ))}
          </div>
        </div>
      )}
      {addOpen && (
        <Modal open onClose={() => setAddOpen(false)} title="إضافة سؤال إلى بنكي" footer={<><Btn onClick={() => setAddOpen(false)}>إلغاء</Btn><Btn variant="primary" onClick={save} disabled={!f.q.trim() || !f.a.trim()}>حفظ</Btn></>}>
          <Field label="التصنيف">
            <select className={inputCls} value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })}>{QBANK_CATS.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="السؤال"><textarea className={inputCls} rows={2} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></Field>
          <Field label="الإجابة"><textarea className={inputCls} rows={3} value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} /></Field>
        </Modal>
      )}
    </div>
  )
}

/* ---------- per-group timers ---------- */
function GroupTimers({ idx }) {
  const [timers, setTimers] = useState({}) // groupId -> {dur, left, running, done}
  const tick = useRef(null)
  useEffect(() => {
    tick.current = setInterval(() => {
      setTimers((m) => {
        let changed = false
        const n = { ...m }
        for (const k of Object.keys(n)) {
          const t = n[k]
          if (!t.running) continue
          changed = true
          const left = t.left - 1
          if (left <= 0) { n[k] = { ...t, left: 0, running: false, done: true } } else n[k] = { ...t, left }
        }
        return changed ? n : m
      })
    }, 1000)
    return () => clearInterval(tick.current)
  }, [])
  const lastDone = useRef(null)
  useEffect(() => {
    const d = Object.entries(timers).find(([k, t]) => t.done && lastDone.current !== k + t.dur)
    if (d) { lastDone.current = d[0] + d[1].dur; sfx.warn(); setTimeout(sfx.bell, 700) }
  }, [timers])
  const setT = (id, patch) => setTimers((m) => ({ ...m, [id]: { dur: 300, left: 300, running: false, done: false, ...m[id], ...patch } }))
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  if (!idx.groups.length) return <div className="text-center text-slate-400 py-8">أنشئ مجموعات أولًا (من صفحة المجموعات أو بتقسيمة 4×4) ليظهر مؤقت لكل مجموعة.</div>
  return (
    <div>
      <div className="text-sm text-slate-500 mb-3">مؤقت مستقل لكل مجموعة: للنقاش أو النشاط الجماعي. يصدر تنبيهًا عند انتهاء الوقت.</div>
      <div className="grid sm:grid-cols-2 gap-3">
        {idx.groups.map((g) => {
          const t = { dur: 300, left: 300, running: false, done: false, ...timers[g.id] }
          const pct = t.dur ? (t.left / t.dur) * 100 : 0
          return (
            <div key={g.id} className={`rounded-2xl border-2 p-3 ${t.done ? 'flash-done border-rose-400 bg-rose-50' : 'border-slate-200 bg-white'}`} style={t.done ? {} : { borderColor: g.color + '55' }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full" style={{ background: g.color }} />
                <span className="font-bold text-slate-700 flex-1 truncate">{g.name}</span>
                <span className={`text-2xl font-bold tabular-nums ${t.done ? 'text-rose-600' : t.left <= 30 && t.running ? 'text-rose-500' : 'text-slate-700'}`}>{t.done ? 'انتهى!' : mmss(t.left)}</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden mb-2.5"><div className="h-full rounded-full transition-all duration-500" style={{ width: pct + '%', background: t.done ? '#dc2626' : g.color }} /></div>
              <div className="flex items-center gap-1.5">
                <input type="number" min="1" max="120" className={inputCls + ' !w-16 !py-1 text-xs no-spin'} value={Math.round(t.dur / 60)} disabled={t.running}
                  onChange={(e) => { const m = Math.max(1, +e.target.value || 1); setT(g.id, { dur: m * 60, left: m * 60, done: false }) }} title="الدقائق" />
                <span className="text-xs text-slate-400">دقيقة</span>
                <div className="flex-1" />
                {!t.running ? <Btn size="sm" variant="primary" onClick={() => { setT(g.id, { running: true, done: false }); sfx.go() }}>▶</Btn> : <Btn size="sm" onClick={() => setT(g.id, { running: false })}>⏸</Btn>}
                <Btn size="sm" onClick={() => setT(g.id, { left: t.dur, running: false, done: false })}>↺</Btn>
              </div>
            </div>
          )
        })}
      </div>
      <div className="flex gap-2 justify-center mt-3">
        <Btn size="sm" onClick={() => setTimers((m) => Object.fromEntries(Object.entries(m).map(([k, t]) => [k, { ...t, running: true, done: false }] )))}>▶ تشغيل الكل</Btn>
        <Btn size="sm" onClick={() => setTimers((m) => Object.fromEntries(Object.entries(m).map(([k, t]) => [k, { ...t, left: t.dur, running: false, done: false }])))}>↺ إعادة الكل</Btn>
      </div>
    </div>
  )
}

/* ---------- badges and rewards ---------- */
const BADGES = [
  { icon: '⭐', name: 'نجمة الأسبوع', pts: 5 },
  { icon: '📚', name: 'الأكثر التزامًا', pts: 3 },
  { icon: '🤝', name: 'الأكثر تعاونًا', pts: 3 },
  { icon: '🎯', name: 'المتميز في الدرس', pts: 4 },
  { icon: '👑', name: 'القائد المتمكن', pts: 4 },
  { icon: '🕌', name: 'الخلق الحسن', pts: 3 },
  { icon: '🚀', name: 'الأكثر تقدمًا', pts: 4 },
  { icon: '📖', name: 'حافظ الأسبوع', pts: 5 },
]
function Badges({ idx, data, present }) {
  const [badge, setBadge] = useState(null)
  const [last, setLast] = useState(null)
  const award = (s) => {
    if (!badge) return toast('اختر الشارة أولًا ثم اضغط على الطالب', 'error')
    const row = insert('sc_notes', { student_id: s.id, kind: 'positive', body: `شارة ${badge.icon} ${badge.name}`, points: badge.pts })
    setLast({ row, s, badge }); playPoints(badge.pts); setTimeout(sfx.fanfare, Math.min(badge.pts, 10) * 110 + 100)
  }
  const undo = () => { if (last) { remove('sc_notes', last.row.id); setLast(null); sfx.down() } }
  const week = useMemo(() => {
    const since = Date.now() - 7 * 864e5, out = []
    for (const n of data.sc_notes.values()) {
      if (n.kind !== 'positive' || !String(n.body || '').startsWith('شارة')) continue
      if (new Date(n.created_at).getTime() < since) continue
      const s = data.sc_students.get(n.student_id)
      if (s && idx.students.some((x) => x.id === s.id)) out.push({ n, s })
    }
    return out.sort((a, b) => b.n.created_at.localeCompare(a.n.created_at))
  }, [data.sc_notes, data.sc_students, idx.students])
  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        {BADGES.map((b) => (
          <button key={b.name} onClick={() => { setBadge(badge?.name === b.name ? null : b); sfx.pop(2) }}
            className={`rounded-xl border-2 p-2.5 text-center transition ${badge?.name === b.name ? 'border-amber-400 bg-amber-50 scale-105 shadow' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
            <div className="text-2xl">{b.icon}</div>
            <div className="text-xs font-bold text-slate-700 mt-0.5">{b.name}</div>
            <div className="text-[10px] text-amber-600 font-bold">+{b.pts} نقاط</div>
          </button>
        ))}
      </div>
      {last && <div className="flex items-center gap-2 text-sm bg-emerald-50 text-emerald-800 rounded-lg px-3 py-2 mb-2 fade-in"><span>{last.badge.icon} {last.badge.name} ← {dn(last.s.full_name)}</span><div className="flex-1" /><Btn size="sm" onClick={undo}>↩ تراجع</Btn></div>}
      <div className="text-sm font-semibold text-slate-600 mb-1.5">{badge ? <>اضغط على الطالب لمنحه «{badge.icon} {badge.name}»:</> : 'اختر شارة من الأعلى ثم اضغط على الطالب:'}</div>
      <div className="flex flex-wrap gap-1.5 max-h-52 overflow-y-auto scroll-thin">
        {[...present].sort(byName).map((s) => (
          <button key={s.id} onClick={() => award(s)} className={`flex items-center gap-1.5 rounded-full pl-3 pr-1 py-1 text-sm border transition ${badge ? 'border-amber-300 bg-amber-50 hover:bg-amber-100' : 'border-slate-200 bg-slate-50'}`}>
            <Avatar student={s} size={26} />{dn(s.full_name)}
          </button>
        ))}
        {!present.length && <div className="text-sm text-slate-400 py-3">لا يوجد طلاب حاضرون</div>}
      </div>
      {week.length > 0 && (
        <div className="mt-4">
          <div className="font-semibold text-slate-700 text-sm mb-1.5">🗓 شارات هذا الأسبوع ({week.length})</div>
          <div className="max-h-44 overflow-y-auto scroll-thin space-y-1">
            {week.map(({ n, s }) => (
              <div key={n.id} className="flex items-center gap-2 text-sm bg-slate-50 rounded-lg px-2.5 py-1.5">
                <Avatar student={s} size={24} /><span className="font-semibold flex-1 truncate">{dn(s.full_name)}</span>
                <span>{n.body.replace('شارة ', '')}</span>
                <span className="text-[11px] text-slate-400">{fmtDateTime(n.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="text-xs text-slate-400 mt-3">الشارة تُسجَّل في ملف الطالب كملاحظة إيجابية مع نقاطها وتظهر في التقارير.</div>
    </div>
  )
}

/* ---------- end-of-lesson finale ---------- */
function FinaleTab({ idx, data, onShow }) {
  const total = useMemo(() => {
    const m = new Map()
    for (const n of data.sc_notes.values()) if (n.points) m.set(n.student_id, (m.get(n.student_id) || 0) + n.points)
    return m
  }, [data.sc_notes])
  const top = [...idx.students].map((s) => ({ s, t: total.get(s.id) || 0 })).sort((a, b) => b.t - a.t).slice(0, 5)
  const board = [...idx.groups].sort((a, b) => (b.points || 0) - (a.points || 0))
  return (
    <div className="text-center">
      <div className="text-sm text-slate-500 mb-3">عرض ختامي بملء الشاشة (للسبورة): ترتيب المجموعات ونقاطها، والمجموعة الفائزة، وأفضل الطلاب، مع أصوات احتفالية.</div>
      <div className="grid sm:grid-cols-2 gap-3 text-right mb-4">
        <div className="rounded-xl border border-slate-200 p-3">
          <div className="font-bold text-slate-700 text-sm mb-2">👥 المجموعات</div>
          {board.map((g, i) => <div key={g.id} className="flex items-center gap-2 text-sm py-0.5"><span>{['🥇', '🥈', '🥉'][i] || i + 1}</span><span className="flex-1 font-semibold" style={{ color: g.color }}>{g.name}</span><span className="font-bold text-amber-600 tabular-nums">{g.points || 0}</span></div>)}
          {!board.length && <div className="text-xs text-slate-400">لا توجد مجموعات</div>}
        </div>
        <div className="rounded-xl border border-slate-200 p-3">
          <div className="font-bold text-slate-700 text-sm mb-2">🌟 أفضل الطلاب (نقاط)</div>
          {top.filter((x) => x.t > 0).map((x, i) => <div key={x.s.id} className="flex items-center gap-2 text-sm py-0.5"><span>{['🥇', '🥈', '🥉'][i] || i + 1}</span><span className="flex-1 font-semibold truncate">{dn(x.s.full_name)}</span><span className="font-bold text-amber-600 tabular-nums">{x.t}</span></div>)}
          {!top.some((x) => x.t > 0) && <div className="text-xs text-slate-400">لا توجد نقاط طلاب بعد</div>}
        </div>
      </div>
      <Btn variant="primary" size="lg" onClick={() => { onShow(); setTimeout(sfx.fanfare, 350); setTimeout(sfx.chime, 900) }}>🏆 عرض ختام الحصة</Btn>
      <div>
        <Btn size="sm" className="mt-3" onClick={() => { if (confirm('تصفير نقاط كل المجموعات لحصة جديدة؟')) { idx.groups.forEach((g) => g.points && update('sc_groups', g.id, { points: 0 })); sfx.down() } }}>🔄 تصفير نقاط المجموعات</Btn>
      </div>
    </div>
  )
}

const CONFETTI = ['🎉', '⭐', '🎊', '✨', '🏅', '🟡', '🔵', '🟢']
function FinaleOverlay({ cls, idx, data, onClose }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  const total = useMemo(() => {
    const m = new Map()
    for (const n of data.sc_notes.values()) if (n.points) m.set(n.student_id, (m.get(n.student_id) || 0) + n.points)
    return m
  }, [data.sc_notes])
  const top = [...idx.students].map((s) => ({ s, t: total.get(s.id) || 0 })).filter((x) => x.t > 0).sort((a, b) => b.t - a.t).slice(0, 5)
  const board = [...idx.groups].sort((a, b) => (b.points || 0) - (a.points || 0))
  const winner = board[0]
  const pieces = useMemo(() => Array.from({ length: 40 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 2.5, dur: 3 + Math.random() * 3, size: 18 + Math.random() * 22, ch: CONFETTI[i % CONFETTI.length],
  })), [])
  return (
    <div className="fixed inset-0 z-[60] overflow-hidden text-white text-center fade-in" style={{ background: 'linear-gradient(160deg,#124e8c,#286c67 55%,#124e8c)' }}>
      {pieces.map((p, i) => <span key={i} className="confetti" style={{ left: p.left + '%', animationDelay: p.delay + 's', animationDuration: p.dur + 's', fontSize: p.size }}>{p.ch}</span>)}
      <div className="relative h-full flex flex-col items-center justify-center gap-4 px-6">
        <div className="text-amber-300 font-bold tracking-wide">🏁 ختام حصة {cls.name}</div>
        {winner && (winner.points || 0) > 0 ? (
          <div className="pop-in">
            <div className="text-7xl">🏆</div>
            <div className="text-5xl font-extrabold mt-2" style={{ color: '#fde68a' }}>{winner.name}</div>
            <div className="text-xl mt-1 text-amber-100">المجموعة الفائزة • {arN(winner.points, AR_POINT)}</div>
            <div className="text-sm mt-2 text-brand-100">{idx.students.filter((s) => s.group_id === winner.id).map((s) => s.full_name.split(' ')[0]).join(' • ')}</div>
          </div>
        ) : <div className="text-3xl font-bold">لا توجد نقاط مجموعات اليوم</div>}
        <div className="grid sm:grid-cols-2 gap-4 w-full max-w-3xl mt-4">
          <div className="rounded-2xl bg-white/10 backdrop-blur p-4">
            <div className="font-bold mb-2 text-amber-200">👥 ترتيب المجموعات</div>
            {board.map((g, i) => (
              <div key={g.id} className="flex items-center gap-2 py-1 text-lg">
                <span className="w-8">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
                <span className="flex-1 text-right font-bold">{g.name}</span>
                <span className="font-extrabold tabular-nums text-amber-300">{g.points || 0}</span>
              </div>
            ))}
            {!board.length && <div className="text-brand-100 text-sm">لا توجد مجموعات</div>}
          </div>
          <div className="rounded-2xl bg-white/10 backdrop-blur p-4">
            <div className="font-bold mb-2 text-amber-200">🌟 نجوم الحصة</div>
            {top.map((x, i) => (
              <div key={x.s.id} className="flex items-center gap-2 py-1 text-lg">
                <span className="w-8">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
                <span className="flex-1 text-right font-bold truncate">{dn(x.s.full_name)}</span>
                <span className="font-extrabold tabular-nums text-amber-300">{x.t}</span>
              </div>
            ))}
            {!top.length && <div className="text-brand-100 text-sm">لا توجد نقاط طلاب بعد</div>}
          </div>
        </div>
        <button onClick={onClose} className="mt-4 px-8 py-2.5 rounded-full bg-white/20 hover:bg-white/30 font-bold">✕ إغلاق</button>
      </div>
    </div>
  )
}
