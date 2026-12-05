import { useState, useEffect } from 'react'
import { voiceCount, voiceTest } from '../lib/voice'
import { isMuted, speakName } from '../lib/sound'
import { usePrefs, FLOORS, CURTAINS, PALETTES } from '../lib/prefs'

const Row = ({ icon, title, children }) => (
  <div className="px-4 py-3.5 border-b last:border-0">
    <div className="flex items-center gap-3 mb-2"><span className="text-2xl w-8 text-center">{icon}</span><span className="font-semibold text-base">{title}</span></div>
    <div className="flex flex-wrap gap-2 ps-11">{children}</div>
  </div>
)
const Chip = ({ on, onClick, children, style }) => (
  <button onClick={onClick} style={style} className={`px-3.5 py-2 rounded-xl text-sm border-2 transition ${on ? 'border-teal-700 bg-teal-50 text-teal-900 font-bold' : 'border-slate-200 bg-white text-slate-600'}`}>{children}</button>
)
const Switch = ({ on, onChange }) => (
  <button onClick={() => onChange(!on)} className={`w-14 h-8 rounded-full p-1 transition ${on ? 'bg-teal-700' : 'bg-slate-300'}`} role="switch" aria-checked={on}><span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? '-translate-x-6' : ''}`} /></button>
)

function VoiceCard() {
  const [n, setN] = useState(null), [msg, setMsg] = useState('')
  useEffect(() => { voiceCount().then(setN) }, [])
  const test = async () => {
    setMsg('...')
    if (isMuted()) return setMsg('الأصوات مكتومة: اضغط زر 🔊 في أعلى الصفحة لتشغيلها')
    const r = await voiceTest()
    setMsg(r.ok ? (r.err === 'intro-only' ? '✅ يعمل (لا توجد أسماء محمّلة بعد)' : '✅ سمعت الصوت؟ إن لم تسمع: أوقف زر الرنين الجانبي (الصامت) وارفع الصوت') : '⚠️ لم يعمل الصوت (' + (r.err || '?') + '). اضغط الزر مرة أخرى بعد لمس الشاشة، وأوقف وضع الصامت')
    if (!r.ok) speakName('تجربة')
  }
  return (
    <div className="px-4 py-3.5 border-b">
      <div className="flex items-center gap-3 mb-2"><span className="text-2xl w-8 text-center">🔊</span><span className="font-semibold">صوت اختيار الطالب</span></div>
      <div className="ps-11 space-y-2">
        <div className="text-sm text-slate-600">{n === null ? '…' : n ? `الأسماء المحمّلة على هذا الجهاز: ${n}` : 'لا توجد أسماء محمّلة: افتح رابط الاستيراد (الصور والأسماء) مرة أخرى'}</div>
        <button onClick={test} className="px-4 py-2 rounded-xl bg-teal-700 text-white font-bold text-sm">🔊 تجربة الصوت</button>
        {msg && <div className="text-sm">{msg}</div>}
        <div className="text-xs text-slate-400">على الآيفون: يجب أن يكون زر الرنين الجانبي غير صامت.</div>
      </div>
    </div>
  )
}

export default function SettingsView({ setTab }) {
  const [p, set] = usePrefs(); const en = p.lang === 'en'; const T = (a, b) => (en ? b : a)
  const L = (o) => (en ? o.en : o.ar)
  return (
    <div className="max-w-3xl mx-auto p-3 sm:p-5">
      <div className="rounded-2xl overflow-hidden bg-white shadow-sm border border-slate-200">
        <div className="px-4 py-3 text-center font-bold text-teal-900 bg-gradient-to-b from-sky-50 to-white border-b">{T('الإعدادات', 'Settings')}</div>
        <VoiceCard />
        <Row icon="🗣️" title={T('اللغة', 'Language')}>
          <Chip on={p.lang === 'ar'} onClick={() => set({ lang: 'ar' })}>العربية</Chip>
          <Chip on={p.lang === 'en'} onClick={() => set({ lang: 'en' })}>English</Chip>
        </Row>
        <Row icon="🟫" title={T('الأرضية', 'Floor')}>
          {Object.entries(FLOORS).map(([k, f]) => <Chip key={k} on={p.floor === k} onClick={() => set({ floor: k })}><span className="inline-block w-5 h-5 rounded align-middle ms-1" style={{ background: f.css }} /> {L(f)}</Chip>)}
        </Row>
        <Row icon="🎭" title={T('الستائر', 'Curtains')}>
          {Object.entries(CURTAINS).map(([k, c]) => <Chip key={k} on={p.curtains === k} onClick={() => set({ curtains: k })}><span className="inline-block w-5 h-5 rounded align-middle ms-1" style={{ background: c.a }} /> {L(c)}</Chip>)}
        </Row>
        <Row icon="🪪" title={T('حجم الشارة', 'Badge size')}>
          {[['sm', 'صغير', 'Small'], ['md', 'متوسط', 'Medium'], ['lg', 'كبير', 'Large']].map(([k, a, b]) => <Chip key={k} on={p.badgeSize === k} onClick={() => set({ badgeSize: k })}>{T(a, b)}</Chip>)}
        </Row>
        <Row icon="📍" title={T('موضع الشارة', 'Badge position')}>
          <Chip on={p.badgePos === 'bottom'} onClick={() => set({ badgePos: 'bottom' })}>{T('أسفل العجلة', 'Below the wheel')}</Chip>
          <Chip on={p.badgePos === 'top'} onClick={() => set({ badgePos: 'top' })}>{T('أعلى العجلة', 'Above the wheel')}</Chip>
        </Row>
        <Row icon="🎨" title={T('الألوان الافتراضية', 'Default colors')}>
          {Object.entries(PALETTES).map(([k, pl]) => <Chip key={k} on={p.palette === k} onClick={() => set({ palette: k })}><span className="inline-flex align-middle ms-1">{pl.list.slice(0, 5).map((c) => <i key={c} className="w-3.5 h-3.5 inline-block" style={{ background: c }} />)}</span> {L(pl)}</Chip>)}
        </Row>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b"><span className="text-2xl w-8 text-center">🐢</span><span className="flex-1 font-semibold">{T('تباطؤ بطيء للعجلة', 'Slow deceleration')}</span><Switch on={p.slow} onChange={(v) => set({ slow: v })} /></div>
        <div className="flex items-center gap-3 px-4 py-3.5 border-b"><span className="text-2xl w-8 text-center">🎬</span><span className="flex-1 font-semibold">{T('إيقاف فتح الستائر', 'Disable opening curtains')}</span><Switch on={p.noOpen} onChange={(v) => set({ noOpen: v })} /></div>
        <button onClick={() => setTab('data')} className="w-full flex items-center gap-3 px-4 py-3.5 text-start"><span className="text-2xl w-8 text-center">💾</span><span className="flex-1 font-semibold">{T('البيانات والنسخ الاحتياطي', 'Data & backup')}</span><span className="text-xl">‹</span></button>
      </div>
    </div>
  )
}
