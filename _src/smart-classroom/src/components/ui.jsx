import { useEffect } from 'react'
import { initials } from '../lib/utils'
import { Icon, iconize } from './Icon'

export function Btn({ variant = 'default', size = 'md', className = '', ...p }) {
  const v = {
    default: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50',
    primary: 'bg-brand-600 text-white hover:bg-brand-700 border border-brand-600',
    danger: 'bg-white border border-red-200 text-red-600 hover:bg-red-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
    dark: 'bg-slate-800 text-white hover:bg-slate-900',
  }[variant]
  const s = { sm: 'px-2.5 py-1 text-xs', md: 'px-3.5 py-2 text-sm', lg: 'px-5 py-2.5 text-base' }[size]
  const { children, ...rest } = p
  return <button type="button" className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${v} ${s} ${className}`} {...rest}>{iconize(children)}</button>
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-sm fade-in" onPointerDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`bg-white w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl shadow-2xl pop-in`}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100">
          <h3 className="font-bold text-slate-800">{title}</h3>
          <button onClick={onClose} className="w-10 h-10 -m-1 rounded-full hover:bg-slate-100 text-slate-500 text-lg" style={{ touchAction: 'manipulation' }} aria-label="إغلاق">✕</button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-slate-100 flex gap-2 justify-end flex-wrap">{footer}</div>}
      </div>
    </div>
  )
}

export function Drawer({ open, onClose, children, title, teal }) {
  useEffect(() => {
    if (!open) return
    const k = (e) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-40 flex" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="absolute inset-0 bg-slate-900/30 fade-in" onClick={onClose} />
      <aside className="relative mr-auto h-full w-full sm:w-[480px] lg:w-[560px] bg-slate-50 shadow-2xl flex flex-col slide-in" style={teal ? { background: "radial-gradient(circle at 20% 0%,#0f6f86,#0f6f86 40%,#0b4260)", paddingTop: 'env(safe-area-inset-top)' } : undefined}>
        <div className={teal ? 'flex items-center justify-between px-5 py-3 text-white' : 'flex items-center justify-between px-5 py-3 bg-white border-b border-slate-200'} style={teal ? { background: 'rgba(255,255,255,.16)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', borderBottom: '1px solid rgba(255,255,255,.35)' } : undefined}>
          <h3 className={teal ? 'font-bold text-lg' : 'font-bold text-slate-800'}>{title}</h3>
          <button onClick={onClose} className={teal ? 'w-9 h-9 rounded-full bg-white/20 text-white text-lg' : 'w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500'} aria-label="إغلاق">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto" style={teal ? { background: 'linear-gradient(180deg,#0b4260,#0b4260 28%,#e8f3f4 28.1%)' } : undefined}>{children}</div>
      </aside>
    </div>
  )
}

// Decode each photo once into a stable blob URL so images never flicker or reload on re-render.
const photoCache = new Map()
export function photoSrc(p) {
  if (!p || !p.startsWith('data:')) return p
  const key = p.length + ':' + p.slice(-48)
  let u = photoCache.get(key)
  if (!u) {
    try { const [h, b] = p.split(','); const bin = atob(b); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); u = URL.createObjectURL(new Blob([a], { type: /:(.*?);/.exec(h)[1] })) } catch { u = p }
    photoCache.set(key, u)
  }
  return u
}
export function Avatar({ student, size = 40, className = '' }) {
  const st = { width: size, height: size, fontSize: size * 0.36 }
  if (student?.photo) return <img src={photoSrc(student.photo)} decoding="sync" alt="" style={st} className={`rounded-full object-cover shrink-0 ${className}`} draggable={false} />
  const hue = [...(student?.full_name || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
  return (
    <div style={{ ...st, background: `hsl(${hue} 45% 88%)`, color: `hsl(${hue} 45% 30%)` }} className={`rounded-full grid place-items-center font-bold shrink-0 ${className}`}>
      {initials(student?.full_name || '?')}
    </div>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="block mb-3">
      <span className="block text-sm font-medium text-slate-600 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-slate-400 mt-1">{hint}</span>}
    </label>
  )
}
export const inputCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400'

export function Card({ className = '', children, title, actions }) {
  return (
    <section className={`bg-white rounded-2xl shadow-card border border-slate-100 ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1">
          <h4 className="font-bold text-slate-700 text-sm flex items-center gap-1.5">{typeof title === 'string' ? iconize(title) : title}</h4>
          <div className="flex gap-1.5">{actions}</div>
        </div>
      )}
      <div className="p-4 pt-2">{children}</div>
    </section>
  )
}

export function Stat({ label, value, sub, color = '#286c67', icon }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-card p-4 flex items-center gap-3">
      {icon && <div className="w-11 h-11 rounded-xl grid place-items-center text-xl" style={{ background: color + '18', color }}>{typeof icon === 'string' ? iconize(icon, '1.4rem') : icon}</div>}
      <div className="min-w-0">
        <div className="text-xs text-slate-500">{label}</div>
        <div className="text-2xl font-bold" style={{ color }}>{value}</div>
        {sub && <div className="text-xs text-slate-400 truncate">{sub}</div>}
      </div>
    </div>
  )
}

export function Progress({ value, color = '#0f6f86', h = 8 }) {
  return (
    <div className="w-full bg-slate-100 rounded-full overflow-hidden" style={{ height: h }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(100, value || 0))}%`, background: color }} />
    </div>
  )
}

export function Empty({ icon = '📭', title, children }) {
  return (
    <div className="text-center py-12 px-4 text-slate-500">
      <div className="text-5xl mb-3 text-slate-300 grid place-items-center">{typeof icon === 'string' ? iconize(icon, '3rem') : icon}</div>
      <div className="font-bold text-slate-700 mb-1">{title}</div>
      <div className="text-sm">{children}</div>
    </div>
  )
}

export function Toasts({ toasts }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 items-center pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className={`pop-in px-4 py-2.5 rounded-xl shadow-lg text-sm text-white ${t.kind === 'error' ? 'bg-red-600' : t.kind === 'success' ? 'bg-emerald-600' : 'bg-slate-800'}`}>{t.msg}</div>
      ))}
    </div>
  )
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex bg-slate-100 rounded-lg p-0.5">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={`px-2.5 py-1.5 text-xs sm:text-sm rounded-md transition whitespace-nowrap ${value === o.value ? 'bg-white shadow text-brand-700 font-semibold' : 'text-slate-600'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
