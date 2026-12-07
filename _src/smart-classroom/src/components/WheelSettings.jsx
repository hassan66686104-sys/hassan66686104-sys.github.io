// Wheel-only display settings (floor, curtains, badge, colors, motion).
// Opened from inside the wheel itself; kept out of the general settings page.
import { usePrefs, FLOORS, CURTAINS, PALETTES } from '../lib/prefs'

const Chip = ({ on, onClick, children }) => (
  <button onClick={onClick} className={`pressable px-3 py-1.5 rounded-xl text-sm border-2 transition ${on ? 'border-brand-700 bg-brand-50 text-brand-900 font-bold' : 'border-slate-200 bg-white text-slate-600'}`}>{children}</button>
)
const Switch = ({ on, onChange }) => (
  <button onClick={() => onChange(!on)} className={`w-12 h-7 rounded-full p-0.5 transition ${on ? 'bg-brand-700' : 'bg-slate-300'}`} role="switch" aria-checked={on}><span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? '-translate-x-5' : ''}`} /></button>
)
const Sec = ({ icon, title, children }) => (
  <div>
    <div className="flex items-center gap-2 mb-1.5"><span className="text-xl">{icon}</span><span className="font-bold text-sm text-slate-700">{title}</span></div>
    <div className="flex flex-wrap gap-1.5 ps-7">{children}</div>
  </div>
)

export default function WheelSettings({ onClose }) {
  const [p, set] = usePrefs()
  const en = p.lang === 'en'
  const T = (a, b) => (en ? b : a)
  const L = (o) => (en ? o.en : o.ar)
  return (
    <div className="fixed inset-0 z-[90] bg-black/55 grid place-items-center p-4 fade-in" onClick={onClose}>
      <div className="pop-in bg-white rounded-3xl w-full max-w-sm max-h-[85vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white/95 backdrop-blur px-4 py-3 flex items-center justify-between border-b border-slate-100 z-10">
          <div className="font-extrabold text-slate-800">🎡 {T('إعدادات العجلة', 'Wheel settings')}</div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 text-slate-500">✕</button>
        </div>
        <div className="p-4 space-y-4">
          <Sec icon="🟫" title={T('الأرضية', 'Floor')}>
            {Object.entries(FLOORS).map(([k, f]) => <Chip key={k} on={p.floor === k} onClick={() => set({ floor: k })}><span className="inline-block w-4 h-4 rounded align-middle ms-1" style={{ background: f.css }} /> {L(f)}</Chip>)}
          </Sec>
          <Sec icon="🎭" title={T('الستائر', 'Curtains')}>
            {Object.entries(CURTAINS).map(([k, c]) => <Chip key={k} on={p.curtains === k} onClick={() => set({ curtains: k })}><span className="inline-block w-4 h-4 rounded align-middle ms-1" style={{ background: c.a }} /> {L(c)}</Chip>)}
          </Sec>
          <Sec icon="🪪" title={T('حجم الشارة', 'Badge size')}>
            {[['sm', 'صغير', 'Small'], ['md', 'متوسط', 'Medium'], ['lg', 'كبير', 'Large']].map(([k, a, b]) => <Chip key={k} on={p.badgeSize === k} onClick={() => set({ badgeSize: k })}>{T(a, b)}</Chip>)}
          </Sec>
          <Sec icon="📍" title={T('موضع الشارة', 'Badge position')}>
            <Chip on={p.badgePos === 'bottom'} onClick={() => set({ badgePos: 'bottom' })}>{T('أسفل العجلة', 'Below the wheel')}</Chip>
            <Chip on={p.badgePos === 'top'} onClick={() => set({ badgePos: 'top' })}>{T('أعلى العجلة', 'Above the wheel')}</Chip>
          </Sec>
          <Sec icon="🎨" title={T('الألوان الافتراضية', 'Default colors')}>
            {Object.entries(PALETTES).map(([k, pl]) => <Chip key={k} on={p.palette === k} onClick={() => set({ palette: k })}><span className="inline-flex align-middle ms-1">{pl.list.slice(0, 5).map((c) => <i key={c} className="w-3 h-3 inline-block" style={{ background: c }} />)}</span> {L(pl)}</Chip>)}
          </Sec>
          <div className="flex items-center gap-3"><span className="text-xl">🐢</span><span className="flex-1 font-semibold text-sm text-slate-700">{T('تباطؤ بطيء للعجلة', 'Slow deceleration')}</span><Switch on={p.slow} onChange={(v) => set({ slow: v })} /></div>
          <div className="flex items-center gap-3"><span className="text-xl">🎬</span><span className="flex-1 font-semibold text-sm text-slate-700">{T('إيقاف فتح الستائر', 'Disable opening curtains')}</span><Switch on={p.noOpen} onChange={(v) => set({ noOpen: v })} /></div>
        </div>
      </div>
    </div>
  )
}
