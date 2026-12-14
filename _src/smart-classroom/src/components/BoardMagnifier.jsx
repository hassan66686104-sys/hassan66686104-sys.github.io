import { useLayoutEffect, useRef } from 'react'
import './boardMagnifier.css'

const ZOOM = 2

// The board, its annotations and the locally rendered slide only. Never mirror embeds.
function copyStage(source) {
  const clone = source.cloneNode(true)
  const ids = new Map()
  clone.querySelectorAll('[id]').forEach((node, i) => {
    const old = node.id; const next = `sc-lens-item-${i}`; ids.set(old, next); node.id = next
  })
  if (ids.size) clone.querySelectorAll('*').forEach(el => {
    for (const attr of [...el.attributes]) {
      let v = attr.value.replace(/url\(['"]?#([\w:.-]+)['"]?\)/g, (match, id) => ids.has(id) ? `url(#${ids.get(id)})` : match)
      if ((attr.localName === 'href') && v.startsWith('#') && ids.has(v.slice(1))) v = `#${ids.get(v.slice(1))}`
      if (v !== attr.value) el.setAttributeNS(attr.namespaceURI, attr.name, v)
    }
  })
  clone.querySelectorAll('iframe,video,audio,object,embed').forEach(node => node.remove())
  const sourceCanvases = source.querySelectorAll('canvas')
  clone.querySelectorAll('canvas').forEach((node, i) => node.getContext('2d')?.drawImage(sourceCanvases[i], 0, 0))
  clone.style.transformOrigin = 'top left'
  return clone
}

export default function BoardMagnifier({ stage, onClose }) {
  const overlay = useRef(null), glass = useRef(null), layer = useRef(null), sample = useRef(null)
  const point = useRef(null), lastDrag = useRef(null)
  const draw = (x, y) => {
    const src = stage.current, el = overlay.current, lens = glass.current, mirror = sample.current
    if (!src || !el || !lens || !mirror) return
    const r = el.getBoundingClientRect(), content = src.getBoundingClientRect(), sc = content.width / src.offsetWidth
    if (!r.width || !content.width || !content.height) return
    const size = lens.offsetWidth, center = size / 2
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
    const inset = Math.min(center + 2, Math.min(r.width,r.height)/2)
    x = clamp(x, inset, r.width - inset); y = clamp(y, inset, r.height - inset)
    point.current = {x,y}; lens.style.transform = `translate(${x - center}px,${y - center}px)`
    lens.dataset.handleUp = y + center + 46 > r.height ? 'true' : 'false'
    lens.dataset.handleLeft = x + center + 46 > r.width ? 'true' : 'false'
    mirror.style.transform = `translate(${center-(r.left+x-content.left)*ZOOM}px,${center-(r.top+y-content.top)*ZOOM}px) scale(${sc*ZOOM})`
  }
  useLayoutEffect(() => {
    if (!stage.current) return
    const rebuild = () => {
      sample.current = copyStage(stage.current); layer.current.replaceChildren(sample.current)
      const e = overlay.current
      draw(point.current?.x ?? e.clientWidth / 2, point.current?.y ?? e.clientHeight / 2)
    }
    rebuild(); glass.current?.focus({preventScroll:true})
    const resize = new ResizeObserver(rebuild); resize.observe(overlay.current)
    const mutation = new MutationObserver(rebuild)
    mutation.observe(stage.current,{subtree:true, childList:true, attributes:true, characterData:true})
    return () => {resize.disconnect();mutation.disconnect();sample.current=null}
  }, [stage])
  const moveTo = e => {
    const r = overlay.current.getBoundingClientRect()
    draw(e.clientX-r.left,e.clientY-r.top)
  }
  return <section className="sc-board-lens-layer" ref={overlay} data-board-lens dir="rtl" aria-label="عدسة تكبير السبورة"
    onPointerDown={e => { if (e.target.closest('button')) return; e.currentTarget.setPointerCapture?.(e.pointerId); lastDrag.current=e.pointerId;moveTo(e) }}
    onPointerMove={e => {if (e.pointerType==='mouse' || lastDrag.current===e.pointerId) moveTo(e)}}
    onPointerUp={() => {lastDrag.current=null}} onPointerCancel={() => {lastDrag.current=null}}
    onKeyDown={e => {
      if (e.key==='Escape') {e.preventDefault(); e.stopPropagation();onClose();return}
      const dir={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key]
      if (dir && point.current) {e.preventDefault(); e.stopPropagation();draw(point.current.x+dir[0],point.current.y+dir[1])}
    }}>
    <div className="sc-board-lens-tip">حرّك العدسة لتكبير ما تحتها · ٢×</div>
    <div className="sc-board-lens" ref={glass} tabIndex={0} role="img" aria-label="عدسة تكبير · حرّك بالأسهم أو بالسحب">
      <span className="sc-board-lens-handle" aria-hidden="true"/><div className="sc-board-lens-glass" ref={layer} aria-hidden="true" inert=""/>
    </div>
    <button type="button" className="sc-board-lens-off" onPointerMove={e=>e.stopPropagation()} onClick={onClose}>إغلاق العدسة</button>
  </section>
}
