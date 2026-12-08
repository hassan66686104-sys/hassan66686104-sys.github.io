// Roulettes: custom wheels, dice, play 1 / play 2 wheels, edit, options (hide slice, restore, history, auto-hide).
import { Icon } from '../components/Icon'
import { createPortal } from 'react-dom'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import Stage from '../components/Stage'
import WheelSettings from '../components/WheelSettings'
import { Modal } from '../components/ui'
import { usePrefs, PALETTES, tr } from '../lib/prefs'
import { sfx, isMuted, speakName } from '../lib/sound'

const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const uid = () => 'r' + Math.random().toString(36).slice(2, 9)
const dice = (n) => ({ id: 'dice' + n, builtin: true, name: n === 6 ? 'نرد 6 أوجه' : 'نرد 8 أوجه', slices: Array.from({ length: n }, (_, i) => String(i + 1)) })

function useRoulettes() {
  const [list, setList] = useState(() => lsGet('sc-roulettes', []))
  const save = (l) => { setList(l); localStorage.setItem('sc-roulettes', JSON.stringify(l)) }
  return [list, save]
}

const Wheel = forwardRef(function Wheel({ slices, palette, slow, snd, onWin, size }, ref) {
  const cv = useRef(null), rot = useRef(0), raf = useRef(0), busy = useRef(false)
  const [cur, setCur] = useState(null)
  const sl = useRef(slices); sl.current = slices
  const draw = () => {
    const c = cv.current; if (!c) return
    const ctx = c.getContext('2d'), W = c.width, cx = W / 2, R = cx - 14, n = Math.max(1, sl.current.length)
    ctx.clearRect(0, 0, W, W)
    ctx.beginPath(); ctx.arc(cx, cx, R + 12, 0, 7); ctx.fillStyle = '#666'; ctx.fill()
    if (!sl.current.length) { ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(cx, cx, R, 0, 7); ctx.fill(); return }
    const a0 = (2 * Math.PI) / n
    sl.current.forEach((x, i) => {
      const a = rot.current + i * a0 - Math.PI / 2 - a0 / 2
      ctx.beginPath(); ctx.moveTo(cx, cx); ctx.arc(cx, cx, R, a, a + a0); ctx.closePath()
      ctx.fillStyle = palette[x.i % palette.length]; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke()
      ctx.save(); ctx.translate(cx, cx); ctx.rotate(a + a0 / 2)
      const flip = Math.cos(a + a0 / 2) < 0
      ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 3
      ctx.font = `bold ${Math.max(12, Math.min(30, R * a0 * 0.4))}px Cairo,sans-serif`
      let t = x.t; while (ctx.measureText(t).width > R * 0.72 && t.length > 2) t = t.slice(0, -1)
      const tt = t === x.t ? t : t + '…'
      if (flip) { ctx.rotate(Math.PI); ctx.textAlign = 'left'; ctx.fillText(tt, -(R - 20), 0) } else ctx.fillText(tt, R - 20, 0)
      ctx.restore()
    })
    const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, 40); g.addColorStop(0, '#f4f4f4'); g.addColorStop(1, '#8a8f95')
    ctx.beginPath(); ctx.arc(cx, cx, 38, 0, 7); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#555'; ctx.lineWidth = 3; ctx.stroke()
  }
  useEffect(draw, [slices, palette])
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const index = () => { const n = sl.current.length; const a0 = (2 * Math.PI) / n; return ((Math.round(-rot.current / a0) % n) + n) % n }
  const spin = () => {
    if (busy.current || !sl.current.length) return
    busy.current = true
    const n = sl.current.length, a0 = (2 * Math.PI) / n, pick = Math.floor(Math.random() * n)
    const from = rot.current; let end = -(pick * a0) - Math.ceil(5 + Math.random() * 3) * 2 * Math.PI
    while (end > from) end -= 2 * Math.PI
    const dur = slow ? 7200 : 4200, p4 = slow ? 4 : 3, t0 = performance.now(); let last = -1
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur)
      rot.current = from + (end - from) * (1 - Math.pow(1 - p, p4)); draw()
      const k = Math.floor((-rot.current + a0 / 2) / a0); if (k !== last) { last = k; if (snd) sfx.tick(k) }
      if (p < 1) raf.current = requestAnimationFrame(step)
      else { busy.current = false; if (snd) sfx.fanfare(); const w = sl.current[pick]; setCur(w); onWin(w) }
    }
    raf.current = requestAnimationFrame(step)
  }
  useImperativeHandle(ref, () => ({ spin, canvas: () => cv.current, current: () => cur, busy: () => busy.current }))
  return (
    <div className="relative" style={{ width: size }}>
      <div className="absolute left-1/2 -translate-x-1/2 -top-3 z-10 text-3xl text-red-600 drop-shadow" style={{ lineHeight: 1 }}>▼</div>
      <canvas ref={cv} width={640} height={640} onClick={spin} className="w-full h-auto cursor-pointer" />
      {cur && <div className="text-center mt-1 text-white font-bold text-lg drop-shadow" style={{ textShadow: '0 2px 6px #000' }}>{cur.t}</div>}
    </div>
  )
})

