import { useLayoutEffect, useRef, useState } from 'react'

// Enlarge the existing visual content in place. An embed remains the same
// frame: no cloning, reading its DOM, or changing its sandbox or playback.
export default function BoardContentZoom({ stage, onClose }) {
  const [zoom, setZoom] = useState(2)
  const [point, setPoint] = useState({x: .5, y: .5})
  const close = useRef(null)
  const pan = (dx, dy) => setPoint(p => ({x: Math.max(0, Math.min(1, p.x + dx)), y: Math.max(0, Math.min(1, p.y + dy))}))
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    el.style.setProperty('--sc-content-zoom', String(zoom))
    el.style.setProperty('--sc-content-pan-x', `${-100 * (zoom - 1) * point.x}%`)
    el.style.setProperty('--sc-content-pan-y', `${-100 * (zoom - 1) * point.y}%`)
    return () => { for (const k of ['--sc-content-zoom','--sc-content-pan-x','--sc-content-pan-y']) el.style.removeProperty(k) }
  }, [stage, zoom, point])
  useLayoutEffect(() => { close.current?.focus({preventScroll:true}) }, [])
  return <section data-board-content-zoom dir="rtl" aria-label="تكبير المحتوى" className="absolute inset-x-2 bottom-2 z-[94] mx-auto flex w-fit max-w-[calc(100%-1rem)] flex-wrap items-center justify-center gap-1 rounded-xl border border-blue-300 bg-white p-1.5 text-sm font-bold text-blue-950 shadow-lg" onKeyDown={e => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); return }
    const dir = { ArrowRight:[1,0], ArrowLeft:[-1,0], ArrowDown:[0,1], ArrowUp:[0,-1] }[e.key]
    if (dir) { e.preventDefault(); e.stopPropagation(); pan(dir[0]*.2,dir[1]*.2) }
  }}>
    <span className="px-1">تكبير المحتوى</span>
    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-blue-50" aria-label="زيادة التكبير" disabled={zoom >= 3} onClick={() => setZoom(z => Math.min(3,z+.5))}>＋</button>
    <output dir="ltr" className="min-w-8 text-center" aria-live="polite">{zoom}×</output>
    <button type="button" className="min-h-11 min-w-11 rounded-lg bg-blue-50" aria-label="تقليل التكبير" disabled={zoom <= 1} onClick={() => setZoom(z => Math.max(1,z-.5))}>−</button>
    {[['→','يمين',1,0],['←','يسار',-1,0],['↓','أسفل',0,1],['↑','أعلى',0,-1]].map(([icon, name, x, y]) => <button key={name} type="button" disabled={zoom === 1} aria-label={'تحريك منطقة التكبير نحو ' + name} className="min-h-11 min-w-11 rounded-lg bg-blue-50" onClick={() => pan(x*.2,y*.2)}>{icon}</button>)}
    <button ref={close} type="button" className="min-h-11 rounded-lg bg-blue-800 px-2 text-white" onClick={onClose}>إغلاق التكبير</button>
  </section>
}
