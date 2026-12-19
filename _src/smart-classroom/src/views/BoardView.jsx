import { installPptxReveal, handlePptxReveal } from '../lib/pptxReveal'
import { registerSlideMouse } from '../lib/slideMouseActions'
import { addBoardItems, closeBoardItem, loadBoardWorkspace, saveBoardLayout } from '../lib/boardStorage'
import { toast } from '../lib/store'
import BoardMagnifier from '../components/BoardMagnifier'
import BoardContentZoom from '../components/BoardContentZoom'
import BoardQuickWheel from '../components/BoardQuickWheel'
import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react'

function IOS_TOP() { return (typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)) ? 'max(env(safe-area-inset-top), 48px)' : 'max(env(safe-area-inset-top), 8px)' }
const IOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)
const TOP = IOS_TOP()
const clampPct = (v, a, b) => Math.max(a, Math.min(b, Math.round(v * 10) / 10))
const L = (c, g) => `repeating-linear-gradient(to bottom, transparent 0, transparent ${g - 2}px, ${c} ${g - 2}px, ${c} ${g}px)`
const PAPERS = [
  { id: 'white', n: 'أبيض', bg: '#fff' },
  { id: 'ruled', n: 'مسطّر', bg: `${L('#93c5fd', 56)}, #fff` },
  { id: 'grid', n: 'مربعات', bg: `repeating-linear-gradient(to right, transparent 0, transparent 38px, #bfdbfe 38px, #bfdbfe 40px), repeating-linear-gradient(to bottom, transparent 0, transparent 38px, #bfdbfe 38px, #bfdbfe 40px), #fff` },
  { id: 'dots', n: 'نقاط', bg: 'radial-gradient(#94a3b8 3px, transparent 3.5px) 0 0/40px 40px, #fff' },
  { id: 'sticky', n: 'ستيكي نوت', bg: 'linear-gradient(to bottom, #f5c518 0, #f5c518 70px, #fde047 70px, #fef08a 100%)' },
  { id: 'cream', n: 'كريمي', bg: '#fef3c7' },
  { id: 'blue', n: 'أزرق', bg: '#dbeafe' },
  { id: 'green', n: 'أخضر', bg: '#dcfce7' },
  { id: 'pink', n: 'وردي', bg: '#fce7f3' },
  { id: 'chalk', n: 'سبورة خضراء', bg: '#14532d' },
  { id: 'black', n: 'أسود', bg: '#111827' },
]
const W = 1280, H = 720
const COLORS = ['#111827', '#dc2626', '#2563eb', '#16a34a', '#f59e0b', '#ffffff']
// Uploaded HTML (blob:) runs in an opaque origin: scripts work but cannot reach the app session, storage or parent.
// Remote sites stay on their own origin; the sandbox blocks them from navigating our top window.
const siteSandbox = (u) => (u.startsWith('blob:') || new URL(u).origin === location.origin ? 'allow-scripts' : 'allow-scripts allow-same-origin allow-forms allow-popups')
const BOARD = {id:'wb',kind:'board',name:'سبورة'}
const mediaTool = kind => ['video','pdf','audio','pptx','site'].includes(kind) ? 'hand' : 'pen'
const boardItemId = () => crypto.randomUUID()
function runtimeBoardItem(row, urls) {
  if (!row.blob || row.kind==='pptx') return row
  const url=URL.createObjectURL(row.blob)
  urls.set(row.id,url)
  return {...row,url}
}