export function RouletteStage({ roulette, count, onClose, lang }) {
  const [prefs] = usePrefs()
  const palette = (PALETTES[prefs.palette] || PALETTES.bright).list
  const [auto, setAuto] = useState(false)
  const [hidden, setHidden] = useState([]) // [wheel][indices]
  const [hist, setHist] = useState([])
  const [sheet, setSheet] = useState(null)
  const [showSet, setShowSet] = useState(false)
  const [snd, setSnd] = useState(!isMuted())
  const refs = [useRef(null), useRef(null)]
  const [lastWin, setLastWin] = useState([null, null])
  const all = useMemo(() => roulette.slices.map((t, i) => ({ t, i })), [roulette])
  const vis = (w) => all.filter((x) => !(hidden[w] || []).includes(x.i))
  const onWin = (w) => (x) => {
    setHist((h) => [...h, { t: x.t, w, at: new Date() }]); setLastWin((l) => { const n = [...l]; n[w] = x; return n })
    if (auto) setTimeout(() => setHidden((h) => { const n = [...h]; n[w] = [...(n[w] || []), x.i]; return n }), 900)
  }
  const hideCurrent = () => setHidden((h) => { const n = [...h]; lastWin.forEach((x, w) => { if (x && w < count) n[w] = [...(n[w] || []), x.i] }); return n })
  const shot = () => {
    const c = refs[0].current?.canvas(); if (!c) return
    const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `roulette-${roulette.name}.png`; a.click()
  }
  const size = count === 2 ? 'min(37vw,56vh)' : 'min(76vw,62vh)'
  const btn = 'w-11 h-11 rounded-full border-2 border-white/90 text-white grid place-items-center text-xl bg-black/25'
  const T = (a, b) => (lang === 'en' ? b : a)
  return (
    <Stage>
      <div className="absolute inset-0 z-[7] flex flex-col items-center justify-center pb-2">
        <div className="flex gap-3 items-start justify-center">
          {Array.from({ length: count }, (_, w) => (
            <Wheel key={w + ':' + vis(w).length} ref={refs[w]} slices={vis(w)} palette={palette} slow={prefs.slow} snd={snd && w === 0} onWin={onWin(w)} size={size} />
          ))}
        </div>
        <button onClick={() => refs.slice(0, count).forEach((r) => r.current?.spin())} className="mt-4 rounded-full bg-amber-400 text-amber-950 font-bold px-8 py-2.5 shadow-lg">🎲 {T('لفّ', 'Spin')}</button>
      </div>
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-3 safe-top">
        <button className={btn} onClick={onClose} title={T('إغلاق', 'Close')}>✕</button>
        <button className={btn} onClick={() => setSheet('opts')} title={T('خيارات', 'Options')}>⋮</button>
        <button className={btn} onClick={() => setSnd(!snd)}>{snd ? '🔊' : '🔇'}</button>
      </div>
      <div data-ondark className="absolute top-3 right-3 z-10 text-white/90 text-sm bg-black/30 rounded-lg px-3 py-1.5 font-semibold">{roulette.name}</div>
      <Modal open={sheet === 'opts'} onClose={() => setSheet(null)} title={T('خيارات الروليت', 'Roulette options')}>
        <div className="divide-y divide-slate-100 -my-2">
          {[['📸', T('لقطة شاشة (حفظ صورة)', 'Screenshot'), () => { shot(); setSheet(null) }],
            ['🥧', T('إخفاء الشريحة الحالية', 'Hide current slice'), () => { hideCurrent(); setSheet(null) }],
            ['☸️', T('استعادة كل الشرائح', 'Restore all slices'), () => { setHidden([]); setSheet(null) }],
            ['🕒', T('السجل', 'History'), () => setSheet('hist')],
            ['⚙️', T('إعدادات العجلة', 'Wheel settings'), () => { setSheet(null); setShowSet(true) }]].map(([i, t, f]) => (
            <button key={t} onClick={f} className="w-full flex items-center gap-3 py-3.5 text-start text-base"><span className="text-2xl w-8 text-center">{i}</span>{t}</button>))}
          <label className="flex items-center gap-3 py-3.5 text-base cursor-pointer"><span className="text-2xl w-8 text-center">✂️</span><span className="flex-1">{T('إخفاء الشرائح تلقائيًا', 'Hide slices automatically')}</span>
            <input type="checkbox" className="w-6 h-6 accent-brand-700" checked={auto} onChange={(e) => setAuto(e.target.checked)} /></label>
        </div>
      </Modal>
      <Modal open={sheet === 'hist'} onClose={() => setSheet('opts')} title={T('السجل', 'History')} footer={<button className="px-4 py-2 rounded-lg bg-slate-100" onClick={() => setHist([])}>{T('مسح السجل', 'Clear history')}</button>}>
        {hist.length === 0 ? <div className="text-slate-400 text-center py-6">{T('لا توجد نتائج بعد', 'No results yet')}</div> :
          <ol className="space-y-1">{[...hist].reverse().map((h, i) => <li key={i} className="flex justify-between bg-slate-50 rounded-lg px-3 py-2"><b>{h.t}</b><span className="text-xs text-slate-400">{count === 2 ? `#${h.w + 1} · ` : ''}{h.at.toLocaleTimeString('ar')}</span></li>)}</ol>}
      </Modal>
          {showSet && <WheelSettings onClose={() => setShowSet(false)} />}
</Stage>
  )
}

