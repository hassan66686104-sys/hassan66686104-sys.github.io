import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { photoSrc } from './ui'
import { dn } from '../lib/utils'

const W = 1240, H = 877 // A4 landscape ratio
const GOLD = '#b8860b', GOLD2 = '#e6c35c', INK = '#4a2f00', GREEN = '#0b4d66'
const SCHOOL = 'قطر للعلوم والتكنولوجيا', TEACHER = 'الحسن علي', SUBJ = 'معلم التربية الإسلامية'

function CornerShape() {
  return (
    <g fill="none" stroke={GOLD} strokeWidth="3">
      <path d="M6 144 V30 Q6 6 30 6 H144" strokeWidth="5" />
      <path d="M22 144 V42 Q22 22 42 22 H144" strokeWidth="2" />
      <circle cx="36" cy="36" r="9" fill={GOLD2} />
      <path d="M36 14 L40 32 L58 36 L40 40 L36 58 L32 40 L14 36 L32 32 Z" fill={GOLD} stroke="none" opacity=".85" />
      <path d="M60 22 Q80 40 60 58 M22 60 Q40 80 58 60" strokeWidth="2" />
    </g>
  )
}
function Corners() {
  const o = 22
  return (
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <g transform={`translate(${o},${o})`}><CornerShape /></g>
      <g transform={`translate(${W - o},${o}) scale(-1,1)`}><CornerShape /></g>
      <g transform={`translate(${o},${H - o}) scale(1,-1)`}><CornerShape /></g>
      <g transform={`translate(${W - o},${H - o}) scale(-1,-1)`}><CornerShape /></g>
    </svg>
  )
}
function Emblem() {
  return (
    <svg width="80" height="80" viewBox="0 0 96 96">
      <defs><radialGradient id="cg" cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#fff3b0" /><stop offset="1" stopColor={GOLD} /></radialGradient></defs>
      <circle cx="48" cy="48" r="44" fill="url(#cg)" stroke={GOLD} strokeWidth="3" />
      <circle cx="48" cy="48" r="36" fill="none" stroke="#fff8d6" strokeWidth="1.5" strokeDasharray="3 4" />
      <path d="M58 26 A22 22 0 1 0 58 70 A17 17 0 1 1 58 26 Z" fill={INK} opacity=".9" />
      <path d="M64 40 l3 7 7 .6 -5.4 4.6 1.8 7 -6.4 -3.8 -6.4 3.8 1.8 -7 -5.4 -4.6 7 -.6 z" fill={INK} opacity=".9" />
    </svg>
  )
}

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
      <div ref={innerRef} dir="rtl" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left', position: 'relative', overflow: 'hidden', fontFamily: "Cairo, 'IBM Plex Sans Arabic', Tajawal, system-ui, sans-serif", color: INK, background: 'radial-gradient(circle at 50% 45%, #fffdf3 0%, #fff6d8 60%, #f6e6b0 100%)' }}>
        <div style={{ position: 'absolute', inset: 18, border: `6px solid ${GOLD}`, borderRadius: 6 }} />
        <div style={{ position: 'absolute', inset: 32, border: `2px solid ${GOLD2}`, borderRadius: 4 }} />
        <Corners />
        <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity: .05 }}><defs><pattern id="ptn" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M30 6 L36 24 L54 30 L36 36 L30 54 L24 36 L6 30 L24 24 Z" fill={GOLD} /></pattern></defs><rect width={W} height={H} fill="url(#ptn)" /></svg>

        <div style={{ position: 'absolute', top: 50, left: 0, right: 0, textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Emblem /></div>
          <div style={{ fontSize: 22, fontWeight: 800, color: GREEN, marginTop: 2 }}>بسم الله الرحمن الرحيم</div>
          <div style={{ fontSize: 56, fontWeight: 900, color: GOLD, lineHeight: 1.15, marginTop: 2 }}>شهادة تميّز وشكر</div>
        </div>

        <div style={{ position: 'absolute', top: 262, left: 90, right: 90, textAlign: 'center' }}>
          <div style={{ fontSize: 23, fontWeight: 700, lineHeight: 1.55 }}>يتشرّف الأستاذ <span style={{ fontWeight: 900 }}>{TEACHER}</span> معلم التربية الإسلامية في مدرسة <span style={{ fontWeight: 900 }}>{SCHOOL}</span> بمنح هذه الشهادة للطالب المتميّز</div>
        </div>

        <div style={{ position: 'absolute', top: 345, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 32 }}>
          {student.photo ? <img src={photoSrc(student.photo)} alt="" crossOrigin="anonymous" style={{ width: 110, height: 110, borderRadius: '50%', objectFit: 'cover', border: `6px solid ${GOLD}`, boxShadow: '0 4px 14px rgba(120,80,0,.4)' }} /> : null}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 52, fontWeight: 900, color: GREEN, lineHeight: 1.2 }}>{name}</div>
            {cls ? <div style={{ fontSize: 22, fontWeight: 700, color: GOLD, marginTop: 2 }}>{cls}</div> : null}
          </div>
        </div>

        <div style={{ position: 'absolute', top: 474, left: 110, right: 110, textAlign: 'center', fontSize: 22, lineHeight: 1.65, fontWeight: 600 }}>
          <div style={{ fontWeight: 800 }}>إلى الفاضل ولي أمر الطالب {name}، حفظه الله ورعاه</div>
          <div>السلام عليكم ورحمة الله وبركاته، وبعد،</div>
          <div>يسرّنا أن نتقدّم إليكم بخالص الشكر والتقدير على ما غرستموه في ابنكم من حسن الخلق وطيب التربية، وما ظهر عليه من أدبٍ جمٍّ واحترامٍ لمعلميه وزملائه، وعلى تفوّقه ومشاركته الفاعلة في حصص التربية الإسلامية. فهذا التميّز ثمرة رعايتكم واهتمامكم، فجزاكم الله خيرًا، وبارك لكم في ابنكم، وجعله قرّة عينٍ لكم ونفعَ به أهله ووطنه.</div>
        </div>

        <div style={{ position: 'absolute', bottom: 52, left: 110, right: 110, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 21, fontWeight: 700 }}>
          <div style={{ textAlign: 'center', minWidth: 300 }}>
            <div style={{ fontWeight: 900, fontSize: 26 }}>{TEACHER}</div>
            <div>{SUBJ}</div>
            <div style={{ marginTop: 34, borderTop: `2px solid ${INK}`, width: 260, margin: '34px auto 0', paddingTop: 4, fontSize: 17, fontWeight: 600 }}>التوقيع</div>
          </div>
          <div style={{ textAlign: 'center', fontSize: 18, lineHeight: 1.6 }}>
            <div style={{ width: 104, height: 104, borderRadius: '50%', margin: '0 auto 6px', border: `3px double ${GOLD}`, display: 'grid', placeItems: 'center', color: GOLD, fontWeight: 900, fontSize: 20, opacity: .85 }}>ختم<br />المدرسة</div>
          </div>
          <div style={{ textAlign: 'center', minWidth: 300 }}>
            <div style={{ fontWeight: 800 }}>التاريخ</div>
            <div>{g}م</div>
            {h ? <div style={{ fontSize: 18, opacity: .85 }}>{h}هـ</div> : null}
          </div>
        </div>
      </div>
    </div>
  )
}

