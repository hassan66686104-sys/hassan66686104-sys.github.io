import { useState, useEffect, useRef, useMemo } from 'react'
import { undo, toast } from '../lib/store'
import { saveGrade } from '../views/StudentDrawer'
import { fmt, dn } from '../lib/utils'

const splitCat = (n) => { const i = String(n || '').indexOf('‖'); return i < 0 ? ['', n] : [n.slice(0, i).trim(), n.slice(i + 1).trim()] }

// ---- Arabic text helpers ----
const AR_DIG = '٠١٢٣٤٥٦٧٨٩'
export const norm = (s) => String(s || '')
  .replace(/[٠-٩]/g, (d) => String(AR_DIG.indexOf(d)))
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و')
  .replace(/[^\p{L}\p{N}.\s]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase()
const strip = (w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w)
const toks = (s) => norm(s).split(' ').filter(Boolean).map(strip)
const lev = (a, b) => {
  if (a === b) return 0
  const m = a.length, n = b.length
  if (!m || !n) return Math.max(m, n)
  let p = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c }
  return p[n]
}
// does spoken word u match name word w (tolerant to small speech errors)
const near = (u, w) => {
  if (u === w) return 1
  if (u.length >= 3 && w.length >= 3 && (w.startsWith(u) || u.startsWith(w)) && Math.min(u.length, w.length) >= 3) return 0.9
  const d = lev(u, w), L = Math.max(u.length, w.length)
  if (L >= 7 && d <= 2) return 0.7
  if (L >= 4 && d <= 1) return 0.75
  return 0
}
// average closeness of every spoken word to the best name word; 0 if any spoken word has no match
const cover = (spoken, nameToks) => {
  if (!spoken.length || !nameToks.length) return 0
  let sum = 0
  const used = new Set()
  for (const u of spoken) {
    let best = 0, bi = -1
    nameToks.forEach((w, i) => { if (used.has(i)) return; const v = near(u, w); if (v > best) { best = v; bi = i } })
    if (!best) return 0
    used.add(bi); sum += best
  }
  return sum / spoken.length
}

// ---- numbers ----
const ONES = { صفر: 0, زيرو: 0, واحد: 1, واحده: 1, اثنين: 2, اثنان: 2, اتنين: 2, ثنتين: 2, ثلاثه: 3, ثلاث: 3, تلاته: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, ثمانيه: 8, ثماني: 8, تمانيه: 8, ثمان: 8, تسعه: 9, تسع: 9, عشره: 10, عشر: 10, احد: 1, احدعشر: 11, اثنعشر: 12, اثناعشر: 12 }
const TENS = { عشرين: 20, عشرون: 20, ثلاثين: 30, ثلاثون: 30, اربعين: 40, اربعون: 40, خمسين: 50, خمسون: 50, ستين: 60, ستون: 60, سبعين: 70, سبعون: 70, ثمانين: 80, ثمانون: 80, تسعين: 90, تسعون: 90, مئه: 100, ميه: 100, مائه: 100, مايه: 100 }
const TEENS = { 'احد عشر': 11, 'اثنا عشر': 12, 'اثني عشر': 12, 'اثنى عشر': 12, 'ثلاثه عشر': 13, 'اربعه عشر': 14, 'خمسه عشر': 15, 'سته عشر': 16, 'سبعه عشر': 17, 'ثمانيه عشر': 18, 'تسعه عشر': 19 }
export function parseScore(text) {
  let t = norm(text)
  const m = t.match(/(\d+)(?:[.,](\d+))?/)
  if (m) {
    let v = Number(m[1] + (m[2] ? '.' + m[2] : ''))
    if (/(^|\s)(و?نص|و?نصف)(\s|$)/.test(t.replace(m[0], ''))) v += 0.5
    return v
  }
  for (const [k, n] of Object.entries(TEENS)) t = t.replace(new RegExp('\\b' + k + '\\b'), ' ' + n + ' ')
  const parts = t.split(' ').map((w) => w.replace(/^و(?=.{3,})/, ''))
  let total = 0, found = false
  for (const w of parts) {
    const s = strip(w)
    if (/^\d+$/.test(w)) { total += Number(w); found = true }
    else if (s in TENS) { total += TENS[s]; found = true }
    else if (w in TENS) { total += TENS[w]; found = true }
    else if (w in ONES) { total += ONES[w]; found = true }
    else if (s in ONES) { total += ONES[s]; found = true }
    else if (w === 'نص' || w === 'نصف' || w === 'ونص' || w === 'ونصف') { total += 0.5; found = true }
    else if (w === 'ربع') { total += 0.25; found = true }
  }
  return found ? total : null
}
const ORD = { اول: '1', اولي: '1', الاول: '1', ثاني: '2', الثاني: '2', ثانيه: '2', ثالث: '3', الثالث: '3', رابع: '4', الرابع: '4', خامس: '5', الخامس: '5' }

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

