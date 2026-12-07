import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { photoSrc } from './ui'
import { dn } from '../lib/utils'
import { phonesOf, normPhone, showNum, setParentPhone } from '../lib/contacts'

const W = 1240, H = 877 // A4 landscape ratio
const NAVY = '#7a5208', GOLD = '#b8860b', GOLD2 = '#dcb74f', GOLD3 = '#f6e3a1', INK = '#4a2f00'
const SCHOOL = 'قطر للعلوم والتكنولوجيا', TEACHER = 'الحسن علي', SUBJ = 'معلم التربية الإسلامية'
const SANS = "Cairo, 'IBM Plex Sans Arabic', Tajawal, system-ui, sans-serif"

// eight-point star (two squares)
const Star8 = ({ r, fill, stroke, sw = 0 }) => (
  <g fill={fill} stroke={stroke} strokeWidth={sw}>
    <rect x={-r} y={-r} width={2 * r} height={2 * r} />
    <rect x={-r} y={-r} width={2 * r} height={2 * r} transform="rotate(45)" />
  </g>
)
function Rosette({ r = 60, fill = 'none', stroke = GOLD, n = 12 }) {
  return (
    <g fill={fill} stroke={stroke} strokeWidth="1">
      {Array.from({ length: n }, (_, i) => <ellipse key={i} rx={r} ry={r * 0.34} transform={`rotate(${(180 / n) * i})`} />)}
      <circle r={r * 0.18} />
    </g>
  )
}
function Frame() {
  const o = 62 // inner edge of the guilloche band
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs>
        <pattern id="guH" width="36" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 11 C9 -5 27 -5 36 11 C27 27 9 27 0 11 Z" fill="none" stroke={GOLD} strokeWidth="1.1" />
          <path d="M-18 11 C-9 -3 9 -3 18 11 C9 25 -9 25 -18 11 Z M18 11 C27 -3 45 -3 54 11 C45 25 27 25 18 11 Z" fill="none" stroke={GOLD2} strokeWidth=".9" />
        </pattern>
        <pattern id="guV" width="22" height="36" patternUnits="userSpaceOnUse">
          <path d="M11 0 C-5 9 -5 27 11 36 C27 27 27 9 11 0 Z" fill="none" stroke={GOLD} strokeWidth="1.1" />
          <path d="M11 -18 C-3 -9 -3 9 11 18 C25 9 25 -9 11 -18 Z M11 18 C-3 27 -3 45 11 54 C25 45 25 27 11 18 Z" fill="none" stroke={GOLD2} strokeWidth=".9" />
        </pattern>
        <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={GOLD3} /><stop offset=".5" stopColor={GOLD2} /><stop offset="1" stopColor={GOLD} /></linearGradient>
      </defs>
      <rect x="12" y="12" width={W - 24} height={H - 24} fill="none" stroke={NAVY} strokeWidth="7" />
      <rect x="24" y="24" width={W - 48} height={H - 48} fill="none" stroke="url(#gold)" strokeWidth="3" />
      <rect x="32" y="32" width={W - 64} height={30} fill="url(#guH)" />
      <rect x="32" y={H - 62} width={W - 64} height={30} fill="url(#guH)" />
      <rect x="32" y="32" width={30} height={H - 64} fill="url(#guV)" />
      <rect x={W - 62} y="32" width={30} height={H - 64} fill="url(#guV)" />
      <rect x="32" y="32" width={W - 64} height={H - 64} fill="none" stroke="url(#gold)" strokeWidth="1.6" />
      <rect x={o} y={o} width={W - 2 * o} height={H - 2 * o} fill="none" stroke="url(#gold)" strokeWidth="2.2" />
      <rect x={o + 6} y={o + 6} width={W - 2 * o - 12} height={H - 2 * o - 12} fill="none" stroke={NAVY} strokeWidth=".8" opacity=".55" />
      {[[47, 47], [W - 47, 47], [47, H - 47], [W - 47, H - 47]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x},${y})`}>
          <Star8 r={25} fill={NAVY} stroke="url(#gold)" sw={2.5} />
          <Star8 r={14} fill="url(#gold)" />
          <circle r="5" fill={NAVY} />
        </g>
      ))}
    </svg>
  )
}
function Watermark() {
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <defs><pattern id="tile" width="70" height="70" patternUnits="userSpaceOnUse"><g transform="translate(35,35)"><Star8 r={11} fill="none" stroke={GOLD} sw={1} /></g><circle cx="0" cy="0" r="2" fill={GOLD} /><circle cx="70" cy="0" r="2" fill={GOLD} /><circle cx="0" cy="70" r="2" fill={GOLD} /><circle cx="70" cy="70" r="2" fill={GOLD} /></pattern></defs>
      <rect x="70" y="70" width={W - 140} height={H - 140} fill="url(#tile)" opacity=".1" />
      <g transform={`translate(${W / 2},${H / 2 + 20})`} opacity=".07">
        <Rosette r={300} stroke={NAVY} n={16} />
        <Rosette r={220} stroke={GOLD} n={12} />
        <Star8 r={120} fill="none" stroke={NAVY} sw={2} />
        <circle r="300" fill="none" stroke={NAVY} strokeWidth="2" />
      </g>
    </svg>
  )
}
function Seal({ size = 120 }) {
  return (
    <svg width={size} height={size} viewBox="-60 -60 120 120">
      <defs><radialGradient id="sg" cx="50%" cy="38%" r="70%"><stop offset="0" stopColor="#fff6cf" /><stop offset=".55" stopColor={GOLD2} /><stop offset="1" stopColor={GOLD} /></radialGradient></defs>
      <g><Rosette r={57} stroke={GOLD} fill="none" n={18} /></g>
      <circle r="52" fill="url(#sg)" stroke={GOLD} strokeWidth="2" />
      <circle r="46" fill="none" stroke="#fff8dc" strokeWidth="1.2" strokeDasharray="2.5 3.5" />
      <g transform="rotate(22.5)"><Star8 r={30} fill={NAVY} /></g>
      <g><Star8 r={30} fill={NAVY} stroke={GOLD3} sw={1} /></g>
      <circle r="21" fill="url(#sg)" />
      <path d="M7 -15 A15.5 15.5 0 1 0 7 15 A12 12 0 1 1 7 -15 Z" fill={NAVY} />
      <path d="M11 -4 l2.2 5 5 .5 -3.8 3.3 1.2 5 -4.6 -2.7 -4.6 2.7 1.2 -5 -3.8 -3.3 5 -.5 z" fill={NAVY} />
    </svg>
  )
}
const Divider = ({ w = 520 }) => (
  <svg width={w} height="22" viewBox={`0 0 ${w} 22`}>
    <defs><linearGradient id={'dv' + w} x1="0" x2="1"><stop offset="0" stopColor={GOLD} stopOpacity="0" /><stop offset=".25" stopColor={GOLD} /><stop offset=".75" stopColor={GOLD} /><stop offset="1" stopColor={GOLD} stopOpacity="0" /></linearGradient></defs>
    <rect x="0" y="10" width={w} height="2" fill={`url(#dv${w})`} />
    <g transform={`translate(${w / 2},11)`}><Star8 r={7} fill={GOLD} /><Star8 r={3} fill="#fff6cf" /></g>
    <circle cx={w / 2 - 30} cy="11" r="2.4" fill={GOLD} /><circle cx={w / 2 + 30} cy="11" r="2.4" fill={GOLD} />
  </svg>
)

export function dateLines(d = new Date()) {
  let h = ''
  try { h = d.toLocaleDateString('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) } catch {}
  const g = d.toLocaleDateString('ar-QA-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
  return { h, g }
}

export function CertificateArt({ student, cls, scale = 1, innerRef }) {
  const name = dn(student.full_name)
  const { h, g } = dateLines()
  return (
    <div style={{ width: W * scale, height: H * scale, direction: 'ltr', overflow: 'hidden' }}>
      <div ref={innerRef} dir="rtl" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative', overflow: 'hidden', fontFamily: SANS, color: INK, background: 'radial-gradient(ellipse at 50% 42%, #fffdf2 0%, #fff6d6 55%, #f3e1a8 100%)' }}>
        <Watermark />
        <Frame />

        <div style={{ position: 'absolute', top: 74, left: 0, right: 0, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Seal size={86} /></div>
          <div style={{ fontFamily: SANS, fontSize: 54, fontWeight: 800, color: '#b8860b', lineHeight: '78px', height: 78 }}>شهادة تميّز وشكر</div>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}><Divider w={460} /></div>
        </div>

        <div style={{ position: 'absolute', top: 268, left: 96, right: 96, textAlign: 'center', fontFamily: SANS, fontSize: 20.5, fontWeight: 500, lineHeight: '40px', color: INK }}>
          يتشرّف الأستاذ <b style={{ color: INK }}>{TEACHER}</b> معلم التربية الإسلامية في مدرسة <b style={{ color: INK }}>{SCHOOL}</b> بمنح هذه الشهادة للطالب المتميّز
        </div>

        <div style={{ position: 'absolute', top: 326, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 30 }}>
          {student.photo ? <div style={{ padding: 4, borderRadius: '50%', background: 'linear-gradient(135deg,#f2dc9a,#a8780f,#f2dc9a)' }}><img src={photoSrc(student.photo)} alt="" crossOrigin="anonymous" style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover', display: 'block', border: '3px solid #fffdf3' }} /></div> : null}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: SANS, fontSize: 50, fontWeight: 800, color: '#0b4260', lineHeight: '72px' }}>{name}</div>
            {cls ? <div style={{ fontSize: 19, fontWeight: 700, color: '#b8860b', marginTop: 0 }}>{cls}</div> : null}
          </div>
        </div>
        <div style={{ position: 'absolute', top: 438, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><Divider w={640} /></div>

        <div style={{ position: 'absolute', top: 470, left: 120, right: 120, textAlign: 'center', fontFamily: SANS, fontSize: 20, fontWeight: 500, lineHeight: '34px', color: INK }}>
          <div style={{ fontWeight: 700, color: INK, fontSize: 23.5 }}>إلى الفاضل ولي أمر الطالب {name}، حفظه الله ورعاه</div>
          <div>السلام عليكم ورحمة الله وبركاته، وبعد،</div>
          <div>يسرّنا أن نتقدّم إليكم بخالص الشكر والتقدير على ما غرستموه في ابنكم من حسن الخلق وطيب التربية، وما ظهر عليه من أدبٍ جمٍّ واحترامٍ لمعلميه وزملائه، وعلى تفوّقه ومشاركته الفاعلة في حصص التربية الإسلامية. فهذا التميّز ثمرة رعايتكم واهتمامكم، فجزاكم الله خيرًا، وبارك لكم في ابنكم، وجعله قرّة عينٍ لكم ونفعَ به أهله ووطنه.</div>
        </div>

        <div style={{ position: 'absolute', bottom: 80, left: 130, right: 130, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ textAlign: 'center', width: 300 }}>
            <div style={{ fontFamily: SANS, fontSize: 28, fontWeight: 700, color: INK, lineHeight: '40px' }}>{TEACHER}</div>
            <div style={{ marginTop: 6, fontSize: 17, fontWeight: 700, color: '#b8860b' }}>{SUBJ}</div>
            <div style={{ margin: '22px auto 0', borderTop: `1.6px solid ${NAVY}`, width: 240, paddingTop: 3, fontSize: 15, fontWeight: 600 }}>التوقيع</div>
          </div>
          <div style={{ width: 100, height: 100, borderRadius: '50%', border: `2px solid ${GOLD2}`, outline: `1px solid ${GOLD}`, outlineOffset: 4, display: 'grid', placeItems: 'center', textAlign: 'center', color: GOLD, fontWeight: 800, fontSize: 17, lineHeight: 1.35, opacity: .9 }}>ختم<br />المدرسة</div>
          <div style={{ textAlign: 'center', width: 300 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: GOLD }}>التاريخ</div>
            <div style={{ fontFamily: SANS, fontSize: 23, fontWeight: 700, color: INK, lineHeight: '32px' }}>{g}م</div>
            {h ? <div style={{ fontFamily: SANS, fontSize: 18, lineHeight: '26px', color: INK, opacity: .85 }}>{h}هـ</div> : null}
          </div>
        </div>
      </div>
    </div>
  )
}

async function toCanvas(node, scale = 3) {
  const html2canvas = (await import('html2canvas')).default
  return html2canvas(node, { scale, backgroundColor: '#fff6d8', useCORS: true, logging: false, width: W, height: H })
}
const blobOf = (c, type = 'image/png') => new Promise((res) => c.toBlob(res, type, 0.95))

export default function CertificateModal({ student, cls, onClose }) {
  const ref = useRef(null)
  const [scale, setScale] = useState(0.3)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const png = useRef(null) // prepared image, so the WhatsApp tap needs no waiting (iOS only allows share/clipboard right after a tap)
  const [, tick] = useState(0)
  const [pi, setPi] = useState(0)
  const [newNum, setNewNum] = useState('')
  const phones = phonesOf(student)
  const phone = phones[Math.min(pi, phones.length - 1)]?.num || ''
  useEffect(() => {
    const f = () => setScale(Math.min(1, (Math.min(window.innerWidth, 900) - 24) / W, (window.innerHeight - 330) / H))
    f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f)
  }, [])
  const fname = `شهادة-${dn(student.full_name)}`.replace(/\s+/g, '-')
  const make = async () => {
    // always render at full size, off the preview scale
    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:-99999px;top:0'
    document.body.appendChild(host)
    const { createRoot } = await import('react-dom/client')
    const root = createRoot(host); const r = { current: null }
    root.render(<CertificateArt student={student} cls={cls} scale={1} innerRef={(n) => (r.current = n)} />)
    await new Promise((x) => setTimeout(x, 400))
    try {
      try { await Promise.all([document.fonts?.load('800 60px Cairo', 'شهادة'), document.fonts?.load('700 24px Cairo', 'شهادة'), document.fonts?.load('500 24px Cairo', 'شهادة'), document.fonts?.ready]) } catch {}
      try { return await toCanvas(r.current, 3) } catch { return await toCanvas(r.current, 2) } // 3x = about 318 dpi on A4; 2x if the device runs out of memory
    } finally { root.unmount(); host.remove() }
  }
  useEffect(() => {
    let dead = false
    ;(async () => {
      try { const c = await make(); const b = await blobOf(c); if (!dead) { png.current = b; setReady(true) } } catch {}
    })()
    return () => { dead = true }
  }, [])
  const out = async (file, text) => {
    const share = !!(navigator.canShare && navigator.canShare({ files: [file] }))
    if (share) {
      try { await navigator.share(text ? { files: [file], text } : { files: [file], title: 'شهادة تميّز وشكر' }); setMsg('تمت المشاركة'); return } catch (e) { if (e?.name === 'AbortError') { setMsg(''); return } }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove()
    setMsg('تم حفظ الملف في جهازك. أرسله من واتساب كمرفق')
  }
  const text = `السلام عليكم ورحمة الله وبركاته\nالفاضل ولي أمر الطالب ${dn(student.full_name)}، حفظه الله\nيسرّني أن أرسل لكم شهادة شكر وتقدير على حسن تربيتكم وتميّز ابنكم.\nمعلم التربية الإسلامية: ${TEACHER}\nمدرسة ${SCHOOL}`
  const run = async (kind) => {
    setBusy(true); setMsg('جارٍ تجهيز الملف…')
    try {
      if (kind === 'pdf') {
        const c = await make()
        const { jsPDF } = await import('jspdf')
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
        pdf.addImage(c.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, 297, 210, undefined, 'FAST')
        await out(new File([pdf.output('blob')], fname + '.pdf', { type: 'application/pdf' }))
      } else {
        const b = png.current || (await blobOf(await make()))
        await out(new File([b], fname + '.png', { type: 'image/png' }), text)
      }
    } catch (e) { setMsg('تعذّر إنشاء الشهادة: ' + (e?.message || '')) }
    setBusy(false)
  }
  // one tap: copy the certificate image, then open the parent's WhatsApp chat with the message already typed
  const toParent = async () => {
    const n = normPhone(phone); if (!n) return
    const link = `https://wa.me/${n}?text=${encodeURIComponent(text)}`
    let copied = false
    try {
      if (png.current && navigator.clipboard?.write && window.ClipboardItem) { await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': png.current })]); copied = true }
    } catch {}
    setMsg(copied ? 'الصورة منسوخة: في واتساب اضغط مطولًا في خانة الرسالة ثم «لصق» ثم إرسال' : 'تعذّر نسخ الصورة. بعد فتح المحادثة استخدم زر «مشاركة صورة»')
    window.location.href = link
  }
  const copyImg = async () => {
    try {
      if (!png.current) { setMsg('جارٍ تجهيز الصورة… حاول بعد لحظة'); return }
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': png.current })]); setMsg('تم النسخ')
    } catch { setMsg('تعذّر نسخ الصورة على هذا الجهاز. استخدم «مشاركة صورة + نص»') }
  }
  const saveNum = () => { if (setParentPhone(student, newNum)) { setNewNum(''); tick((x) => x + 1) } else setMsg('رقم غير صحيح') }
  const btn = 'flex-1 min-w-[7.5rem] rounded-xl py-3 font-extrabold text-sm text-white active:opacity-80 disabled:opacity-50'
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col items-center overflow-auto" style={{ background: 'rgba(20,12,0,.9)', paddingTop: 'max(12px, env(safe-area-inset-top))', paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
      <div className="w-full flex items-center justify-between px-3 text-white" style={{ direction: 'rtl' }}>
        <div className="font-extrabold">شهادة تميّز وشكر</div>
        <button onClick={onClose} aria-label="إغلاق" className="w-11 h-11 rounded-full bg-white/20 grid place-items-center" style={{ touchAction: 'manipulation' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
      </div>
      <div className="mt-2 shadow-2xl rounded" style={{ background: '#fff' }}><CertificateArt student={student} cls={cls} scale={scale} innerRef={ref} /></div>
      <div className="w-full max-w-xl px-3 mt-3 space-y-2" style={{ direction: 'rtl' }}>
        {phone ? (
          <>
            {phones.length > 1 && <div className="flex gap-1.5 flex-wrap">{phones.map((p, i) => <button key={i} onClick={() => setPi(i)} className={`px-3 py-1.5 rounded-full text-xs font-bold ${i === pi ? 'bg-amber-300 text-amber-950' : 'bg-white/15 text-white'}`}>{p.label} <span dir="ltr">{showNum(p.num)}</span></button>)}</div>}
            <button disabled={!ready} onClick={toParent} className={btn + ' w-full'} style={{ background: '#16a34a', fontSize: 16 }}>{ready ? <>إرسال لولي الأمر في واتساب <span dir="ltr">({showNum(phone)})</span></> : 'جارٍ تجهيز الشهادة…'}</button>
          </>
        ) : (
          <div className="rounded-xl bg-white/10 p-2.5 text-white text-sm">
            <div className="mb-1.5 font-bold">رقم ولي الأمر (مرة واحدة، يُحفظ في جهازك)</div>
            <div className="flex gap-2"><input value={newNum} onChange={(e) => setNewNum(e.target.value)} inputMode="tel" dir="ltr" placeholder="مثال: 55123456" className="flex-1 min-w-0 rounded-lg px-3 py-2 text-slate-900 text-base" /><button onClick={saveNum} className="px-4 rounded-lg bg-amber-300 text-amber-950 font-extrabold">حفظ</button></div>
          </div>
        )}
        <button onClick={copyImg} className={btn + ' w-full'} style={{ background: '#7a3fa0' }}>نسخ الصورة</button>
        <div className="flex gap-2 flex-wrap">
          <button disabled={busy} onClick={() => run('png')} className={btn} style={{ background: '#0f6f86' }}>مشاركة صورة + نص</button>
          <button disabled={busy} onClick={() => run('pdf')} className={btn} style={{ background: '#6b5410' }}>مشاركة PDF</button>
        </div>
      </div>
      <div className="text-amber-200 text-xs mt-2 min-h-[1.25rem] px-3 text-center">{msg}</div>
    </div>, document.body)
}