function EditModal({ value, onClose, onSave, lang }) {
  const [name, setName] = useState(''), [text, setText] = useState('')
  useEffect(() => { if (value) { setName(value.name || ''); setText((value.slices || []).join('\n')) } }, [value])
  const T = (a, b) => (lang === 'en' ? b : a)
  const lines = text.split('\n').map((s) => s.trim()).filter(Boolean)
  return (
    <Modal open={!!value} onClose={onClose} title={value?.id ? T('تعديل الروليت', 'Edit roulette') : T('روليت جديد', 'New roulette')}
      footer={<><button className="px-4 py-2 rounded-lg bg-slate-100" onClick={onClose}>{T('إلغاء', 'Cancel')}</button>
        <button disabled={!name.trim() || lines.length < 2} className="px-4 py-2 rounded-lg bg-brand-700 text-white disabled:opacity-40" onClick={() => onSave({ ...value, name: name.trim(), slices: lines })}>{T('حفظ', 'Save')}</button></>}>
      <label className="block text-sm font-semibold mb-1">{T('اسم الروليت', 'Name')}</label>
      <input className="w-full border border-slate-200 rounded-lg px-3 py-2 mb-3" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="block text-sm font-semibold mb-1">{T('الشرائح (كل سطر شريحة)', 'Slices (one per line)')}</label>
      <textarea rows={9} className="w-full border border-slate-200 rounded-lg px-3 py-2" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="text-xs text-slate-400 mt-1">{lines.length} {T('شريحة (الحد الأدنى 2)', 'slices (min 2)')}</div>
    </Modal>
  )
}