const kindOf = (f) => {
  const n = (f.name || '').toLowerCase(), t = f.type || ''
  if (n.endsWith('.pptx')) return 'pptx'
  if (n.endsWith('.html') || n.endsWith('.htm')) return 'site'
  if (t.startsWith('image/')) return 'image'
  if (t.startsWith('video/')) return 'video'
  if (t.startsWith('audio/')) return 'audio'
  if (t === 'application/pdf' || n.endsWith('.pdf')) return 'pdf'
  return 'file'
}
const I = ({ d, s = 22 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
const ic = {
  pen: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" /></>,
  hl: <><path d="M20 3l-8 8-3 3-4 4v3h3l4-4 3-3z" /><path d="M14 8l4 4" /></>,
  eraser: <><path d="M20 20H9l-5-5a2 2 0 010-3l8-8a2 2 0 013 0l5 5a2 2 0 010 3l-8 8" /><path d="M7 11l6 6" /></>,
  hand: <><path d="M9 11V5a1.5 1.5 0 013 0v5M12 10V4a1.5 1.5 0 013 0v7M15 11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7h-1a6 6 0 01-5-3l-2-4a1.5 1.5 0 012.4-1.7L9 15" /></>,
  undo: <><path d="M3 7v6h6" /><path d="M3 13a9 9 0 0115 -5.7 9 9 0 013 6.7" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  back: <><path d="M9 6l6 6-6 6" /></>,
  prev: <><path d="M9 6l6 6-6 6" /></>,
  next: <><path d="M15 6l-6 6 6 6" /></>,
  board: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20l4-4 4 4" /></>,
  x: <><path d="M18 6L6 18M6 6l12 12" /></>,
  paper: <><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  full: <><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></>,
  split: <><rect x="3" y="4" width="8" height="16" rx="1.5" /><rect x="13" y="4" width="8" height="16" rx="1.5" /></>,
  swap: <><path d="M17 2l4 4-4 4" /><path d="M21 6H8" /><path d="M7 22l-4-4 4-4" /><path d="M3 18h13" /></>,
  rotate: <><rect x="3" y="4" width="18" height="7" rx="1.5" /><rect x="3" y="13" width="18" height="7" rx="1.5" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 4 5.7 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.7-4-9s1.5-6.4 4-9z" /></>,
}

// One pane of a split board: its own scaled stage, annotation canvas and pptx renderer.
// Annotations stay in the shared store keyed by item id, so marks made in single view show here and back.
function Pane({ pid, basis, item, items, onPick, tool, color, hlColor, hlAlpha, size, esize, store, undoRef, focused, onFocus, registerApi, slideReport, resumeSlide }) {
  const wrapP = useRef(null), stage = useRef(null), cv = useRef(null), ppt = useRef(null), pptHost = useRef(null)
  const [scale, setScale] = useState(1)
  const [slide, setSlide] = useState({ i: 0, n: 0 })
  const [busy, setBusy] = useState('')
  const slideRef = useRef({ i: 0, n: 0 })
  const key = () => item.id + ':' + (item.kind === 'pptx' ? slideRef.current.i : 0)
  useEffect(() => { const el = wrapP.current; if (!el) return
    const f = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H) || 1)
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect() }, [])
  const saveCv = () => { const c = cv.current; if (c) store.current[key()] = c.toDataURL() }
  const loadCv = useCallback(() => {
    const c = cv.current; if (!c) return
    const x = c.getContext('2d'); x.clearRect(0, 0, W, H)
    const u = store.current[key()]
    if (u) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0); im.src = u }
  }, [item.id, slide.i])
  useEffect(() => {
    if (item.kind !== 'pptx') { slideRef.current = { i: 0, n: 0 }; setSlide({ i: 0, n: 0 }); return }
    let dead = false
    const host = pptHost.current; if (!host) return
    host.innerHTML = ''
    setBusy('جارٍ تحميل العرض…')
    import('pptx-preview').then(async ({ init }) => {
      const bytes = await item.blob.arrayBuffer()
      if (dead) return
      const p = init(host, { width: W, height: H, mode: 'slide' })
      ppt.current = p
      await p.preview(bytes)
      if (dead) return
      installPptxReveal(p,pptHost.current)
      const cursor = Math.min(Math.max(0,p.slideCount-1), resumeSlide || 0)
      if (cursor) { try { p.renderSingleSlide(cursor) } catch {} }
      slideRef.current = { i: p.currentIndex ?? cursor, n: p.slideCount }
      setSlide({ ...slideRef.current }); setBusy(''); loadCv()
    }).catch((e) => { if (!dead) setBusy('تعذّر فتح العرض: ' + (e.message || '')) })
    return () => { dead = true; try { ppt.current?.destroy() } catch {}; ppt.current = null }
  }, [item.id])
  useEffect(() => { loadCv() }, [item.id, loadCv])
  useEffect(() => { slideReport(pid, slide, item.id) }, [slide])
  const go = (d) => {
    const p = ppt.current; if (!p) return
    saveCv()
    try { d > 0 ? p.renderNextSlide() : p.renderPreSlide() } catch {}
    slideRef.current = { i: p.currentIndex, n: p.slideCount }; setSlide({ ...slideRef.current })
    loadCv()
  }
  useEffect(()=>registerSlideMouse(stage.current,{host:()=>pptHost.current,present:()=>item.kind==='pptx'&&!busy,position:()=>slideRef.current,go}))
  const drawing = useRef(null), tapInfo = useRef(null), hlSnap = useRef(null), hlPts = useRef(null)
  const pt = (e) => { const r = cv.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H] }
  const setStroke = (x) => { x.lineCap = x.lineJoin = 'round'; x.globalAlpha = tool === 'hl' ? hlAlpha / 100 : 1; x.lineWidth = tool === 'eraser' ? esize : tool === 'hl' ? size * 3 : size; x.strokeStyle = tool === 'hl' ? hlColor : color; x.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over' }
  const down = (e) => {
    if (tool === 'hand') return
    e.preventDefault(); cv.current.setPointerCapture?.(e.pointerId)
    const k = key(); (undoRef.current[k] ||= []).push(cv.current.toDataURL()); if (undoRef.current[k].length > 25) undoRef.current[k].shift()
    drawing.current = pt(e); tapInfo.current = { x: e.clientX, y: e.clientY, t: Date.now(), k }
    const x = cv.current.getContext('2d'); const [px, py] = drawing.current
    if (tool === 'hl') { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cv.current, 0, 0); hlSnap.current = c; hlPts.current = [[px, py]] }
    x.save(); setStroke(x); x.beginPath(); x.arc(px, py, (tool === 'eraser' ? esize : tool === 'hl' ? size * 3 : size) / 2, 0, 7); x.fillStyle = tool === 'eraser' ? '#000' : tool === 'hl' ? hlColor : color; x.fill(); x.restore()
  }
  const move = (e) => {
    if (!drawing.current) return
    const x = cv.current.getContext('2d'); const [a, b] = drawing.current; const [px, py] = pt(e)
    if (tool === 'hl' && hlSnap.current) {
      const evs = e.nativeEvent?.getCoalescedEvents?.() || []
      if (evs.length > 1) { hlPts.current.push(...evs.slice(0, -1).map((ev) => { const r = cv.current.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H] })) }
      hlPts.current.push([px, py])
      x.clearRect(0, 0, W, H); x.drawImage(hlSnap.current, 0, 0)
      x.save(); setStroke(x); x.beginPath()
      const pts = hlPts.current; x.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1])
      x.stroke(); x.restore(); drawing.current = [px, py]; return
    }
    x.save(); setStroke(x); x.beginPath(); x.moveTo(a, b); x.lineTo(px, py); x.stroke(); x.restore(); drawing.current = [px, py]
  }
  const up = (e) => {
    if (!drawing.current) return
    drawing.current = null
    hlSnap.current = null; hlPts.current = null
    const t = tapInfo.current; tapInfo.current = null
    if (t && item.kind === 'pptx' && e.type === 'pointerup' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && Date.now() - t.t < 300) {
      const u = undoRef.current[t.k]?.pop(); const x = cv.current.getContext('2d'); x.clearRect(0, 0, W, H)
      const r = cv.current.getBoundingClientRect(); const left = (e.clientX - r.left) / r.width < 0.5
      if (u) { const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0); saveCv(); go(left ? 1 : -1) }; im.src = u } else { saveCv(); go(left ? 1 : -1) }
      return
    }
    saveCv()
  }
  const doUndo = () => { const s = undoRef.current[key()]; if (!s?.length) return; const u = s.pop(); const x = cv.current.getContext('2d'); x.clearRect(0, 0, W, H); const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0); saveCv() }; im.src = u }
  const clear = () => { const k = key(); (undoRef.current[k] ||= []).push(cv.current.toDataURL()); cv.current.getContext('2d').clearRect(0, 0, W, H); saveCv() }
  useEffect(() => { registerApi(pid, { go, position: () => slideRef.current, undo: doUndo, clear, isPptx: () => item.kind === 'pptx', stageEl: () => stage.current }) })
  return (
    <div ref={wrapP} dir="ltr" data-board-pane={pid} onPointerDown={onFocus} style={{ position: 'relative', overflow: 'hidden', minWidth: 0, minHeight: 0, flex: `0 1 ${basis}`, display: 'grid', placeItems: 'center', boxShadow: focused ? 'inset 0 0 0 4px #f59e0b' : 'inset 0 0 0 1px #93c5fd' }}>
      <select data-pane-picker={pid} dir="rtl" value={item.id} onChange={(e) => onPick(e.target.value)} onPointerDown={(e) => e.stopPropagation()} aria-label="محتوى هذا القسم" style={{ position: 'absolute', top: 6, left: 6, zIndex: 30, maxWidth: '58%', height: 32, borderRadius: 9999, border: '1.5px solid rgba(37,99,235,.35)', background: 'rgba(255,255,255,.9)', color: '#1e3a5f', fontWeight: 800, fontSize: 13, padding: '0 8px', boxShadow: '0 2px 8px rgba(18,60,115,.14)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
        {items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
      <div style={{ width: W * scale, height: H * scale }}>
        <div ref={stage} data-board-stage data-slide-mouse-page={item.kind==='pptx'?item.id+':'+slide.i:undefined} data-board-pointable={item.kind==='board'?'board':item.kind==='pptx'&&slide.n>0?'pptx':undefined} style={{ width: W, height: H, transform: `scale(${scale}) translate(var(--sc-content-pan-x, 0px), var(--sc-content-pan-y, 0px)) scale(var(--sc-content-zoom, 1))`, transformOrigin: 'top left', position: 'relative', background: item.kind === 'board' ? (PAPERS.find((x) => x.id === item.paper) || PAPERS[0]).bg : '#fff', overflow: 'hidden' }}>
          {item.kind === 'pptx' && <div ref={pptHost} className="sc-pptx" style={{ position: 'absolute', inset: 0 }} />}
          {item.kind === 'site' && <iframe src={item.url} title={item.name} loading="lazy" sandbox={siteSandbox(item.url)} referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />}
          {item.kind === 'image' && <img src={item.url} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />}
          {item.kind === 'video' && <video src={item.url} controls playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#000' }} />}
          {item.kind === 'audio' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><audio src={item.url} controls /></div>}
          {item.kind === 'pdf' && <iframe src={item.url} title={item.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />}
          {item.kind === 'file' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 34, color: '#334155' }}><div>{item.name}<div style={{ fontSize: 24, marginTop: 16 }}>هذا النوع من الملفات لا يُعرض داخل الموقع. <a href={item.url} download={item.name} style={{ color: '#2563eb', textDecoration: 'underline' }}>تنزيل</a></div></div></div>}
          <canvas ref={cv} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: tool === 'hand' ? 'auto' : 'none', pointerEvents: tool === 'hand' ? 'none' : 'auto', cursor: 'crosshair' }} />
          {item.kind === 'pptx' && slide.n > 0 && tool === 'hand' && <div onClick={(e) => { if (handlePptxReveal(pptHost.current,e)) return; const r = e.currentTarget.getBoundingClientRect(); go((e.clientX - r.left) / r.width < 0.5 ? 1 : -1) }} style={{ position: 'absolute', inset: 0, zIndex: 4 }} />}
          {busy && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 34, color: '#334155', background: 'rgba(255,255,255,.85)' }}>{busy}</div>}
        </div>
      </div>
      {item.kind === 'pptx' && slide.n > 0 && (
        <div dir="rtl" data-pane-slidenav={pid} style={{ position: 'absolute', bottom: 8, left: '50%', transform: 'translateX(-50%)', zIndex: 31, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 9999, padding: '4px 8px', background: 'rgba(255,255,255,.88)', border: '1.5px solid rgba(37,99,235,.3)', boxShadow: '0 2px 10px rgba(18,60,115,.2)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }} onPointerDown={(e) => e.stopPropagation()}>
          <button type="button" aria-label="الشريحة السابقة في هذا القسم" onClick={() => go(-1)} style={{ width: 34, height: 34, borderRadius: 9999, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.92)', color: '#1f6fc5', border: '1.5px solid rgba(37,99,235,.3)' }}><I d={ic.prev} s={18} /></button>
          <span dir="ltr" style={{ fontWeight: 800, color: '#1e3a5f', fontSize: 14, minWidth: 44, textAlign: 'center' }} className="tabular-nums">{slide.i + 1} / {slide.n}</span>
          <button type="button" aria-label="الشريحة التالية في هذا القسم" onClick={() => go(1)} style={{ width: 34, height: 34, borderRadius: 9999, display: 'grid', placeItems: 'center', background: 'linear-gradient(160deg,#3b82d6,#1f6fc5)', color: '#fff', boxShadow: '0 2px 6px rgba(31,111,197,.35)' }}><I d={ic.next} s={18} /></button>
        </div>
      )}
    </div>
  )
}

export default function BoardView({ onBack, backLabel, active, quickModel, changeTeam, awardParticipation, storageOwner, remoteBoard }) {
  const [items, setItems] = useState([BOARD])
  const [cur, setCur] = useState('wb')
  const [tool, setTool] = useState('pen') // pen | hl | eraser | hand
  const [color, setColor] = useState('#2563eb')
  const [hlAlpha, setHlAlpha] = useState(18)
  const [hlColor, setHlColor] = useState('#fde047')
  const [size, setSize] = useState(5)
  const [esize, setEsize] = useState(8)
  const [lens, setLens] = useState(false)
  const [focusRect, setFocusRect] = useState(null) // {cx,cy in % of wrap, r in % of wrap width}
  const [focusDim, setFocusDim] = useState(72) // dimmed overlay opacity %
  const focusBox = useRef(null)
  const [focusSize, setFocusSize] = useState({ w: 1, h: 1 })
  useLayoutEffect(() => {
    if (!focusRect || !focusBox.current) return
    const el = focusBox.current
    const fit = () => setFocusSize({ w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight) })
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [focusRect !== null])
  const focusDrag = useRef(null)
  const [panel, setPanel] = useState(null)
  const pick = (t) => { if (t === 'paper') { setPanel(panel === 'paper' ? null : 'paper'); return }
    if (tool === t && (t === 'pen' || t === 'hl' || t === 'eraser')) setPanel(panel === t ? null : t); else { setTool(t); setPanel(t === 'hand' ? null : t) } }
  const [slide, setSlide] = useState({ i: 0, n: 0 })
  const [busy, setBusy] = useState('')
  const [full, setFull] = useState(false)
  const [tools, setTools] = useState(false)
  const [split, setSplit] = useState(false)
  const [cur2, setCur2] = useState('wb')
  const [layoutDir, setLayoutDir] = useState('row') // row = جنبًا إلى جنب، col = فوق وتحت
  const [ratio, setRatio] = useState(0.5)
  const [focusPane, setFocusPane] = useState('a')
  const paneApi = useRef({})
  const [slideMap, setSlideMap] = useState({ a: { i: 0, n: 0 }, b: { i: 0, n: 0 } })
  const registerApi = (pid, api) => { paneApi.current[pid] = api }
  const positions = useRef({}), [positionChange,setPositionChange] = useState(0)
  const rememberSlide = (pid,id,slide) => {
    const key=pid+':'+id
    if (positions.current[key]===slide) return
    positions.current={...positions.current,[key]:slide}; setPositionChange(n=>n+1)
  }
  const slideReport = (pid, s, id) => {
    setSlideMap(m=>m[pid]===s?m:{...m,[pid]:s})
    if (s.n>0) rememberSlide(pid,id,s.i)
  }
  const urls = useRef(new Map()), alive = useRef(false), changing = useRef(false)
  const [workspace,setWorkspace] = useState(storageOwner?'loading':'session')
  const [savingItems,setSavingItems] = useState(false)
  const canEditItems = !savingItems && (workspace==='ready'||workspace==='session')

  const [siteOpen, setSiteOpen] = useState(false)
  const siteUrl = useRef(null)
  const dragRef = useRef(null)
  const shellRef = useRef(null), shellDrag = useRef(null), topGapEl = useRef(null), bottomGapEl = useRef(null)
  const [topGap, setTopGap] = useState(null)
  const [bottomGap, setBottomGap] = useState(null)
  const [boardMeasure, setBoardMeasure] = useState({ min: 110, max: 640, actual: 0, maxGap: 0, top: 0, bottom: 0 })
  const boardBounds = useCallback(() => {
    if (!wrap.current?.clientHeight || !topGapEl.current || !bottomGapEl.current) return null
    const actual = Math.round(wrap.current.getBoundingClientRect().height)
    const top = Math.round(topGapEl.current.getBoundingClientRect().height)
    const bottom = Math.round(bottomGapEl.current.getBoundingClientRect().height)
    const max = actual + top + bottom, min = Math.min(max, split ? 174 : 125)
    return { actual, top, bottom, max, min, maxGap: max - min }
  }, [split])
  useLayoutEffect(() => {
    if (full || !active || !shellRef.current) return
    const update = () => {
      const current = boardBounds()
      if (!current) return
      setBoardMeasure(old => old.actual === current.actual && old.top === current.top && old.bottom === current.bottom ? old : current)
    }
    update()
    const ro = new ResizeObserver(update)
    if (wrap.current) ro.observe(wrap.current)
    if (topGapEl.current) ro.observe(topGapEl.current)
    if (bottomGapEl.current) ro.observe(bottomGapEl.current)
    return () => { ro.disconnect(); shellDrag.current = null }
  }, [active, full, boardBounds])
  const resizeEdge = (edge, gap, bounds = boardBounds()) => {
    if (!bounds) return
    const other = edge === 'top' ? bounds.bottom : bounds.top
    const value = Math.round(Math.max(0, Math.min(bounds.maxGap - other, gap)))
    if (edge === 'top') setTopGap(value); else setBottomGap(value)
  }
  const beginShellResize = edge => e => {
    if (e.button !== 0 || !e.isPrimary) return
    const bounds = boardBounds()
    if (!bounds) return
    e.preventDefault(); e.stopPropagation()
    if (e.pointerType === 'mouse') e.currentTarget.focus({ preventScroll: true })
    e.currentTarget.setPointerCapture(e.pointerId)
    shellDrag.current = { id: e.pointerId, y: e.clientY, edge, start: edge === 'top' ? bounds.top : bounds.bottom, bounds }
  }
  const moveShellResize = e => {
    const drag = shellDrag.current
    if (!drag || drag.id !== e.pointerId) return
    e.preventDefault(); e.stopPropagation()
    if (Math.abs(e.clientY - drag.y) > 1) resizeEdge(drag.edge, drag.start + e.clientY - drag.y, drag.bounds)
  }
  const endShellResize = e => { if (shellDrag.current?.id === e.pointerId) shellDrag.current = null }
  const keyShellResize = edge => e => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
    e.preventDefault(); e.stopPropagation()
    const b = boardBounds()
    if (!b) return
    const gap = edge === 'top' ? b.top : b.bottom, other = edge === 'top' ? b.bottom : b.top
    resizeEdge(edge, e.key === 'Home' ? b.maxGap - other : e.key === 'End' ? 0 : gap + (e.key === 'ArrowUp' ? -24 : 24), b)
  }
  const [toolbarHeight, setToolbarHeight] = useState(0)
  const toolbar = useRef(null)
  useLayoutEffect(() => {
    if (!full || !tools || !toolbar.current) return
    const el = toolbar.current
    const measure = () => setToolbarHeight(el.offsetHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [full, tools])
  const toggleFull = () => { const on = !full; setFull(on); setTools(false); setPanel(null); try { if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen?.() } catch {} }
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setFull(false) }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  const wrap = useRef(null), stage = useRef(null), cv = useRef(null), ppt = useRef(null), pptHost = useRef(null), fileIn = useRef(null)
  const [scale, setScale] = useState(1)
  const store = useRef({}) // key -> dataURL
  const undo = useRef({}) // key -> [dataURL]
  const slideRef = useRef({ i: 0, n: 0 })
  const item = items.find((x) => x.id === cur) || items[0]
  const item2 = items.find((x) => x.id === cur2) || items[0]
  const focusItem = split ? (focusPane === 'a' ? item : item2) : item
  useEffect(() => { setLens(false); setFocusRect(null) }, [cur, cur2, split, focusPane, active, quickModel.classId])
  const lensSupported = ['board','image','pptx'].includes(focusItem.kind)
  const zoomSupported = ['site','video'].includes(focusItem.kind)
  const lensStage = { get current() { if (split) return paneApi.current[focusPane]?.stageEl() || null; return stage.current } }
  const closeLens = () => {setLens(false);requestAnimationFrame(() => wrap.current?.querySelector('[data-board-wheel-toggle]')?.focus())}
  const openLens = () => { setPanel(null); setLens(true) }
  const navGo = (d) => { if (split) paneApi.current[focusPane]?.go(d); else go(d) }
  const navInfo = split ? { kind: focusItem.kind, ...slideMap[focusPane] } : { kind: item.kind, ...slide }
  const currentLayout = () => ({cur,cur2,split,layoutDir,ratio,focusPane,tool,topGap,positions:positions.current})
  useEffect(() => {
    let cancelled=false
    alive.current=true
    if (storageOwner) loadBoardWorkspace(storageOwner).then(({items:rows,layout})=>{
      if (cancelled) return
      const prepared=rows.map(row=>runtimeBoardItem(row,urls.current))
      const ids=new Set(['wb',...prepared.map(row=>row.id)])
      const restore = id=>ids.has(id)?id:'wb'
      const first=restore(layout.cur), second=restore(layout.cur2)
      positions.current=layout.positions && typeof layout.positions==='object' ? layout.positions : {}
      setItems([BOARD,...prepared]); setCur(first);setCur2(second)
      setSplit(layout.split===true);setLayoutDir(layout.layoutDir==='column'?'column':layout.layoutDir==='col'?'col':'row')
      if (typeof layout.ratio==='number') setRatio(Math.min(.78,Math.max(.22,layout.ratio)))
      if (layout.focusPane==='b') setFocusPane('b')
      if (['pen','eraser','hand'].includes(layout.tool)) setTool(layout.tool)
      if (Number.isFinite(layout.topGap)) setTopGap(Math.max(0,layout.topGap))
      setWorkspace('ready')
    }).catch(()=>{if(!cancelled){setWorkspace('unavailable');toast('تعذّر فتح الملفات المحفوظة على هذا الجهاز. أعد فتح التطبيق للمحاولة دون مسح البيانات.','error')}})
    return ()=>{cancelled=true;alive.current=false;for(const url of urls.current.values()) URL.revokeObjectURL(url);urls.current.clear()}
  }, [storageOwner])
  useEffect(() => {
    if (workspace!=='ready' || !storageOwner || savingItems) return
    saveBoardLayout(storageOwner,currentLayout()).catch(()=>{})
  }, [storageOwner,workspace,savingItems,cur,cur2,split,layoutDir,ratio,focusPane,tool,topGap,positionChange])
  const openBoardItems = async entries => {
    if (!canEditItems || changing.current || !entries.length) return
    changing.current=true; setSavingItems(true)
    const target=split&&focusPane==='b'?'cur2':'cur', choice=entries[0].id, nextTool=mediaTool(entries[0].kind)
    try {
      if (storageOwner) await addBoardItems(storageOwner,entries,{...currentLayout(),[target]:choice,tool:nextTool})
      if (!alive.current) return
      const prepared=entries.map(row=>runtimeBoardItem(row,urls.current))
      saveCv();setItems(prev=>[...prev,...prepared]);if(target==='cur2')setCur2(choice);else setCur(choice);setTool(nextTool);setSiteOpen(false)
    } catch (error) {
      if (alive.current) toast(error?.name==='QuotaExceededError'?'لا توجد مساحة كافية لحفظ هذه الملفات. لم تُحذف العروض الموجودة.':'تعذّر حفظ العرض على هذا الجهاز. لم تُحذف العروض الموجودة.','error')
    } finally { changing.current=false;if(alive.current)setSavingItems(false) }
  }
  const addSite = () => {
    const raw=(siteUrl.current?.value||'').trim();if(!raw)return
    if (/^(file:|[a-z]:[\\/]|\\\\|\/)/i.test(raw)) {
      toast('هذا ملف على جهازك. افتحه من «إضافة ملف» واختر ملف HTML، بدل لصق مساره هنا.','error'); return
    }
    const candidate=/^https?:\/\//i.test(raw)?raw:'https://'+raw
    try {
      const url=new URL(candidate)
      if (!['http:','https:'].includes(url.protocol)||url.username||url.password) throw new Error()
      openBoardItems([{id:boardItemId(),kind:'site',url:url.href,name:url.hostname,created:Date.now()}])
    } catch { toast('أدخل رابط موقع صالحًا.','error') }
  }
  const key = () => item.id + ':' + (item.kind === 'pptx' ? slideRef.current.i : 0)

  useEffect(() => {
    const el = wrap.current; if (!el) return
    const f = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H) || 1)
    f(); const ro = new ResizeObserver(f); ro.observe(el); window.addEventListener('resize', f)
    return () => { ro.disconnect(); window.removeEventListener('resize', f) }
  }, [])

  const saveCv = () => { const c = cv.current; if (c) store.current[key()] = c.toDataURL() }
  const loadCv = useCallback(() => {
    const c = cv.current; if (!c) return
    const x = c.getContext('2d'); x.clearRect(0, 0, W, H)
    const u = store.current[key()]
    if (u) { const im = new Image(); im.onload = () => x.drawImage(im, 0, 0); im.src = u }
  }, [cur, items])

  // pptx render
  useEffect(() => {
    if (split) return
    if (item.kind !== 'pptx') { slideRef.current = { i: 0, n: 0 }; setSlide({ i: 0, n: 0 }); return }
    let dead = false
    const host = pptHost.current; if (!host) return
    host.innerHTML = ''
    setBusy('جارٍ تحميل العرض…')
    import('pptx-preview').then(async ({ init }) => {
      const bytes = await item.blob.arrayBuffer()
      if (dead) return
      const p = init(host, { width: W, height: H, mode: 'slide' })
      ppt.current = p
      await p.preview(bytes)
      if (dead) return
      installPptxReveal(p,pptHost.current)
      const start = Math.min(Math.max(0,p.slideCount-1), positions.current['single:'+item.id] || 0)
      if (start > 0) { try { p.renderSingleSlide(start) } catch {} }
      slideRef.current = { i: p.currentIndex ?? start, n: p.slideCount }
      setSlide({ ...slideRef.current }); setBusy(''); loadCv()
    }).catch((e) => { if (!dead) setBusy('تعذّر فتح العرض: ' + (e.message || '')) })
    return () => { dead = true; try { ppt.current?.destroy() } catch {}; ppt.current = null }
  }, [cur, split])
  useEffect(() => { loadCv() }, [cur, loadCv, split])

  const go = (d) => {
    const p = ppt.current; if (!p) return
    saveCv()
    try { d > 0 ? p.renderNextSlide() : p.renderPreSlide() } catch {}
    slideRef.current = { i: p.currentIndex, n: p.slideCount }; setSlide({ ...slideRef.current })
    rememberSlide('single',cur,p.currentIndex)
    loadCv()
  }
  const switchTo = (id) => { saveCv(); if (split) { if (focusPane === 'a') setCur(id); else setCur2(id) } else setCur(id) }
  useLayoutEffect(()=>{
    if (!active || !remoteBoard) return
    remoteBoard.current = command => {
      if (!active || lens || drawing.current || panel || savingItems) return 'busy'
      if (command === 'whiteboard') { switchTo('wb'); setPanel(null); return 'ok' }
      if (command !== 'next' && command !== 'previous') return 'error'
      const api=split ? paneApi.current[focusPane] : null
      const position=api ? api.position() : slideRef.current
      if (focusItem.kind!=='pptx' || !position.n) return 'no_slides'
      const delta=command==='next'?1:-1
      if(position.i+delta<0 || position.i+delta>=position.n) return 'boundary'
      navGo(delta)
      return (api ? api.position() : slideRef.current).i===position.i+delta?'ok':'error'
    }
    return()=>{remoteBoard.current=null}
  })
  useEffect(() => {
    const k = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (split) { const api = paneApi.current[focusPane]; if (!api || !api.isPptx()) return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') api.go(1); if (e.key === 'ArrowRight' || e.key === 'PageUp') api.go(-1); return }
      if (item.kind !== 'pptx') return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(1); if (e.key === 'ArrowRight' || e.key === 'PageUp') go(-1)
    }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  })

  const addFiles = files => openBoardItems(files.map((f,i)=>({id:boardItemId(),kind:kindOf(f),name:f.name,blob:f,created:Date.now()+i})))
  const remove = async id => {
    if (!canEditItems || changing.current || id==='wb') return
    changing.current=true;setSavingItems(true)
    const next={...currentLayout(),cur:cur===id?'wb':cur,cur2:cur2===id?'wb':cur2,
      positions:Object.fromEntries(Object.entries(positions.current).filter(([key])=>!key.endsWith(':'+id)))}
    try {
      if(storageOwner) await closeBoardItem(storageOwner,id,next)
      if(!alive.current) return
      saveCv();setItems(a=>a.filter(x=>x.id!==id));setCur(next.cur);setCur2(next.cur2);positions.current=next.positions
      const url=urls.current.get(id);if(url){URL.revokeObjectURL(url);urls.current.delete(id)}
    } catch { if(alive.current)toast('تعذّر إغلاق العرض على هذا الجهاز. ما زال محفوظًا.','error') }
    finally {changing.current=false;if(alive.current)setSavingItems(false)}
  }

  // drawing
  const drawing = useRef(null)
  const tapInfo = useRef(null)
  const hlSnap = useRef(null), hlPts = useRef(null)
  const pt = (e) => { const r = cv.current.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H] }
  const down = (e) => {
    if (tool === 'hand') return
    e.preventDefault(); cv.current.setPointerCapture?.(e.pointerId)
    const k = key(); (undo.current[k] ||= []).push(cv.current.toDataURL()); if (undo.current[k].length > 25) undo.current[k].shift()
    drawing.current = pt(e); tapInfo.current = { x: e.clientX, y: e.clientY, t: Date.now(), k }
    const x = cv.current.getContext('2d'); const [px, py] = drawing.current
    if (tool === 'hl') { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(cv.current, 0, 0); hlSnap.current = c; hlPts.current = [[px, py]] }
    x.save(); setStroke(x); x.beginPath(); x.arc(px, py, (tool === 'eraser' ? esize : tool === 'hl' ? size * 3 : size) / 2, 0, 7); x.fillStyle = tool === 'eraser' ? '#000' : tool === 'hl' ? hlColor : color; x.fill(); x.restore()
  }
  const setStroke = (x) => { x.lineCap = x.lineJoin = 'round'; x.globalAlpha = tool === 'hl' ? hlAlpha / 100 : 1; x.lineWidth = tool === 'eraser' ? esize : tool === 'hl' ? size * 3 : size; x.strokeStyle = tool === 'hl' ? hlColor : color; x.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over' }
  const move = (e) => {
    if (!drawing.current) return
    const x = cv.current.getContext('2d'); const [a, b] = drawing.current; const [px, py] = pt(e)
    if (tool === 'hl' && hlSnap.current) {
      const evs = e.nativeEvent?.getCoalescedEvents?.() || []
      if (evs.length > 1) { hlPts.current.push(...evs.slice(0, -1).map((ev) => { const r = cv.current.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * W, (ev.clientY - r.top) / r.height * H] })) }
      hlPts.current.push([px, py])
      x.clearRect(0, 0, W, H); x.drawImage(hlSnap.current, 0, 0)
      x.save(); setStroke(x); x.beginPath()
      const pts = hlPts.current; x.moveTo(pts[0][0], pts[0][1])
      for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1])
      x.stroke(); x.restore(); drawing.current = [px, py]; return
    }
    x.save(); setStroke(x); x.beginPath(); x.moveTo(a, b); x.lineTo(px, py); x.stroke(); x.restore(); drawing.current = [px, py]
  }
  const up = (e) => {
    if (!drawing.current) return
    drawing.current = null
    hlSnap.current = null; hlPts.current = null
    const t = tapInfo.current; tapInfo.current = null
    if (t && item.kind === 'pptx' && e.type === 'pointerup' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8 && Date.now() - t.t < 300) {
      const u = undo.current[t.k]?.pop(); const x = cv.current.getContext('2d'); x.clearRect(0, 0, W, H)
      const r = cv.current.getBoundingClientRect(); const left = (e.clientX - r.left) / r.width < 0.5
      if (u) { const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0); saveCv(); go(left ? 1 : -1) }; im.src = u } else { saveCv(); go(left ? 1 : -1) }
      return
    }
    saveCv()
  }
  const doUndo = () => { const s = undo.current[key()]; if (!s?.length) return; const u = s.pop(); const x = cv.current.getContext('2d'); x.clearRect(0, 0, W, H); const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0); saveCv() }; im.src = u }
  const clear = () => { const k = key(); (undo.current[k] ||= []).push(cv.current.toDataURL()); cv.current.getContext('2d').clearRect(0, 0, W, H); saveCv() }

  const Tb = ({ on, onClick, label, children, c }) => (
    <button onClick={onClick} aria-label={label} title={label} className="pressable shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full grid place-items-center" style={{ background: on ? 'linear-gradient(160deg,#3b82d6,#1f6fc5)' : 'rgba(255,255,255,.86)', color: on ? '#fff' : '#1f6fc5', border: on ? '1.5px solid rgba(255,255,255,.65)' : '1.5px solid rgba(37,99,235,.28)', boxShadow: on ? '0 3px 10px rgba(31,111,197,.35), inset 0 1px 0 rgba(255,255,255,.4)' : '0 2px 8px rgba(18,60,115,.14), inset 0 1px 0 rgba(255,255,255,.9)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', transition: 'background .15s, color .15s, box-shadow .15s', ...c }}>{children}</button>
  )

  useEffect(()=>registerSlideMouse(stage.current,{host:()=>pptHost.current,present:()=>active&&!split&&item.kind==='pptx'&&!busy,position:()=>slideRef.current,go}))
  return (
    <div ref={shellRef} className="sc-board-shell flex flex-col gap-2" data-wide-slide={!full && !split && item.kind === 'pptx' ? 'true' : undefined} style={full ? { position: 'fixed', inset: 0, zIndex: 90, background: '#000', padding: 0 } : { height: 'var(--sc-board-work-height, calc(100dvh - 125px))', maxHeight: 'max(195px, calc(100dvh - var(--hdr-h, 70px) - var(--sc-normal-top-inset, 0px) - var(--tb, 0px) - 5px))', minHeight: 'min(360px, max(195px, calc(100dvh - var(--hdr-h, 70px) - 5px)))', padding: '6px 6px 0' }} dir="rtl">
      <div ref={toolbar} className={"flex items-center gap-2 pb-1 shrink-0 " + (full ? "flex-wrap" : "overflow-x-auto")} style={full ? (tools ? { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 95, background: 'rgba(17,24,39,.94)', padding: `${TOP} calc(112px + env(safe-area-inset-right, 0px)) 8px max(8px, env(safe-area-inset-left, 0px))` } : { display: 'none' }) : undefined}>
        {false && <button onClick={toggleFull} className="pressable shrink-0 h-10 px-3 rounded-full flex items-center gap-1 font-extrabold text-white" style={{ background: '#dc2626', boxShadow: '0 3px 0 rgba(0,0,0,.22)' }}><I d={ic.x} s={18} />إنهاء ملء الشاشة</button>}
        {onBack && !full && <button onClick={onBack} aria-label={'رجوع' + (backLabel ? ' إلى ' + backLabel : '')} title={'رجوع' + (backLabel ? ' إلى ' + backLabel : '')} className="pressable shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full grid place-items-center text-white" style={{ background: 'linear-gradient(160deg,#22c55e,#16a34a)', boxShadow: '0 3px 10px rgba(22,163,74,.32), inset 0 1px 0 rgba(255,255,255,.4)' }}><I d={ic.x} s={20} /></button>}
        <Tb on={tool === 'pen'} onClick={() => pick('pen')} label="قلم"><I d={ic.pen} /></Tb>
        <Tb on={tool === 'hl'} onClick={() => pick('hl')} label="هايلايتر"><I d={ic.hl} /></Tb>
        {focusItem.kind === 'board' && <Tb on={panel === 'paper'} onClick={() => pick('paper')} label="نوع الورق"><I d={ic.paper} /></Tb>}
        <Tb on={tool === 'eraser'} onClick={() => pick('eraser')} label="ممحاة"><I d={ic.eraser} /></Tb>
        <Tb on={tool === 'hand'} onClick={() => pick('hand')} label="تحكم (تشغيل الفيديو / تمرير)"><I d={ic.hand} /></Tb>
        <Tb onClick={() => { if (split) paneApi.current[focusPane]?.undo(); else doUndo() }} label="تراجع"><I d={ic.undo} /></Tb>
        <Tb onClick={toggleFull} label="ملء الشاشة" on={full}><I d={ic.full} /></Tb>
        <Tb onClick={() => { setSplit(!split); setPanel(null) }} label="تقسيم الشاشة لمحتويين" on={split}><I d={ic.split} /></Tb>
        <div className="flex-1" />
        {!split && navInfo.kind === 'pptx' && navInfo.n > 0 && <>
          <Tb onClick={() => navGo(-1)} label="السابقة"><I d={ic.prev} /></Tb>
          <span className="shrink-0 font-extrabold tabular-nums" style={{ color: full ? '#fff' : '#1e3a5f' }} dir="ltr">{navInfo.i + 1} / {navInfo.n}</span>
          <Tb onClick={() => navGo(1)} label="التالية"><I d={ic.next} /></Tb>
        </>}
      </div>

      {!full && <>
        <div aria-hidden="true" ref={topGapEl} className="sc-board-top-gap" style={topGap===null ? undefined : {height:Math.min(topGap,boardMeasure.maxGap-boardMeasure.bottom)}} />
        <div data-board-height-grip="top" className="sc-board-height-grip" role="separator" tabIndex={0}
          aria-label="الخط الأزرق أعلى السبورة. اسحب لأعلى للتكبير ولأسفل للتصغير" title="اسحب لأعلى للتكبير ولأسفل للتصغير"
          aria-orientation="horizontal" aria-valuemin={boardMeasure.min} aria-valuemax={boardMeasure.max} aria-valuenow={Math.max(boardMeasure.min,boardMeasure.actual)}
          onPointerDown={beginShellResize('top')} onPointerMove={moveShellResize} onPointerUp={endShellResize} onPointerCancel={endShellResize} onLostPointerCapture={endShellResize} onKeyDown={keyShellResize('top')}
          onDoubleClick={() => setTopGap(null)} />
      </>}

      <div ref={wrap} data-board-viewport dir="ltr" className={split ? "flex-1 min-h-0 rounded-2xl overflow-hidden relative flex" : "flex-1 min-h-0 rounded-2xl overflow-hidden grid place-items-center relative"} style={{ ...(full ? { background: '#000' } : { background: '#e5e7eb', border: '2px solid #2563eb' }), ...(split ? { flexDirection: layoutDir === 'row' ? 'row' : 'column' } : {}) }}>
        {split && <>
          <Pane pid="a" basis={`${ratio * 100}%`} item={item} items={items} onPick={(id) => { saveCv(); setCur(id) }} tool={tool} color={color} hlColor={hlColor} hlAlpha={hlAlpha} size={size} esize={esize} store={store} undoRef={undo} focused={focusPane === 'a'} onFocus={() => setFocusPane('a')} registerApi={registerApi} slideReport={slideReport} resumeSlide={positions.current['a:'+item.id]} />
          <div data-split-divider role="separator" aria-label="تحريك الفاصل لتغيير حجم القسمين" style={{ flex: layoutDir === 'row' ? '0 0 18px' : '0 0 18px', background: layoutDir === 'row' ? 'linear-gradient(to right, transparent 0 7px, #2563eb 7px 11px, transparent 11px 18px)' : 'linear-gradient(to bottom, transparent 0 7px, #2563eb 7px 11px, transparent 11px 18px)', position: 'relative', zIndex: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: layoutDir === 'row' ? 'column' : 'row', gap: 6, cursor: layoutDir === 'row' ? 'col-resize' : 'row-resize', touchAction: 'none' }}
            onPointerDown={(e) => { if (e.target.closest('button')) return; e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); dragRef.current = wrap.current?.getBoundingClientRect() }}
            onPointerMove={(e) => { const r = dragRef.current; if (!r) return; const v = layoutDir === 'row' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; setRatio(Math.min(0.78, Math.max(0.22, v))) }}
            onPointerUp={() => { dragRef.current = null }} onPointerCancel={() => { dragRef.current = null }}>
            <button type="button" data-split-swap aria-label="تبديل مكان المحتويين" title="تبديل مكان المحتويين" onClick={() => { saveCv(); const a = cur; setCur(cur2); setCur2(a) }} style={{ width: 34, height: 34, borderRadius: 9999, background: 'rgba(255,255,255,.92)', color: '#1f6fc5', border: '1.5px solid rgba(255,255,255,.65)', display: 'grid', placeItems: 'center', boxShadow: '0 2px 8px rgba(18,60,115,.25), inset 0 1px 0 rgba(255,255,255,.9)' }}><I d={ic.swap} s={18} /></button>
            <button type="button" data-split-rotate aria-label="تغيير الاتجاه: جنبًا إلى جنب أو فوق بعض" title="تغيير الاتجاه: جنبًا إلى جنب أو فوق بعض" onClick={() => setLayoutDir(layoutDir === 'row' ? 'column' : 'row')} style={{ width: 34, height: 34, borderRadius: 9999, background: 'rgba(255,255,255,.92)', color: '#1f6fc5', border: '1.5px solid rgba(255,255,255,.65)', display: 'grid', placeItems: 'center', boxShadow: '0 2px 8px rgba(18,60,115,.25), inset 0 1px 0 rgba(255,255,255,.9)' }}><I d={layoutDir === 'row' ? ic.rotate : ic.split} s={18} /></button>
          </div>
          <Pane pid="b" basis={`${(1 - ratio) * 100}%`} item={item2} items={items} onPick={(id) => { saveCv(); setCur2(id) }} tool={tool} color={color} hlColor={hlColor} hlAlpha={hlAlpha} size={size} esize={esize} store={store} undoRef={undo} focused={focusPane === 'b'} onFocus={() => setFocusPane('b')} registerApi={registerApi} slideReport={slideReport} resumeSlide={positions.current['b:'+item2.id]} />
        </>}
        {full && <div style={{ position: 'absolute', top: TOP, right: 'max(10px, env(safe-area-inset-right, 0px))', zIndex: 96, display: 'flex', gap: 8 }}>
          <button onClick={toggleFull} aria-label="الرئيسية" style={{ width: 46, height: 46, borderRadius: 9999, background: 'rgba(37,99,235,.92)', color: '#fff', display: 'grid', placeItems: 'center', border: '2px solid #fff' }}><I d={<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" />} /></button>
          <button onClick={() => { if (tools) setPanel(null); setTools(!tools) }} aria-label="أدوات الكتابة" style={{ width: 46, height: 46, borderRadius: 9999, background: tools ? '#ea7a1a' : 'rgba(0,0,0,.55)', color: '#fff', display: 'grid', placeItems: 'center', border: '2px solid #fff' }}><I d={ic.pen} /></button>
        </div>}
        {!split && <>
        <div style={{ width: W * scale, height: H * scale }}>
          <div ref={stage} data-board-stage data-slide-mouse-page={item.kind==='pptx'?item.id+':'+slide.i:undefined} data-board-pointable={item.kind==='board'?'board':item.kind==='pptx'&&slide.n>0?'pptx':undefined} style={{ width: W, height: H, transform: `scale(${scale}) translate(var(--sc-content-pan-x, 0px), var(--sc-content-pan-y, 0px)) scale(var(--sc-content-zoom, 1))`, transformOrigin: 'top left', position: 'relative', background: item.kind === 'board' ? (PAPERS.find((x) => x.id === item.paper) || PAPERS[0]).bg : '#fff', overflow: 'hidden' }}>
            {item.kind === 'pptx' && <div ref={pptHost} className="sc-pptx" style={{ position: 'absolute', inset: 0 }} />}
            {item.kind === 'site' && <iframe src={item.url} title={item.name} loading="lazy" sandbox={siteSandbox(item.url)} referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }} />}
            {item.kind === 'image' && <img src={item.url} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />}
            {item.kind === 'video' && <video src={item.url} controls playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#000' }} />}
            {item.kind === 'audio' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}><audio src={item.url} controls /></div>}
            {item.kind === 'pdf' && <iframe src={item.url} title={item.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }} />}
            {item.kind === 'file' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', fontSize: 34, color: '#334155' }}><div>{item.name}<div style={{ fontSize: 24, marginTop: 16 }}>هذا النوع من الملفات لا يُعرض داخل الموقع. <a href={item.url} download={item.name} style={{ color: '#2563eb', textDecoration: 'underline' }}>تنزيل</a></div></div></div>}
            <canvas ref={cv} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: tool === 'hand' ? 'auto' : 'none', pointerEvents: tool === 'hand' ? 'none' : 'auto', cursor: 'crosshair' }} />
            {item.kind === 'pptx' && slide.n > 0 && tool === 'hand' && <div onClick={(e) => { if (handlePptxReveal(pptHost.current,e)) return; const r = e.currentTarget.getBoundingClientRect(); go((e.clientX - r.left) / r.width < 0.5 ? 1 : -1) }} style={{ position: 'absolute', inset: 0, zIndex: 4 }} />}
            {busy && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 34, color: '#334155', background: 'rgba(255,255,255,.85)' }}>{busy}</div>}
          </div>
        </div>
        </>}
        <div style={{display:lens ? 'none' : 'contents'}}><BoardQuickWheel active={active} full={full} {...quickModel} addPoints={changeTeam} onAward={awardParticipation} onLens={openLens} onFocus={() => setFocusRect({ cx: 50, cy: 50, r: 14 })} /></div>
        {lens && (lensSupported ? <BoardMagnifier stage={lensStage} onClose={closeLens} /> : zoomSupported ? <BoardContentZoom key={focusItem.id + focusPane} stage={lensStage} onClose={closeLens} /> : <div className="absolute inset-x-3 bottom-3 z-[94] rounded-xl bg-white p-3 text-center font-bold text-blue-950" dir="rtl" role="status">{focusItem.kind === 'pdf' ? 'لتكبير PDF، استخدم أزرار التكبير في عارض الملف.' : 'هذا الملف لا يعرض محتوى مرئيًا يمكن تكبيره هنا.'} <button type="button" className="min-h-11 px-3 underline" onClick={closeLens}>إغلاق</button></div>)}
        {focusRect && (() => {
          const W = focusSize.w, H = focusSize.h
          const rPx = focusRect.r / 100 * W, cxPx = focusRect.cx / 100 * W, cyPx = focusRect.cy / 100 * H
          const clampC = (cx, cy, r) => ({ cx: clampPct(cx, r, 100 - r), cy: clampPct(cy, r * W / H, 100 - r * W / H) })
          const mask = `radial-gradient(circle ${rPx}px at ${cxPx}px ${cyPx}px, transparent ${Math.max(0, rPx - 1)}px, black ${rPx}px)`
          return <div data-focus-overlay ref={focusBox} dir="ltr" style={{ position: 'absolute', inset: 0, zIndex: 93, touchAction: 'none' }}
          onPointerDown={(e) => { if (e.target.closest('[data-focus-close]') || e.target.closest('[data-focus-resize]') || e.target.closest('[data-focus-dim]')) return; e.currentTarget.setPointerCapture?.(e.pointerId); focusDrag.current = { id: e.pointerId } }}
          onPointerMove={(e) => { const d = focusDrag.current; if (!d || d.id !== e.pointerId) return; const b = e.currentTarget.getBoundingClientRect(); const px = (e.clientX - b.left) / b.width * 100, py = (e.clientY - b.top) / b.height * 100; setFocusRect(f => !f ? f : d.resize ? { ...clampC(f.cx, f.cy, clampPct(Math.hypot(px - f.cx, (py - f.cy) * H / W), 4, 150)), r: clampPct(Math.hypot(px - f.cx, (py - f.cy) * H / W), 4, 150) } : { ...f, ...clampC(px, py, f.r) }) }}
          onPointerUp={(e) => { if (focusDrag.current?.id === e.pointerId) focusDrag.current = null }} onPointerCancel={() => { focusDrag.current = null }}
          onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setFocusRect(null) } }}>
          <div data-focus-shade style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: `rgba(2,8,23,${focusDim / 100})`, WebkitMaskImage: mask, maskImage: mask }} />
          <div data-focus-clear style={{ position: 'absolute', left: cxPx - rPx, top: cyPx - rPx, width: 2 * rPx, height: 2 * rPx, pointerEvents: 'none', border: '2px dashed #fbbf24', borderRadius: '50%', boxShadow: '0 0 0 1px rgba(0,0,0,.35)' }} />
          <button type="button" data-focus-resize aria-label="تغيير حجم دائرة التركيز" style={{ position: 'absolute', left: cxPx + rPx / Math.SQRT2 - 14, top: cyPx + rPx / Math.SQRT2 - 14, width: 28, height: 28, borderRadius: 9999, background: '#fbbf24', border: '2px solid #fff', cursor: 'nwse-resize', touchAction: 'none' }}
            onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); focusDrag.current = { id: e.pointerId, resize: true } }} />
          <button type="button" data-focus-close aria-label="إنهاء التركيز" style={{ position: 'absolute', top: 8, right: 8, minWidth: 44, minHeight: 44, borderRadius: 9999, background: '#dc2626', color: '#fff', fontWeight: 900, border: '2px solid #fff' }} onClick={() => setFocusRect(null)}>✕</button>
          <label data-focus-dim dir="rtl" style={{ position: 'absolute', top: 8, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', borderRadius: 9999, background: 'rgba(255,255,255,.92)', color: '#1e3a5f', fontWeight: 800, fontSize: 13, boxShadow: '0 2px 8px rgba(0,0,0,.3)' }} onPointerDown={(e) => e.stopPropagation()}>
            الشفافية
            <input type="range" min="30" max="95" step="1" value={focusDim} aria-label="شفافية التظليل" style={{ width: 120, accentColor: '#1f6fc5' }} onChange={(e) => setFocusDim(Number(e.target.value))} />
          </label>
        </div> })()}
        {panel && (!full || tools) && (panel === 'paper' || tool !== 'hand') && <div data-board-panel={panel} dir="rtl" style={{ position: 'absolute', top: full ? toolbarHeight + 8 : 10, left: '50%', transform: 'translateX(-50%)', zIndex: full ? 97 : 20, background: '#fff', border: '3px solid #2563eb', borderRadius: 18, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 4px 14px rgba(0,0,0,.25)', maxWidth: '96%', flexWrap: 'wrap', justifyContent: 'center', ...(panel === 'paper' ? { width: 'min(96%, 820px)', gap: '7px 10px' } : {}), ...((full || panel === 'paper') ? { maxHeight: full ? `calc(100% - ${toolbarHeight + 16}px - env(safe-area-inset-bottom, 0px))` : 'calc(100% - 20px)', overflowY: 'auto', overscrollBehavior: 'contain', alignContent: 'start' } : {}), ...(full ? { maxWidth: 'min(96%, calc(100% - 2 * max(env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) - 16px))' } : {}) }}>
          {panel === 'paper' && PAPERS.map((x) => <button key={x.id} onClick={() => { setItems((a) => a.map((i) => (i.id === focusItem.id ? { ...i, paper: x.id } : i))); setPanel(null) }} aria-label={x.n} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, fontSize: 15, fontWeight: 800, color: '#1e3a5f' }}><span style={{ width: 64, height: 46, borderRadius: 8, background: x.id === 'ruled' ? `${L('#93c5fd', 9)}, #fff` : x.id === 'sticky' ? 'linear-gradient(to bottom, #f5c518 0 23%, #fde047 23%, #fef08a 100%)' : x.bg, backgroundSize: x.id === 'dots' ? '16px 16px, auto' : undefined, border: (item.paper || 'white') === x.id ? '4px solid #2563eb' : '2px solid #cbd5e1' }} />{x.n}</button>)}
          {(panel === 'pen' || panel === 'hl') && COLORS.map((c) => <button key={c} onClick={() => { (tool === 'hl' ? setHlColor : setColor)(c); setPanel(null) }} aria-label={'لون ' + c} style={{ width: 44, height: 44, borderRadius: 9999, background: c, border: (tool === 'hl' ? hlColor : color) === c ? '5px solid #1f6fc5' : '2px solid #cbd5e1', boxShadow: '0 2px 0 rgba(0,0,0,.18)' }} />)}
          {panel === 'hl' && <label dir="rtl" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, color: '#1e3a5f' }}>الشفافية<input type="range" min="5" max="100" step="1" value={hlAlpha} aria-label="شفافية الهايلايتر" style={{ width: 110, accentColor: '#1f6fc5' }} onChange={(e) => setHlAlpha(Number(e.target.value))} /></label>}
          {(panel === 'pen' || panel === 'hl') && <><span style={{ width: 2, height: 36, background: '#cbd5e1' }} /><button onClick={() => setSize(Math.max(2, size - 3))} aria-label="تصغير" style={{ width: 44, height: 44, borderRadius: 9999, background: '#2563eb', color: '#fff', fontSize: 30, fontWeight: 900, lineHeight: 1 }}>−</button><span style={{ width: Math.max(8, size * 1.6), height: Math.max(8, size * 1.6), borderRadius: 9999, background: tool === 'hl' ? hlColor : color, border: '1px solid #94a3b8' }} /><button onClick={() => setSize(Math.min(30, size + 3))} aria-label="تكبير" style={{ width: 44, height: 44, borderRadius: 9999, background: '#2563eb', color: '#fff', fontSize: 30, fontWeight: 900, lineHeight: 1 }}>+</button></>}
        {panel === 'eraser' && <><button onClick={() => setEsize(Math.max(8, esize - 8))} aria-label="تصغير" style={{ width: 44, height: 44, borderRadius: 9999, background: '#2563eb', color: '#fff', fontSize: 30, fontWeight: 900, lineHeight: 1 }}>−</button><span style={{ width: Math.min(60, esize), height: Math.min(60, esize), minWidth: 10, minHeight: 10, borderRadius: 9999, background: '#e2e8f0', border: '2px solid #64748b' }} /><button onClick={() => setEsize(Math.min(120, esize + 8))} aria-label="تكبير" style={{ width: 44, height: 44, borderRadius: 9999, background: '#2563eb', color: '#fff', fontSize: 30, fontWeight: 900, lineHeight: 1 }}>+</button><span style={{ width: 2, height: 36, background: '#cbd5e1' }} /><button onClick={() => { if (split) paneApi.current[focusPane]?.clear(); else clear(); setPanel(null) }} aria-label="مسح الكل" style={{ height: 44, padding: '0 14px', borderRadius: 9999, background: '#dc2626', color: '#fff', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 20 }}><I d={ic.trash} s={22} />مسح الكل</button></>}
        </div>}
      </div>

      {!full && <>
        <div aria-hidden="true" ref={bottomGapEl} className="sc-board-bottom-gap" style={bottomGap===null ? undefined : {height:Math.min(bottomGap,boardMeasure.maxGap-boardMeasure.top)}} />
        <div data-board-height-grip="bottom" className="sc-board-height-grip sc-board-height-grip-bottom" role="separator" tabIndex={0}
          aria-label="الخط الأزرق أسفل السبورة. اسحب لأسفل للتصغير ولأعلى للتكبير" title="اسحب لأسفل للتصغير ولأعلى للتكبير"
          aria-orientation="horizontal" aria-valuemin={boardMeasure.min} aria-valuemax={boardMeasure.max} aria-valuenow={Math.max(boardMeasure.min,boardMeasure.actual)}
          onPointerDown={beginShellResize('bottom')} onPointerMove={moveShellResize} onPointerUp={endShellResize} onPointerCancel={endShellResize} onLostPointerCapture={endShellResize} onKeyDown={keyShellResize('bottom')}
          onDoubleClick={() => setBottomGap(null)} />
      </>}

      <div className="flex items-center gap-2 shrink-0 pb-1" style={full ? { display: 'none' } : undefined}>
        <div className="flex items-center gap-2 overflow-x-auto min-w-0 flex-1" style={{ paddingBottom: 2 }}>
        {workspace==='loading' && <span className="shrink-0 px-2 text-xs" role="status">جارٍ فتح العروض المحفوظة…</span>}
        {items.map((x) => (
          <div key={x.id} className="shrink-0 flex items-center rounded-full overflow-hidden" style={{ border: '1.5px solid rgba(37,99,235,.35)', background: (split ? focusItem.id : cur) === x.id ? 'linear-gradient(160deg,#3b82d6,#1f6fc5)' : 'rgba(255,255,255,.86)', color: (split ? focusItem.id : cur) === x.id ? '#fff' : '#1f6fc5', boxShadow: '0 2px 8px rgba(18,60,115,.12), inset 0 1px 0 rgba(255,255,255,.85)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}>
            <button onClick={() => switchTo(x.id)} className="px-3 h-9 font-bold max-w-[11rem] truncate">{x.name}</button>
            {x.id !== 'wb' && <button type="button" data-close-board-item={x.id} disabled={!canEditItems} onClick={() => remove(x.id)} aria-label={'إغلاق العرض: '+x.name} title={'إغلاق العرض: '+x.name} className="px-2 h-9 grid place-items-center"><I d={ic.x} s={14} /></button>}
          </div>
        ))}
        <button disabled={!canEditItems} onClick={() => fileIn.current?.click()} className="pressable shrink-0 h-9 px-3 rounded-full flex items-center gap-1 font-extrabold text-white" style={{ background: 'linear-gradient(160deg,#3b82d6,#1f6fc5)', boxShadow: '0 3px 10px rgba(31,111,197,.32), inset 0 1px 0 rgba(255,255,255,.4)' }}><I d={ic.plus} s={16} />إضافة ملف</button>
        <button data-add-site disabled={!canEditItems} onClick={() => setSiteOpen(!siteOpen)} className="pressable shrink-0 h-9 px-3 rounded-full flex items-center gap-1 font-extrabold" style={{ background: siteOpen ? 'linear-gradient(160deg,#3b82d6,#1f6fc5)' : 'rgba(255,255,255,.86)', color: siteOpen ? '#fff' : '#1f6fc5', border: siteOpen ? '1.5px solid rgba(255,255,255,.65)' : '1.5px solid rgba(37,99,235,.35)', boxShadow: '0 2px 8px rgba(18,60,115,.14), inset 0 1px 0 rgba(255,255,255,.85)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' }}><I d={ic.globe} s={16} />موقع</button>
        {siteOpen && <span className="shrink-0 flex items-center gap-1 rounded-full" style={{ background: 'rgba(255,255,255,.94)', border: '1.5px solid rgba(37,99,235,.4)', padding: '2px 4px 2px 10px', boxShadow: '0 2px 8px rgba(18,60,115,.14)' }}>
          <input ref={siteUrl} dir="ltr" type="url" inputMode="url" placeholder="https://example.com" aria-label="رابط الموقع" style={{ width: '11rem', height: 30, border: 0, outline: 'none', fontSize: 14, color: '#1e3a5f', background: 'transparent' }} onKeyDown={(e) => { if (e.key === 'Enter') addSite() }} />
          <button disabled={!canEditItems} onClick={addSite} className="pressable h-8 px-3 rounded-full font-extrabold text-white" style={{ background: 'linear-gradient(160deg,#3b82d6,#1f6fc5)' }}>إضافة</button>
        </span>}
        <input ref={fileIn} type="file" multiple accept=".pptx,image/*,video/*,audio/*,.pdf,.html,.htm,*/*" hidden onChange={(e) => { addFiles([...e.target.files]); e.target.value = '' }} />
        </div>

      </div>
    </div>
  )
}