export default function VoiceGrade({ cols, students, scoreOf }) {
  const [open, setOpen] = useState(false)
  const [col, setCol] = useState(null)
  const [stu, setStu] = useState(null)
  const [step, setStep] = useState('col')
  const [heard, setHeard] = useState('')
  const [live, setLive] = useState(false)
  const [msg, setMsg] = useState('')
  const [cands, setCands] = useState(null) // {kind, list}
  const [pending, setPending] = useState(null) // score waiting to be entered
  const [done, setDone] = useState(null)
  const [typed, setTyped] = useState('')
  const recRef = useRef(null)
  const wantRef = useRef(false)
  const st = useRef({})
  st.current = { col, stu, step, cands, pending }

  const colInfo = useMemo(() => cols.map((c) => { const [cat, nm] = splitCat(c.name); return { c, nm, cat, t: toks(nm + ' ' + cat), tn: toks(nm).map((w) => ORD[w] || w) } }), [cols])
  const stuInfo = useMemo(() => students.map((s) => ({ s, t: toks(s.full_name) })), [students])

  const findCol = (text) => {
    const u = toks(text).map((w) => ORD[w] || (w in ONES ? String(ONES[w]) : w))
    if (!u.length) return []
    const sc = colInfo.map((x) => ({ x, v: Math.max(cover(u, x.tn.length ? x.tn : x.t), cover(u, x.t) * 0.95) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v)
    if (!sc.length) return []
    const top = sc[0].v
    return sc.filter((r) => r.v >= top - 0.05).map((r) => r.x.c)
  }
  const findStu = (text) => {
    const u = toks(text)
    if (!u.length) return []
    const sc = stuInfo.map((x) => ({ x, v: cover(u, x.t) })).filter((r) => r.v > 0).sort((a, b) => b.v - a.v)
    if (!sc.length) return []
    const top = sc[0].v
    return sc.filter((r) => r.v >= top - 0.05).map((r) => r.x.s)
  }

  const pickCol = (c) => { setCol(c); setStep('stu'); setCands(null); setPending(null); setMsg('') }
  const pickStu = (s) => { setStu(s); setStep('score'); setCands(null); setPending(null); setMsg('') }
  const enter = (value, c = st.current.col, s = st.current.stu) => {
    if (!c || !s) return
    const prev = scoreOf(s.id, c.id)
    saveGrade(c, s.id, String(value), prev)
    setDone({ c, s, value, at: Date.now() })
    setPending(null); setStu(null); setStep('stu'); setHeard(''); setMsg('')
  }
  // pending score: show what was understood, then enter it
  useEffect(() => {
    if (!pending) return
    const tm = setTimeout(() => enter(pending.value, pending.c, pending.s), 1400)
    return () => clearTimeout(tm)
  }, [pending])
  useEffect(() => { if (!done) return; const tm = setTimeout(() => setDone(null), 7000); return () => clearTimeout(tm) }, [done])

  const handle = (raw) => {
    const text = String(raw || '').trim()
    if (!text) return
    setHeard(text)
    const S = st.current
    if (/^(الغاء|الغي|إلغاء|الغ|تراجع|لا)$/.test(text) && S.pending) { setPending(null); setMsg('تم الإلغاء'); return }
    if (/^(اغلاق|اقفل|خلاص|انتهى|انتهيت|وقف)$/.test(norm(text))) { close(); return }
    // choosing among candidates by number
    if (S.cands) {
      const n = parseScore(text)
      if (n && n >= 1 && n <= S.cands.list.length) { const it = S.cands.list[n - 1]; S.cands.kind === 'col' ? pickCol(it) : pickStu(it); return }
    }
    const tryCol = () => { const r = findCol(text); if (r.length === 1) { pickCol(r[0]); return true } if (r.length > 1) { setCands({ kind: 'col', list: r }); setMsg('أكثر من عمود، قل رقمه أو اضغطه'); return true } return false }
    const tryStu = () => { const r = findStu(text); if (r.length === 1) { pickStu(r[0]); return true } if (r.length > 1) { setCands({ kind: 'stu', list: r.slice(0, 8) }); setMsg('أكثر من طالب، قل الاسم الكامل أو رقمه أو اضغطه'); return true } return false }
    const tryScore = () => {
      const v = parseScore(text)
      if (v == null) return false
      const c = S.col, s = S.stu
      if (!c || !s) return false
      if (v > Number(c.max_score)) { setMsg(`الدرجة ${fmt(v)} أكبر من الحد الأعلى ${fmt(c.max_score)}، أعدها`); return true }
      setPending({ value: v, c, s }); setMsg(''); return true
    }
    let ok = false
    if (S.step === 'col') ok = tryCol() || false
    else if (S.step === 'stu') ok = tryStu() || tryCol() // in student step a column name switches the column
    else ok = tryScore() || tryStu() || tryCol()
    if (!ok) setMsg('ما فهمت «' + text + '»، حاول مرة ثانية')
  }
  const handleRef = useRef(handle); handleRef.current = handle

  // ---- speech recognition ----
  const stopRec = () => { wantRef.current = false; try { recRef.current?.abort() } catch {} setLive(false) }
  const startRec = () => {
    if (!SR) { setMsg('المتصفح ما يدعم التعرف على الصوت. اكتب في الخانة أو استخدم ميكروفون لوحة المفاتيح'); return }
    try { recRef.current?.abort() } catch {}
    const r = new SR()
    r.lang = 'ar-SA'; r.continuous = false; r.interimResults = true; r.maxAlternatives = 3
    r.onresult = (e) => {
      const res = e.results[e.results.length - 1]
      if (!res.isFinal) { setHeard(res[0].transcript); return }
      // try alternatives, take the first that parses to something meaningful
      const alts = [...res].map((a) => a.transcript)
      handleRef.current(alts[0])
    }
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { wantRef.current = false; setLive(false); setMsg('اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح') } }
    r.onend = () => { if (wantRef.current) { setTimeout(() => { if (wantRef.current) { try { r.start() } catch {} } }, 250) } else setLive(false) }
    wantRef.current = true
    try { r.start(); recRef.current = r; setLive(true); setMsg('') } catch { setLive(false) }
  }
  const close = () => { stopRec(); setOpen(false); setCol(null); setStu(null); setStep('col'); setCands(null); setPending(null); setHeard(''); setMsg('') }
  useEffect(() => () => { wantRef.current = false; try { recRef.current?.abort() } catch {} }, [])

  // ---- highlighting of the grades table ----
  const hl = open && (col || stu)
  const css = hl ? `
${col ? `th[data-col="${col.id}"]{outline:3px solid #ffd60a !important;outline-offset:-3px;box-shadow:inset 0 0 0 999px rgba(255,214,10,.25)}
td[data-col="${col.id}"]{background-image:linear-gradient(rgba(255,214,10,.28),rgba(255,214,10,.28)) !important}` : ''}
${stu ? `tr[data-stu="${stu.id}"] td{background-image:linear-gradient(rgba(255,214,10,.45),rgba(255,214,10,.45)) !important}` : ''}
${col && stu ? `tr[data-stu="${stu.id}"] td[data-col="${col.id}"]{outline:3px solid #f97316;outline-offset:-3px;background-image:linear-gradient(rgba(249,115,22,.4),rgba(249,115,22,.4)) !important}` : ''}` : ''
  useEffect(() => {
    if (!open) return
    const q = (sel) => document.querySelector(sel)
    const el = stu && col ? q(`tr[data-stu="${stu.id}"] td[data-col="${col.id}"]`) : stu ? q(`tr[data-stu="${stu.id}"]`) : col ? q(`th[data-col="${col.id}"]`) : null
    try { el?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }) } catch {}
  }, [col?.id, stu?.id, open])

  const Chip = ({ n, label, val, on }) => (
    <div className="flex-1 min-w-0 rounded-xl px-2 py-1.5 text-center" style={{ background: val ? '#fff' : 'rgba(255,255,255,.18)', color: val ? '#123c73' : '#fff', outline: on ? '3px solid #ffd60a' : 'none' }}>
      <div className="text-[10px] font-bold opacity-80">{n}. {label}</div>
      <div className="text-sm font-black truncate">{val || '—'}</div>
    </div>
  )

  const pend = pending
  return (
    <>
      <button onClick={() => { setOpen(true); setDone(null); setStep('col'); setTimeout(startRec, 50) }} aria-label="إدخال الدرجات بالصوت" title="إدخال الدرجات بالصوت" className="pressable shrink-0 h-9 w-9 rounded-full grid place-items-center" style={{ background: open ? '#f97316' : '#1f6fc5', color: '#fff' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
      </button>
      {open && <style>{css}</style>}
      {open && (
        <div data-no-i18n className="fixed left-2 right-2 z-[60] rounded-2xl p-2.5 no-print" style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 10px)', background: 'linear-gradient(#1f6fc5,#16529a)', color: '#fff', boxShadow: '0 10px 30px rgba(0,0,0,.45)', direction: 'rtl' }}>
          <div className="flex items-center gap-2 mb-2">
            <button onClick={live ? stopRec : startRec} aria-label="ميكروفون" className="pressable shrink-0 h-10 w-10 rounded-full grid place-items-center" style={{ background: live ? '#ef4444' : '#fff', color: live ? '#fff' : '#1f6fc5', animation: live ? 'pulse 1.2s infinite' : 'none' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
            </button>
            <div className="flex-1 min-w-0 text-xs font-bold">{step === 'col' ? 'قل اسم العمود' : step === 'stu' ? 'قل اسم الطالب' : 'قل الدرجة'}<div className="text-[11px] font-semibold opacity-90 truncate">{heard ? '«' + heard + '»' : live ? 'أسمعك...' : 'اضغط الميكروفون'}</div></div>
            <button onClick={close} aria-label="إغلاق" className="pressable shrink-0 h-8 w-8 rounded-full grid place-items-center text-lg font-black" style={{ background: 'rgba(255,255,255,.2)' }}>✕</button>
          </div>
          <div className="flex gap-1.5">
            <Chip n="1" label="العمود" val={col ? splitCat(col.name)[1] : ''} on={step === 'col'} />
            <Chip n="2" label="الطالب" val={stu ? dn(stu.full_name) : ''} on={step === 'stu'} />
            <Chip n="3" label="الدرجة" val={pend ? fmt(pend.value) + ' / ' + fmt(pend.c.max_score) : ''} on={step === 'score'} />
          </div>
          {cands && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {cands.list.map((it, i) => <button key={it.id} onClick={() => (cands.kind === 'col' ? pickCol(it) : pickStu(it))} className="pressable rounded-full px-2.5 py-1 text-xs font-extrabold" style={{ background: '#fff', color: '#123c73' }}>{i + 1}. {cands.kind === 'col' ? splitCat(it.name)[1] : dn(it.full_name)}</button>)}
            </div>
          )}
          {pend && <div className="mt-2 flex items-center gap-2 text-sm font-extrabold"><span className="flex-1">سأدخل {fmt(pend.value)} لـ {dn(pend.s.full_name)}...</span><button onClick={() => setPending(null)} className="pressable rounded-full px-3 py-1 text-xs font-black" style={{ background: '#fff', color: '#c0392b' }}>إلغاء</button></div>}
          {done && !pend && (
            <div className="mt-2 flex items-center gap-2 text-sm font-extrabold" style={{ color: '#b9f6ca' }}>
              <span className="flex-1 truncate">✓ تم: {fmt(done.value)} لـ {dn(done.s.full_name)} في {splitCat(done.c.name)[1]}</span>
              <button onClick={() => { undo(); setDone(null); toast('تم التراجع', 'success') }} className="pressable rounded-full px-3 py-1 text-xs font-black" style={{ background: '#fff', color: '#123c73' }}>تراجع</button>
            </div>
          )}
          {msg && <div className="mt-2 text-xs font-bold" style={{ color: '#ffe082' }}>{msg}</div>}
          <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); const v = typed; setTyped(''); handle(v) }}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="أو اكتب / أملِ هنا" className="flex-1 min-w-0 rounded-xl px-3 py-1.5 text-sm" style={{ background: '#fff', color: '#123c73' }} />
            <button type="submit" className="pressable rounded-xl px-3 text-sm font-black" style={{ background: '#ffd60a', color: '#123c73' }}>تم</button>
          </form>
        </div>
      )}
    </>
  )
}