export default function RoulettesView({ cls, idx, embedded }) {
  const [prefs] = usePrefs(); const lang = prefs.lang
  const T = (a, b) => (lang === 'en' ? b : a)
  const [custom, save] = useRoulettes()
  const [play, setPlay] = useState(null) // {r, n}
  const [edit, setEdit] = useState(null)
  const [menu, setMenu] = useState(null)
  const [active, setActiveS] = useState(() => localStorage.getItem('sc-rl-active') || '')
  const setActive = (id) => { setActiveS(id); localStorage.setItem('sc-rl-active', id) }
  const builtin = useMemo(() => {
    const l = [dice(6), dice(8)]
    if (idx?.students?.length) l.push({ id: 'cls-s', builtin: true, name: `${T('طلاب', 'Students')}: ${cls.name}`, slices: idx.students.map((s) => s.full_name.split(/\s+/).slice(0, 2).join(' ')) })
    if (idx?.groups?.length) l.push({ id: 'cls-g', builtin: true, name: `${T('فرق', 'Teams')}: ${cls.name}`, slices: idx.groups.map((g) => g.name) })
    return l
  }, [idx, cls, lang])
  const rows0 = [...custom, ...builtin]
  const rows = [...rows0.filter((r) => r.id === active), ...rows0.filter((r) => r.id !== active)]
  const Btn = ({ onClick, children, primary }) => <button onClick={onClick} className={`px-3.5 min-h-[40px] text-sm font-semibold rounded-xl border ${primary ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-700 border-slate-200'}`}>{children}</button>
  return (
    <div className={embedded ? '' : 'pg-white min-h-[calc(100dvh-4.2rem)]'} style={{ background: '#fff' }}><div className={embedded ? '' : 'max-w-3xl mx-auto p-3 sm:p-5'}>
      <div className="glass-pane rounded-2xl overflow-hidden">
        {!embedded && <div className="px-4 py-3 text-center font-bold text-brand-900 bg-gradient-to-b from-sky-50 to-white border-b">{T('الروليت', 'Roulettes')}</div>}
        <button onClick={() => setEdit({ name: '', slices: [] })} className="w-full flex items-center gap-4 px-4 py-4 border-b text-lg hover:bg-slate-50">
          <span className="w-11 h-11 rounded-xl bg-brand-600 text-white grid place-items-center"><Icon n="plus" size="1.4rem" /></span>{T('إنشاء روليت جديد', 'Create new roulette')}</button>
        {rows.map((r) => (
          <div key={r.id} style={active === r.id ? { background: '#fffbeb', borderInlineStart: '5px solid #f59e0b' } : undefined} className="flex flex-wrap items-center gap-1.5 px-4 py-3 border-b last:border-0">
            <div className="basis-full min-w-0 text-base"><span className="inline-flex items-center gap-2 font-semibold text-slate-800"><span className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 grid place-items-center"><Icon n={r.id.startsWith('dice') ? 'dice' : 'target'} size="1.2rem" /></span>{r.name}</span><div className="text-xs text-slate-400">{r.slices.length} {T('شريحة', 'slices')}</div></div>
            <button onClick={() => setActive(active === r.id ? '' : r.id)} className={`px-3.5 min-h-[40px] text-sm font-bold rounded-xl border-2 ${active === r.id ? 'bg-amber-400 text-amber-950 border-amber-500' : 'bg-white text-slate-600 border-slate-200'}`}>{active === r.id ? '★ ' + T('الروليت النشط', 'Active') : '☆ ' + T('تنشيط', 'Activate')}</button>
            <Btn primary onClick={() => setPlay({ r, n: 1 })}>{T('تشغيل 1', 'Play 1')}</Btn>
            <Btn onClick={() => setPlay({ r, n: 2 })}>{T('تشغيل 2', 'Play 2')}</Btn>
            <Btn onClick={() => setEdit(r.builtin ? { name: r.name + ' ✎', slices: r.slices } : r)}>{T('تعديل', 'Edit')}</Btn>
            {!r.builtin && <div className="relative"><button className="w-9 h-9 rounded-full hover:bg-slate-100 text-xl" onClick={() => setMenu(menu === r.id ? null : r.id)}>⋮</button>
              {menu === r.id && <div className="absolute end-0 top-10 z-10 bg-white shadow-xl rounded-xl border w-40 text-sm overflow-hidden">
                <button className="w-full text-start px-4 py-3 hover:bg-slate-50" onClick={() => { save([...custom, { ...r, id: uid(), name: r.name + ' (2)' }]); setMenu(null) }}>{T('نسخ', 'Duplicate')}</button>
                <button className="w-full text-start px-4 py-3 text-red-600 hover:bg-red-50" onClick={() => { if (confirm(T('حذف هذا الروليت؟', 'Delete this roulette?'))) save(custom.filter((c) => c.id !== r.id)); setMenu(null) }}>{T('حذف', 'Delete')}</button></div>}</div>}
          </div>
        ))}
      </div>
      <EditModal value={edit} lang={lang} onClose={() => setEdit(null)} onSave={(v) => { save(v.id && !v.builtin ? custom.map((c) => (c.id === v.id ? { id: v.id, name: v.name, slices: v.slices } : c)) : [...custom, { id: uid(), name: v.name, slices: v.slices }]); setEdit(null) }} />
      {play && createPortal(<RouletteStage roulette={play.r} count={play.n} lang={lang} onClose={() => setPlay(null)} />, document.body)}
    </div></div>
  )
}