async function toCanvas(node) {
  const html2canvas = (await import('html2canvas')).default
  return html2canvas(node, { scale: 2, backgroundColor: '#fff6d8', useCORS: true, logging: false, width: W, height: H })
}
const blobOf = (c, type = 'image/png') => new Promise((res) => c.toBlob(res, type, 0.95))

export default function CertificateModal({ student, cls, onClose }) {
  const ref = useRef(null), box = useRef(null)
  const [scale, setScale] = useState(0.3)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const f = () => setScale(Math.min(1, (Math.min(window.innerWidth, 900) - 24) / W, (window.innerHeight - 190) / H))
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
      try { await document.fonts?.ready } catch {}
      const c = await toCanvas(r.current)
      return c
    } finally { root.unmount(); host.remove() }
  }
  const run = async (kind) => {
    setBusy(true); setMsg('جارٍ تجهيز الشهادة…')
    try {
      const c = await make()
      if (kind === 'pdf') {
        const { jsPDF } = await import('jspdf')
        const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
        pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 297, 210)
        const blob = pdf.output('blob'); const file = new File([blob], fname + '.pdf', { type: 'application/pdf' })
        await out(file)
      } else {
        const blob = await blobOf(c); const file = new File([blob], fname + '.png', { type: 'image/png' })
        await out(file)
      }
    } catch (e) { setMsg('تعذّر إنشاء الشهادة: ' + (e?.message || '')) }
    setBusy(false)
  }
  const out = async (file) => {
    const share = !!(navigator.canShare && navigator.canShare({ files: [file] }))
    if (share) {
      try { await navigator.share({ files: [file], title: 'شهادة تميّز وشكر' }); setMsg('تمت المشاركة'); return } catch (e) { if (e?.name === 'AbortError') { setMsg(''); return } }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove()
    setMsg('تم حفظ الملف في جهازك. أرسله من واتساب كمرفق')
  }
  const wa = () => window.open('https://wa.me/?text=' + encodeURIComponent(`شهادة تميّز وشكر للطالب ${dn(student.full_name)}\nمدرسة ${SCHOOL} - معلم التربية الإسلامية: ${TEACHER}`), '_blank')
  const btn = 'flex-1 min-w-[7.5rem] rounded-xl py-3 font-extrabold text-sm text-white active:opacity-80 disabled:opacity-50'
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col items-center overflow-auto" style={{ background: 'rgba(20,12,0,.9)', paddingTop: 'max(12px, env(safe-area-inset-top))', paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} onClick={(e) => e.stopPropagation()}>
      <div className="w-full flex items-center justify-between px-3 text-white" style={{ direction: 'rtl' }}>
        <div className="font-extrabold">شهادة تميّز وشكر</div>
        <button onClick={onClose} aria-label="إغلاق" className="w-11 h-11 rounded-full bg-white/20 grid place-items-center" style={{ touchAction: 'manipulation' }}>
          <svg width="20" height="20" viewBox="0 0 20 20" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M4 4l12 12M16 4L4 16" /></svg>
        </button>
      </div>
      <div ref={box} className="mt-2 shadow-2xl rounded" style={{ background: '#fff' }}><CertificateArt student={student} cls={cls} scale={scale} innerRef={ref} /></div>
      <div className="w-full max-w-xl px-3 mt-3 flex gap-2 flex-wrap" style={{ direction: 'rtl' }}>
        <button disabled={busy} onClick={() => run('png')} className={btn} style={{ background: '#16a34a' }}>مشاركة صورة (واتساب)</button>
        <button disabled={busy} onClick={() => run('pdf')} className={btn} style={{ background: '#0f7381' }}>مشاركة PDF</button>
        <button onClick={wa} className={btn} style={{ background: '#25a244' }}>فتح واتساب برسالة</button>
      </div>
      <div className="text-amber-200 text-xs mt-2 min-h-[1.25rem] px-3 text-center">{msg}</div>
    </div>, document.body)
}
