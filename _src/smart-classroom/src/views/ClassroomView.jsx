import { dragA11y } from '../lib/dragA11y'
import { Ico } from '../components/Icon'
import QuickCoin from '../components/QuickCoin'
import { memo, useMemo, useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react'
import { ROLES, roleRank } from '../lib/studentdata'
import { DndContext, DragOverlay, MouseSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable } from '@dnd-kit/core'
import { update, rows, toast, insert, undo } from '../lib/store'
import { applyIndicator, setAttendance } from '../lib/actions'
import { STATUS, fmt, level, byName, todayISO, esc, printHTML, resizeImage, fileToDataURL, dn, showLevels, arN, AR_STUDENT } from '../lib/utils'
import { sfx, speakName } from '../lib/sound'
import { Btn, Avatar, Segmented, Modal, inputCls } from '../components/ui'
import IndicatorManager from '../components/IndicatorManager'
import AddStudentsModal from '../components/AddStudentsModal'

export default function ClassroomView({ cls, idx, data, openStudent, attendanceIntent, clearAttendanceIntent }) {
  const [layout, setLayoutS] = useState(() => localStorage.getItem('sc-seatlayout-' + cls.id) || 'groups')
  useEffect(() => { setLayoutS(localStorage.getItem('sc-seatlayout-' + cls.id) || 'groups') }, [cls.id])
  const setLayout = (l) => { setLayoutS(l); localStorage.setItem('sc-seatlayout-' + cls.id, l) }
  const goKey = 'sc-grpoff2-' + cls.id + '-' + layout
  const stageScale = useRef(1)
  const [goff, setGoff] = useState({})
  const [gdrag, setGdrag] = useState(null)
  useEffect(() => { try { setGoff(JSON.parse(localStorage.getItem(goKey) || '{}')) } catch { setGoff({}) } }, [goKey])
  const goffRef = useRef({})
  goffRef.current = goff
  const commit = (next) => { goffRef.current = next; setGoff(next); try { localStorage.setItem(goKey, JSON.stringify(next)) } catch {} }
  // push the box (by moving it the shortest way) until it no longer overlaps any other group box
  const clearOverlap = (el, pos) => {
    let { x, y } = pos
    const others = [...document.querySelectorAll('[data-gbox]')].filter((n) => n !== el)
    for (let k = 0; k < 6; k++) {
      const r = el.getBoundingClientRect(); let moved = false
      for (const n of others) {
        const o = n.getBoundingClientRect()
        const ox = Math.min(r.right, o.right) - Math.max(r.left, o.left), oy = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top)
        if (ox > 2 && oy > 2) {
          const opts = [[-(r.right - o.left + 6), 0], [o.right - r.left + 6, 0], [0, -(r.bottom - o.top + 6)], [0, o.bottom - r.top + 6]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))
          const vis = opts.filter((q) => r.left + q[0] >= 0 && r.right + q[0] <= window.innerWidth && r.top + q[1] >= 60); if (vis.length) opts.splice(0, opts.length, ...vis)
          x += Math.round(opts[0][0] / (stageScale.current || 1)); y += Math.round(opts[0][1] / (stageScale.current || 1)); el.style.transform = `translate(${x}px,${y}px)`; moved = true; break
        }
      }
      if (!moved) break
    }
    return { x, y }
  }
  const startGDrag = (gk) => (e) => {
    e.preventDefault(); e.stopPropagation()
    const el = e.currentTarget, box = el.parentElement; try { el.setPointerCapture(e.pointerId) } catch {}
    const sx = e.clientX, sy = e.clientY, base = { x: 0, y: 0, ...(goffRef.current[gk] || {}) }; let cur = { x: base.x, y: base.y }
    setGdrag(gk)
    const mv = (ev) => { const k = stageScale.current || 1; cur = { x: Math.round(base.x + (ev.clientX - sx) / k), y: Math.round(base.y + (ev.clientY - sy) / k) }; setGoff((o) => ({ ...o, [gk]: { ...base, ...cur } })) }
    const up = () => {
      el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); setGdrag(null)
      box.style.transform = `translate(${cur.x}px,${cur.y}px)`
      const fin = clearOverlap(box, cur)
      commit({ ...goffRef.current, [gk]: { ...base, ...fin } })
    }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  const startGResize = (gk) => (e) => {
    e.preventDefault(); e.stopPropagation()
    const h = e.currentTarget, el = h.parentElement; try { h.setPointerCapture(e.pointerId) } catch {}
    const sx = e.clientX, sy = e.clientY, w0 = el.offsetWidth, h0 = el.offsetHeight, prev = goffRef.current[gk]
    // RTL: dragging the left corner outward (left) grows the box
    const mv = (ev) => { const k = stageScale.current || 1; const w = Math.max(110, Math.round(w0 - (ev.clientX - sx) / k)), hh = Math.max(70, Math.round(h0 + (ev.clientY - sy) / k)); setGoff((o) => ({ ...o, [gk]: { x: 0, y: 0, ...(o[gk] || {}), w, h: hh } })) }
    const up = () => {
      h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up)
      const cur = goffRef.current[gk]
      const r = el.getBoundingClientRect()
      const hit = [...document.querySelectorAll('[data-gbox]')].some((n) => { if (n === el) return false; const o = n.getBoundingClientRect(); return Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 2 })
      if (hit) { const o = { ...goffRef.current }; if (prev) o[gk] = prev; else delete o[gk]; commit(o); toast('المربع يتداخل مع مجموعة أخرى، رجع لحجمه السابق', 'info') } else commit({ ...goffRef.current, [gk]: cur })
    }
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up)
  }
  const resetGoff = () => { setGoff({}); localStorage.removeItem(goKey) }
  const [mode, setMode] = useState('open') // open | select | brush
  useEffect(() => { if (attendanceIntent) { setMode('attend'); clearAttendanceIntent?.() } }, [attendanceIntent, clearAttendanceIntent])
  const [brush, setBrush] = useState(null) // indicator or 'clear'
  const [selected, setSelected] = useState(() => new Set())
  const [zoom, setZoom] = useState(() => +localStorage.getItem('sc-zoom') || 1)
  const gridRef = useRef(null)
  const fit = useCallback(() => {
    const el = gridRef.current
    if (!el) return
    const n = cls.seats_per_row
    const chrome = n === 4 ? 76 : 104 + 8 * (n - 1)
    const avail = el.clientWidth - 32
    const z = Math.max(0.5, Math.min(1.4, (avail - chrome) / (104 * n)))
    setZoom(Math.floor(z * 100) / 100)
    localStorage.removeItem('sc-zoom')
  }, [cls.seats_per_row])
  useEffect(() => {
    if (!localStorage.getItem('sc-zoom')) fit()
    const onResize = () => { if (!localStorage.getItem('sc-zoom')) fit() }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [fit])
  const [dragId, setDragId] = useState(null)
  const [showInd, setShowInd] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [tools, setTools] = useState(false)
  const [pickCur, setPickCur] = useState(null)
  const [pickWin, setPickWin] = useState(null)
  const [pickAsk, setPickAsk] = useState(false)
  const [pickG, setPickG] = useState(null)
  const [pickGWin, setPickGWin] = useState(null)
  const pickBusy = useRef(false)
  const act = (a) => window.dispatchEvent(new CustomEvent('sc-act', { detail: a }))
  useEffect(() => { const f = () => setTools(true); window.addEventListener('sc-open-tools', f); return () => window.removeEventListener('sc-open-tools', f) }, [])
  useEffect(() => { const f = () => setPickAsk(true); window.addEventListener('sc-pick', f); return () => window.removeEventListener('sc-pick', f) }, [])
  const [showArrange, setShowArrange] = useState(false)
  const [showExam, setShowExam] = useState(false)
  const [search, setSearch] = useState('')
  const [editingRow, setEditingRow] = useState(null)

  const indicators = useMemo(() => [...data.sc_indicators.values()].sort((a, b) => a.sort - b.sort), [data.sc_indicators])
  const indMap = data.sc_indicators
  const activeTask = null
  const groupsMap = useMemo(() => new Map(idx.groups.map((g) => [g.id, g])), [idx.groups])

  const seatMap = useMemo(() => {
    const m = new Map()
    for (const s of idx.students) if (s.seat_row != null && s.seat_row < cls.rows_count && s.seat_col < cls.seats_per_row) m.set(s.seat_row + ':' + s.seat_col, s)
    return m
  }, [idx.students, cls.rows_count, cls.seats_per_row])
  // Four-column rooms are laid out as 2x2 blocks; each block is one team (right-top, left-top, right-bottom, left-bottom).
  const blocks = cls.seats_per_row === 4
  const blockOf = (r, c) => Math.floor(r / 2) * 2 + Math.floor(c / 2)
  const BCOL = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ec4899', '#eab308', '#14b8a6', '#ef4444']
  useEffect(() => {
    if (!blocks) return
    const need = Math.ceil(cls.rows_count / 2) * 2
    const gs = idx.groups
    if (gs.length < need) { for (let i = gs.length; i < need; i++) insert('sc_groups', { classroom_id: cls.id, name: `المجموعة ${i + 1}`, color: BCOL[i % BCOL.length], sort: i }); return }
    for (const st of idx.students) {
      if (st.seat_row == null || st.seat_row >= cls.rows_count || st.seat_col >= 4) continue
      const g = gs[blockOf(st.seat_row, st.seat_col)]
      if (g && st.group_id !== g.id) update('sc_students', st.id, { group_id: g.id })
    }
  }, [blocks, cls.id, cls.rows_count, idx.students, idx.groups])
  const unseated = useMemo(() => idx.students.filter((s) => s.seat_row == null || s.seat_row >= cls.rows_count || s.seat_col >= cls.seats_per_row).sort(byName), [idx.students, cls])
  const q = search.trim()
  const matches = useMemo(() => (q ? new Set(idx.students.filter((s) => s.full_name.includes(q) || (s.student_code || '').includes(q)).map((s) => s.id)) : null), [q, idx.students])

  const attMap = useMemo(() => {
    const day = todayISO(), m = new Map()
    for (const a of data.sc_attendance.values()) if (a.day === day) m.set(a.student_id, a.status)
    return m
  }, [data.sc_attendance])
  const attCount = useMemo(() => { let p = 0, a = 0; for (const s of idx.students) { const v = attMap.get(s.id); if (v === 'present') p++; else if (v === 'absent') a++ } return { p, a } }, [attMap, idx.students])

  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }), useSensor(KeyboardSensor))

  const setZ = (z) => { const v = Math.round(Math.max(0.5, Math.min(1.8, z)) * 100) / 100; setZoom(v); localStorage.setItem('sc-zoom', v); localStorage.setItem('sc-zoomL-' + goKey, v) }
  useEffect(() => { const v = +localStorage.getItem('sc-zoomL-' + goKey); if (v) setZoom(v) }, [goKey])

  const onSeatClick = useCallback((s) => {
    if (mode === 'open') return openStudent(s.id)
    if (mode === 'brush' && brush) { applyIndicator([s.id], brush === 'clear' ? null : brush); return }
    if (mode === 'attend') {
      const cur = attMap.get(s.id)
      const next = cur === 'present' ? 'absent' : 'present'
      setAttendance([s.id], next); next === 'present' ? sfx.pop(2) : sfx.down(); return
    }
    setSelected((prev) => { const n = new Set(prev); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n })
  }, [mode, brush, openStudent, attMap])

  const pickIndicator = (ind) => {
    if (selected.size) {
      applyIndicator([...selected], ind)
      toast(`${ind ? ind.emoji + ' ' + ind.name : 'إعادة الحالة الافتراضية'} ← ${arN(selected.size, AR_STUDENT)}`, 'success')
      setSelected(new Set())
      setMode('open')
      return
    }
    if (mode === 'brush' && ((ind && brush?.id === ind.id) || (ind === null && brush === 'clear'))) { setMode('open'); setBrush(null); return }
    setBrush(ind || 'clear'); setMode('brush')
  }

  const selectIds = (ids) => {
    setMode('select')
    setSelected((prev) => {
      const allIn = ids.every((id) => prev.has(id))
      const n = new Set(prev)
      ids.forEach((id) => (allIn ? n.delete(id) : n.add(id)))
      return n
    })
  }
  const selectColumn = (c) => selectIds([...seatMap.entries()].filter(([k]) => +k.split(':')[1] === c).map(([, s]) => s.id))
  const selectRow = (r) => selectIds([...seatMap.entries()].filter(([k]) => +k.split(':')[0] === r).map(([, s]) => s.id))

  const onDragEnd = ({ active, over }) => {
    setDragId(null)
    if (!over) return
    const s = data.sc_students.get(active.id)
    if (!s) return
    if (over.id === 'tray') { if (s.seat_row != null) update('sc_students', s.id, { seat_row: null, seat_col: null }); return }
    const [, r, c] = over.id.split(':').map(Number)
    if (s.seat_row === r && s.seat_col === c) return
    const occupant = seatMap.get(r + ':' + c)
    if (occupant && occupant.id !== s.id) {
      const inGrid = s.seat_row != null && s.seat_row < cls.rows_count && s.seat_col < cls.seats_per_row
      update('sc_students', occupant.id, inGrid ? { seat_row: s.seat_row, seat_col: s.seat_col } : { seat_row: null, seat_col: null })
    }
    update('sc_students', s.id, { seat_row: r, seat_col: c })
  }

  const labels = cls.row_labels || []
  const rowLabel = (r) => labels[r] || `الصف ${r + 1}`
  const setLabel = (r, v) => { const l = [...labels]; while (l.length <= r) l.push(''); l[r] = v; update('sc_classrooms', cls.id, { row_labels: l }) }
  const moveRow = (r, d) => {
    const t = r + d
    if (t < 0 || t >= cls.rows_count) return
    for (const s of idx.students) {
      if (s.seat_row === r) update('sc_students', s.id, { seat_row: t })
      else if (s.seat_row === t) update('sc_students', s.id, { seat_row: r })
    }
    const l = [...labels]; while (l.length < cls.rows_count) l.push('')
    ;[l[r], l[t]] = [l[t], l[r]]
    update('sc_classrooms', cls.id, { row_labels: l })
  }
  const deleteRow = (r) => {
    const n = idx.students.filter((s) => s.seat_row === r).length
    if (cls.rows_count <= 1) return
    const shifted = idx.students.filter(s => s.seat_row != null && s.seat_row > r).length
    if (!confirm(`حذف صف المقاعد «${rowLabel(r)}» من الفصل «${cls.name}»؟ عدد الطلاب المتأثرين: ${n + shifted}. إلى الانتظار: ${n}؛ تتغيّر أرقام صفوفهم: ${shifted}. لا تُحذف سجلات الطلاب.`)) return
    for (const s of idx.students) {
      if (s.seat_row === r) update('sc_students', s.id, { seat_row: null, seat_col: null })
      else if (s.seat_row > r) update('sc_students', s.id, { seat_row: s.seat_row - 1 })
    }
    const l = [...labels]; l.splice(r, 1)
    update('sc_classrooms', cls.id, { rows_count: cls.rows_count - 1, row_labels: l })
  }
  const layout44 = () => {
    if (!confirm('تجهيز الفصل بتقسيمة 4 مجموعات × 4 طلاب (16 طالبًا) في أربع مجموعات كل واحدة 2×2؟\nأول 16 طالبًا فقط يُرتّبون؛ الباقون يبقون في منطقة الانتظار بلا مجموعة، ولا يُحذف أحد.')) return
    const COL = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7']
    const gs = [...idx.groups]
    for (let i = gs.length; i < 4; i++) gs.push(insert('sc_groups', { classroom_id: cls.id, name: `المجموعة ${i + 1}`, color: COL[i], sort: i }))
    const pick = [...idx.students].sort((a, b) => ((a.seat_row ?? 99) * 100 + (a.seat_col ?? 99)) - ((b.seat_row ?? 99) * 100 + (b.seat_col ?? 99)) || byName(a, b)).slice(0, 16)
    const ids = new Set(pick.map((x) => x.id))
    update('sc_classrooms', cls.id, { rows_count: 4, seats_per_row: 4, row_labels: gs.slice(0, 4).map((g) => g.name) })
    pick.forEach((st, i) => { const b = Math.floor(i / 4), k = i % 4; update('sc_students', st.id, { group_id: gs[b].id, seat_row: Math.floor(b / 2) * 2 + Math.floor(k / 2), seat_col: (b % 2) * 2 + (k % 2) }) })
    for (const st of idx.students) if (!ids.has(st.id)) update('sc_students', st.id, { group_id: null, seat_row: null, seat_col: null })
    gs.slice(0, 4).forEach((g) => g.leader_id && update('sc_groups', g.id, { leader_id: null }))
    localStorage.removeItem('sc-zoom'); setTimeout(fit, 50)
    toast('تم تجهيز تقسيمة 4×4', 'success')
  }
  const addRow = () => update('sc_classrooms', cls.id, { rows_count: cls.rows_count + 1 })

  const printSeating = (title) => {
    const cells = []
    for (let r = 0; r < cls.rows_count; r++) {
      const tds = []
      for (let c = 0; c < cls.seats_per_row; c++) {
        const s = seatMap.get(r + ':' + c)
        tds.push(`<td class="seat">${s ? esc(s.full_name) : '<span class="muted">—</span>'}</td>`)
      }
      cells.push(`<tr><th>${esc(rowLabel(r))}</th>${tds.join('')}</tr>`)
    }
    printHTML(title, `<h1>${esc(title)}: ${esc(cls.name)}${cls.subject ? ' – ' + esc(cls.subject) : ''}</h1><div class="muted">${new Date().toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · عدد الطلاب: ${idx.students.length}</div>
    <style>td.seat{min-width:90px;height:44px;font-weight:600;text-align:center}th{background:#f1f5f9}</style>
    <table><tr><th>الصف \ المقعد</th>${Array.from({ length: cls.seats_per_row }, (_, c) => `<th>مقعد ${c + 1}</th>`).join('')}</tr>${cells.join('')}</table>
    <div class="muted" style="margin-top:14px">توقيع المعلم: ..............................</div>`)
  }

  const seatW = Math.round(104 * zoom)
  const zS = layout === 'groups' ? zoom : 1
  // layouts driven by group membership: each group stays together, layouts only change how its seats are placed
  const clusters = (() => {
    const out = idx.groups.map((g) => ({ g, list: idx.students.filter((s) => s.group_id === g.id).sort((a, b) => roleRank(a) - roleRank(b) || byName(a, b)) })).filter((c) => c.list.length)
    const rest = idx.students.filter((s) => !s.group_id || !groupsMap.has(s.group_id)).sort(byName)
    if (rest.length) out.push({ g: null, list: rest })
    return out
  })()
  const seatEl = (s, w) => (
    <SeatSlot key={s.id} id={`auto:${s.id}`} w={w}>
      <StudentSeat s={s} w={w} zoom={zS}
        ind={s.indicator_id ? indMap.get(s.indicator_id) : null}
        stat={idx.stats.get(s.id)}
        group={s.group_id ? groupsMap.get(s.group_id) : null}
        activeStatus={activeTask ? (idx.assignmentsByStudent.get(s.id) || []).find((a) => a.task_id === activeTask.id)?.status : null}
        selected={selected.has(s.id) || pickCur === s.id} picked={pickCur === s.id} att={mode === 'attend' ? (attMap.get(s.id) || 'none') : null} dim={matches && !matches.has(s.id)} onClick={onSeatClick} />
    </SeatSlot>
  )
  const chip = (c) => <span className="shine glossy chipx text-[11px] whitespace-nowrap font-bold px-2 py-0.5 rounded-full text-white" style={{ background: c.g ? '#0ea5e9' : '#64748b' }}>{c.g?.name || 'بدون مجموعة'}</span>
  const box = (c, children, cls2 = '') => {
    const gk = c.g?.id || 'none'; const o = goff[gk]
    return (
    <div key={gk} data-gbox className={'rounded-2xl p-2 shrink-0 max-w-full ' + cls2} style={{ minWidth: 112, border: `3px solid ${c.g ? '#0ea5e9' : '#94a3b8'}`, background: (c.g ? '#0ea5e9' : '#94a3b8') + '2e', position: 'relative', transform: o && (o.x || o.y) ? `translate(${o.x}px,${o.y}px)` : undefined, width: o?.w, height: o?.h, maxWidth: o?.w ? 'none' : undefined, overflow: o?.w || o?.h ? 'auto' : undefined, zIndex: gdrag === gk ? 30 : undefined, boxShadow: gdrag === gk ? '0 14px 30px rgba(0,0,0,.4)' : undefined }}>
      <div onPointerDown={startGDrag(gk)} title="اسحب لتحريك المجموعة" className="mb-1.5 px-1 flex items-center justify-between gap-2" style={{ touchAction: 'none', cursor: 'grab' }}>{chip(c)}<span className="text-white/90 text-base leading-none select-none">✥</span></div>{children}
      <div onPointerDown={startGResize(gk)} title="اسحب لتكبير أو تصغير المربع" className="absolute left-0 bottom-0 w-9 h-9 grid place-items-center text-lg select-none" style={{ touchAction: 'none', cursor: 'nesw-resize', color: '#1a5499', background: 'rgba(255,255,255,.75)', borderTopRightRadius: 14, borderBottomLeftRadius: 12 }}>⤡</div>
    </div>
    )
  }

  const autoLayout = (() => {
    const n = clusters.length
    if (!n) return <div className="text-center text-white/90 py-10">لا توجد مجموعات بعد. أنشئ الفرق من «الفرق والنقاط» ← «إنشاء فرق».</div>
    if (layout === 'u') {
      const w = 78
      const side = n >= 3 ? Math.max(1, Math.floor(n / 3)) : n === 2 ? 1 : 0
      const right = clusters.slice(0, side), bottom = clusters.slice(side, n - side), left = clusters.slice(n - side).reverse()
      const arm = (list) => <div className="flex flex-col gap-3">{list.map((c) => box(c, <div className="flex flex-col items-center gap-1.5">{c.list.map((s) => seatEl(s, w))}</div>, 'w-full'))}</div>
      return (
        <div className="grid gap-3 justify-between grid-cols-[auto_minmax(40px,1fr)_auto]">
          <div className="self-start w-auto">{arm(right)}</div>
          <div className="grid rounded-2xl place-items-center text-white/50 font-bold text-sm min-h-[120px]" style={{ background: 'rgba(31,111,197,.06)', border: '1px solid rgba(31,111,197,.25)' }}>ساحة الفصل</div>
          <div className="self-start w-auto">{arm(left)}</div>
          {bottom.length > 0 && <div className="col-span-3 flex flex-row flex-wrap justify-center gap-3">{bottom.map((c) => box(c, <div className="flex flex-wrap justify-center gap-x-3 gap-y-2">{c.list.map((s) => <div key={s.id} className="shrink-0">{seatEl(s, w)}</div>)}</div>, 'w-auto'))}</div>}
        </div>
      )
    }
    if (layout === 'rows' || layout === 'horseshoe') {
      const all = clusters.flatMap((c) => c.list), w = 78
      const cell = (st) => <div key={st.id} className="shrink-0 rounded-xl" style={{ background: 'rgba(31,111,197,.08)' }}>{seatEl(st, w)}</div>
      if (layout === 'rows') {
        const per = Math.max(3, Math.ceil(Math.sqrt(all.length * 1.5)))
        return <div className="flex flex-wrap justify-center gap-2" style={{ maxWidth: per * (w + 8), margin: '0 auto' }}>{all.map(cell)}</div>
      }
      const side = Math.max(1, Math.round(all.length * 0.3))
      const right = all.slice(0, side), bottom = all.slice(side, all.length - side), left = all.slice(all.length - side).reverse()
      return (
        <div className="grid gap-3 justify-between grid-cols-[auto_minmax(40px,1fr)_auto]">
          <div className="flex flex-col gap-2">{right.map(cell)}</div>
          <div className="grid rounded-2xl place-items-center text-white/50 font-bold text-sm min-h-[120px]" style={{ background: 'rgba(31,111,197,.06)', border: '1px solid rgba(31,111,197,.25)' }}>ساحة الفصل</div>
          <div className="flex flex-col gap-2">{left.map(cell)}</div>
          <div className="col-span-3 flex flex-row flex-wrap justify-center gap-2">{bottom.map(cell)}</div>
        </div>
      )
    }
    if (layout === 'pairs') {
      const w = 92
      const desk = (a, i) => <div key={i} className="rounded-xl p-1.5 flex gap-1.5" style={{ background: 'rgba(31,111,197,.1)' }}>{a.map((s) => seatEl(s, w))}</div>
      return <div className="flex flex-wrap justify-center gap-4">{clusters.map((c) => box(c, <div className="flex flex-col gap-2.5">{[c.list.slice(0, 2), c.list.slice(2, 4), c.list.slice(4, 6), c.list.slice(6, 8)].filter((a) => a.length).map(desk)}</div>))}</div>
    }
    const w = 84
    return (
      <div className="flex flex-wrap justify-center items-start gap-2">{clusters.map((c) => box(c, <div className="flex flex-col gap-1.5">{c.list.map((s) => <div key={s.id} className="rounded-xl" style={{ background: 'rgba(31,111,197,.08)' }}>{seatEl(s, w)}</div>)}</div>, 'box-compact'))}
      </div>
    )
  })()
  const dragStudent = dragId ? data.sc_students.get(dragId) : null
  const selCount = selected.size
  const pickRandom = () => {
    if (pickBusy.current) return
    setPickGWin(null); setPickG(null)
    const pool = idx.students.filter((s) => attMap.get(s.id) !== 'absent')
    if (!pool.length) { toast('لا يوجد طلاب', 'error'); return }
    pickBusy.current = true; setPickWin(null); setTools(false)
    const target = pool[Math.floor(Math.random() * pool.length)]
    const steps = 26 + Math.floor(Math.random() * pool.length)
    let i = 0
    const run = () => {
      if (i >= steps) { setPickCur(target.id); pickBusy.current = false; setPickWin(target); sfx.fanfare(); speakName(target.full_name).catch?.(() => {}); return }
      setPickCur(i === steps - 1 ? target.id : pool[Math.floor(Math.random() * pool.length)].id)
      sfx.tick(i)
      i++
      setTimeout(run, 70 + (i / steps) ** 3 * 330)
    }
    run()
  }

  const pickGroup = () => {
    if (pickBusy.current) return
    setPickCur(null); setPickWin(null)
    const pool = idx.groups.filter((g) => idx.students.some((s) => s.group_id === g.id && s.seat_row != null))
    if (!pool.length) { toast('لا توجد مجموعات جالسة', 'error'); return }
    pickBusy.current = true; setPickGWin(null); setTools(false)
    const target = pool[Math.floor(Math.random() * pool.length)]
    const steps = 18 + Math.floor(Math.random() * pool.length)
    let i = 0
    const run = () => {
      if (i >= steps) { setPickG(target.id); pickBusy.current = false; setPickGWin(target); sfx.fanfare(); speakName(target.name).catch?.(() => {}); return }
      setPickG(i === steps - 1 ? target.id : pool[Math.floor(Math.random() * pool.length)].id)
      sfx.tick(i)
      i++
      setTimeout(run, 80 + (i / steps) ** 3 * 300)
    }
    run()
  }

  return (
    <div className="seat-white p-3 sm:p-5 space-y-3 min-h-[calc(100dvh-4.2rem)]" style={{ background: '#fff' }}>
      {/* tools live under the gear */}
      {tools && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-end justify-center no-print" onClick={() => setTools(false)}>
          <div role="dialog" aria-label="أدوات الفصل" className="sc-seat-tools bg-white rounded-t-3xl w-full sm:max-w-md max-h-[88dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="sc-seat-tools-head"><h2><Ico n="w_gear" /> أدوات الفصل</h2><button type="button" aria-label="إغلاق أدوات الفصل" onClick={() => setTools(false)}><Ico n="x" /></button></div>
            <div className="px-4 pb-2"><Segmented value={mode} onChange={(m) => { setMode(m); if (m !== 'brush') setBrush(null); if (m === 'open') setSelected(new Set()) }}
              options={[{ value: 'open', label: <><Ico n="user" /> فتح الملف</> }, { value: 'select', label: <><Ico n="check" /> تحديد</> }, { value: 'brush', label: <><Ico n="edit" /> مؤشر</> }]} /></div>
            <div className="px-4 pb-2 flex items-center gap-2">
              <input className={inputCls + ' flex-1 !py-2'} aria-label="بحث عن طالب" placeholder="بحث عن طالب" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="px-4 pb-3 flex items-center gap-1">
              <Btn size="sm" variant="ghost" onClick={() => setZ(zoom - 0.1)}>－</Btn>
              <input type="range" min="0.5" max="1.8" step="0.05" value={zoom} onChange={(e) => setZ(+e.target.value)} className="flex-1 accent-brand-600" />
              <Btn size="sm" variant="ghost" onClick={() => setZ(zoom + 0.1)}>＋</Btn>
              <Btn size="sm" variant="ghost" onClick={() => { fit(); setTools(false) }}><Ico n="fit" /> ملاءمة</Btn>
            </div>
            {[
              ['dice', 'اختيار عشوائي هنا', () => { setTools(false); setPickAsk(true) }],
              ['clock', 'المؤقت', () => { setTools(false); act('timer') }],
              ['undo', 'تراجع عن آخر إجراء', () => { undo(); setTools(false) }],
              ['check', mode === 'attend' ? 'إنهاء التحضير' : 'تحضير باللمس', () => { setTools(false); if (mode === 'attend') { setMode('open') } else { setMode('attend'); setBrush(null); setSelected(new Set()) } }],
              ['grid', 'تقسيمة 4×4', () => { setTools(false); layout44() }],
              ['clipboard', 'وضع الاختبار', () => { setTools(false); setShowExam(true) }],
              ['shuffle', 'ترتيب المقاعد', () => { setTools(false); setShowArrange(true) }],
              ['plus', 'صف جديد', () => { addRow(); setTools(false) }],
              ['user', 'إضافة طالب', () => { setTools(false); window.dispatchEvent(new Event('sc-add-students')) }],
              ['edit', 'تعديل الفصل', () => { setTools(false); act('edit') }],
              ['menu', 'القائمة (كل الصفحات)', () => { setTools(false); act('menu') }],
            ].map(([ic, tx, f]) => (
              <button key={tx} onClick={f} className="w-full flex items-center gap-4 px-5 py-3.5 text-start border-t border-slate-100 text-base font-semibold"><span className="sc-seat-tool-icon"><Ico n={ic} size="20" /></span>{tx}</button>
            ))}
          </div>
        </div>
      )}
      {pickAsk && (
        <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4 fade-in" onClick={() => setPickAsk(false)}>
          <div className="pop-white pop-in rounded-3xl p-6 text-center text-white w-full max-w-xs" style={{ background: 'linear-gradient(160deg,rgba(31,111,197,.55),rgba(18,60,115,.78))', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1.5px solid rgba(255,255,255,.45)', boxShadow: '0 20px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.5)' }} onClick={(e) => e.stopPropagation()}>
            <div className="font-extrabold text-lg text-white mb-1">🎲 اختيار عشوائي</div>
            <div className="text-sm text-white/85 mb-4">ماذا تريد أن تختار؟</div>
            <div className="grid grid-cols-2 gap-3">
              <button className="glossy pressable rounded-2xl py-5 font-bold text-white text-lg leading-8" style={{ background: '#1f6fc5', backgroundImage: 'none' }} onClick={() => { setPickAsk(false); setTimeout(pickRandom, 50) }}>👤<br />طالب</button>
              <button className="glossy pressable rounded-2xl py-5 font-bold text-white text-lg leading-8" style={{ background: '#1a5499', backgroundImage: 'none' }} onClick={() => { setPickAsk(false); setTimeout(pickGroup, 50) }}>👥<br />مجموعة</button>
            </div>
          </div>
        </div>
      )}
      {pickGWin && (
        <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4 fade-in" onClick={() => { setPickGWin(null); setPickG(null) }}>
          <div className="pop-white pop-in rounded-3xl p-6 text-center text-white w-full max-w-sm" style={{ background: 'linear-gradient(160deg,rgba(31,111,197,.55),rgba(18,60,115,.78))', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1.5px solid rgba(255,255,255,.45)', boxShadow: '0 20px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.5)' }} onClick={(e) => e.stopPropagation()}>
            <div className="text-sm text-white/85 mb-3">المجموعة المختارة 🎉</div>
            <div className="text-3xl font-extrabold leading-snug" style={{ color: pickGWin.color }}>{pickGWin.name}</div>
            <div className="mt-3 text-white/90 text-sm leading-7">{idx.students.filter((s) => s.group_id === pickGWin.id && s.seat_row != null).sort(byName).map((s) => s.full_name).join('، ') || '—'}</div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 rounded-xl text-white font-bold py-3" style={{ background: '#1f6fc5' }} onClick={() => { setPickGWin(null); setTimeout(pickGroup, 50) }}>🎲 التالي</button>
              <button className="flex-1 rounded-xl bg-black/30 border border-white/30 text-white py-3 active:scale-95" onClick={() => { setPickGWin(null); setPickG(null) }}>✕ إغلاق</button>
            </div>
          </div>
        </div>
      )}
      {pickWin && (
        <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4 fade-in" onClick={() => { setPickWin(null); setPickCur(null) }}>
          <div className="pop-white pop-in rounded-3xl p-6 text-center text-white w-full max-w-sm" style={{ background: 'linear-gradient(160deg,rgba(31,111,197,.55),rgba(18,60,115,.78))', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1.5px solid rgba(255,255,255,.45)', boxShadow: '0 20px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.5)' }} onClick={(e) => e.stopPropagation()}>
            <div className="text-sm text-white/85 mb-3">الطالب المختار 🎉</div>
            <div className="flex justify-center"><Avatar student={pickWin} size={190} /></div>
            <div className="text-3xl font-extrabold mt-4 leading-snug">{dn(pickWin.full_name)} <QuickCoin student={pickWin} /></div>
            <div className="mt-3"><button className="px-3 py-1.5 rounded-full bg-slate-100 font-semibold text-xs" onClick={() => speakName(pickWin.full_name)}>🔊 أعِد النطق</button></div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 rounded-xl text-white font-bold py-3" style={{ background: '#1f6fc5' }} onClick={() => { setPickWin(null); setTimeout(pickRandom, 50) }}>🎲 التالي</button>
              <button className="flex-1 rounded-xl bg-black/30 border border-white/30 text-white py-3 active:scale-95" onClick={() => { setPickWin(null); setPickCur(null) }}>✕ إغلاق</button>
            </div>
          </div>
        </div>
      )}
      {/* indicator palette */}
      {mode !== 'open' && <div className="bg-white border border-slate-200 rounded-2xl px-3 py-2 flex items-center gap-1.5 overflow-x-auto scroll-thin shadow-card">
        <span className="text-xs font-semibold text-slate-500 whitespace-nowrap ml-1">المؤشرات:</span>
        {indicators.map((ind) => (
          <button key={ind.id} onClick={() => pickIndicator(ind)} title={selCount ? `تطبيق على ${selCount} طالب` : 'اختر ثم اضغط على الطلاب'}
            className={`flex items-center gap-1 whitespace-nowrap px-2.5 py-1.5 rounded-full text-sm border transition ${brush?.id === ind.id ? 'ring-2 ring-offset-1' : 'hover:bg-slate-50'}`}
            style={{ borderColor: ind.color + '66', color: ind.color, ...(brush?.id === ind.id ? { '--tw-ring-color': ind.color, background: ind.color + '14' } : {}) }}>
            <SeatIndicator ind={ind} /><span className="font-medium">{ind.name}</span>
          </button>
        ))}
        <button onClick={() => pickIndicator(null)} className={`whitespace-nowrap px-2.5 py-1.5 rounded-full text-sm border border-slate-200 text-slate-500 hover:bg-slate-50 ${brush === 'clear' ? 'ring-2 ring-slate-400' : ''}`}>⚪ إزالة المؤشر</button>
        <Btn size="sm" variant="ghost" onClick={() => setShowInd(true)} className="whitespace-nowrap">⚙️ إدارة</Btn>
      </div>}

      {mode === 'attend' && (
        <div className="flex flex-wrap items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-3 py-2 text-sm fade-in">
          <span>✅ اضغط على مقعد الطالب: يتحول إلى <b>حاضر</b>، وضغطة ثانية <b>غائب</b>. اليوم: حاضر <b>{attCount.p}</b> • غائب <b>{attCount.a}</b> • لم يُسجَّل <b>{idx.students.length - attCount.p - attCount.a}</b></span>
          <div className="flex-1" />
          <Btn size="sm" onClick={() => { setAttendance(idx.students.map((x) => x.id), 'present'); sfx.chime(); toast('تم تحضير الجميع', 'success') }}>✔ الكل حاضر</Btn>
          <Btn size="sm" variant="ghost" onClick={() => setMode('open')}>✕ إنهاء</Btn>
        </div>
      )}
      {mode !== 'attend' && (mode !== 'open' || selCount > 0) && (
        <div className="flex flex-wrap items-center gap-2 bg-brand-50 border border-brand-200 text-brand-800 rounded-xl px-3 py-2 text-sm fade-in">
          {mode === 'brush' && brush ? (
            <span>🖌️ اضغط على أي طالب لتطبيق: <b>{brush === 'clear' ? 'إزالة المؤشر' : `${brush.emoji} ${brush.name}`}</b></span>
          ) : (
            <span>☑️ محدد: <b>{selCount}</b> — اضغط على الطلاب، أو على رقم العمود/زر الصف لتحديد الكل، ثم اختر مؤشرًا.</span>
          )}
          <div className="flex-1" />
          {selCount > 0 && (
            <>
              <Btn size="sm" onClick={() => setSelected(new Set(idx.students.map((s) => s.id)))}>تحديد الكل</Btn>
              <Btn size="sm" onClick={() => { setAttendance([...selected], 'present'); toast('تم تسجيل الحضور', 'success') }}>✔ حاضر</Btn>
              <Btn size="sm" onClick={() => { setAttendance([...selected], 'absent'); toast('تم تسجيل الغياب', 'success') }}>✖ غائب</Btn>
              {idx.groups.length > 0 && (
                <select className={inputCls + ' !w-auto !py-1 text-xs'} value="" onChange={(e) => { [...selected].forEach((id) => update('sc_students', id, { group_id: e.target.value || null })); toast('تم النقل إلى المجموعة', 'success') }}>
                  <option value="">نقل إلى مجموعة…</option>
                  {idx.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  <option value="">بدون مجموعة</option>
                </select>
              )}
              <Btn size="sm" variant="ghost" onClick={() => setSelected(new Set())}>إلغاء التحديد</Btn>
            </>
          )}
          <Btn size="sm" variant="ghost" onClick={() => { setMode('open'); setBrush(null); setSelected(new Set()) }}>✕ إنهاء</Btn>
        </div>
      )}

      <div className="sc-seat-layouts" role="group" aria-label="عرض المقاعد">
        <div className="sc-seat-zoom"><button onClick={() => setZ(zoom - 0.1)} className="pressable" aria-label="تصغير">−</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZ(zoom + 0.1)} className="pressable" aria-label="تكبير">+</button></div>
        {[['groups', 'grid', 'مجموعات', '#1f6fc5'], ['u', 'layout_u', 'حرف U', '#6d28d9'], ['single', 'seat', 'فردي', '#0e7490'], ['pairs', 'users', 'ثنائي', '#047857'], ['rows', 'layout_rows', 'صفوف', '#a34b0c'], ['horseshoe', 'layout_horse', 'حدوة فردي', '#be185d']].map(([k, ic, label, color]) => (
          <button type="button" key={k} data-seat-layout={k} aria-pressed={layout === k} onClick={() => setLayout(k)} className="pressable sc-seat-layout" style={{ '--mode-color': color }}><Ico n={ic} size="18" />{label}</button>
        ))}
        {layout !== 'groups' && Object.keys(goff).length > 0 && <button onClick={resetGoff} className="pressable sc-seat-layout"><Ico n="refresh" /> إعادة الترتيب</button>}
      </div>
      {layout !== 'groups' && <div className="text-xs text-slate-500 ps-2">{['rows', 'horseshoe'].includes(layout) ? 'ترتيب تلقائي لكل الطلاب' : 'اسحب مقبض المجموعة لتحريكها'}</div>}

      <DndContext accessibility={dragA11y(id => dn(idx.students.find(s => s.id === id)?.full_name) || 'الطالب', id => id === 'tray' ? 'منطقة الانتظار' : `المقعد ${Number(id.split(':')[2]) + 1} في الصف ${Number(id.split(':')[1]) + 1}`)} sensors={sensors} onDragStart={(e) => setDragId(e.active.id)} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
        <div ref={gridRef} className="room-teal rounded-2xl overflow-auto scroll-thin">
          <div className={(layout === 'groups' ? 'inline-block min-w-full' : 'block w-full') + ' p-3 sm:p-4'}>
            <Stage on={layout !== 'groups'} scaleRef={stageScale}>
            {/* front of the classroom: door, whiteboard, teacher desk */}
            <div className="relative flex justify-center mb-4">
              <div className="absolute start-0 bottom-0 flex flex-col items-center" title="باب الفصل">
                <div className="relative w-14 h-24 rounded-t-lg border-4 border-amber-900 bg-gradient-to-b from-amber-700 to-amber-800 shadow-md">
                  <div className="absolute inset-x-2 top-2 h-7 rounded bg-sky-200/80 border-2 border-amber-900" />
                  <div className="absolute left-1.5 top-14 w-2.5 h-2.5 rounded-full bg-yellow-300 border border-amber-900" />
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">الباب</div>
              </div>
              <div className="w-full max-w-[13rem]">
                <div data-ondark className="rounded-xl px-2 py-1.5 text-center" style={{ background: 'linear-gradient(160deg,#1f6fc5,#154d8e)', border: '1.5px solid rgba(31,111,197,.5)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', boxShadow: '0 6px 16px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.5)' }}>
                  <div className="text-white font-bold text-sm">{cls.name}</div>
                  <div className="text-[11px] text-white/80">{activeTask ? <>المهمة الحالية: <b className="text-amber-200">{activeTask.title}</b></> : 'السبورة'}</div>
                </div>
                <div className="mx-auto w-24 h-1.5 rounded-b bg-slate-400 flex gap-1 justify-center items-center"><span className="w-4 h-1 bg-rose-500 rounded" /><span className="w-4 h-1 bg-sky-600 rounded" /><span className="w-4 h-1 bg-emerald-600 rounded" /></div>
                <div className="flex flex-col items-center mt-1.5" title="مكتب المعلم">
                  <div className="relative w-14 h-12">
                    <div className="absolute inset-x-1 top-3 bottom-0 rounded-t-xl bg-slate-500" />
                    <div className="absolute left-1/2 -translate-x-1/2 top-0 w-7 h-7 rounded-full text-amber-950 bg-amber-200 border-2 border-white grid place-items-center text-sm"><Ico n="user" size="17" /></div>
                    <div className="absolute left-1/2 -translate-x-1/2 top-6 w-9 h-6 rounded-t-full bg-indigo-500" />
                  </div>
                  <div className="-mt-2 z-10 px-3 py-0.5 rounded-md bg-gradient-to-b from-amber-200 to-amber-300 border-b-4 border-amber-800 text-[10px] font-bold text-amber-950 shadow">مكتب المعلم</div>
                </div>
              </div>
            </div>
            {layout !== 'groups' ? autoLayout : blocks ? (
              <div className="grid grid-cols-[repeat(2,max-content)] gap-x-4 gap-y-6 justify-center">
                {Array.from({ length: Math.ceil(cls.rows_count / 2) * 2 }, (_, b) => {
                  const g = idx.groups[b]
                  const rp = Math.floor(b / 2) * 2, cp = (b % 2) * 2
                  const color = /^#[0-9a-f]{6}$/i.test(g?.color || '') ? g.color : '#1976c8'
                  return (
                    <div key={b} className={`rounded-2xl p-2 shrink-0 transition-transform duration-150 ${pickG && pickG === g?.id ? 'scale-[1.12] shadow-xl ring-4 ring-white/90 relative z-10' : ''}`} style={{ border: `3px solid ${color}`, background: color + '1c' }}>
                      <div className="flex items-center justify-between mb-1.5 px-1">
                        <span className="shine glossy text-xs font-bold px-2 py-0.5 rounded-full text-slate-950" style={{ background: color + '30' }}>{g?.name || `المجموعة ${b + 1}`}</span>
                        <button onClick={() => { const ids = idx.students.filter((x) => x.seat_row != null && blockOf(x.seat_row, x.seat_col) === b).map((x) => x.id); setSelected(new Set(ids)); setMode('select') }} title="تحديد المجموعة" className="text-slate-400 hover:text-brand-700 text-sm"><Ico n="check" /></button>
                      </div>
                      {[rp, rp + 1].filter((r) => r < cls.rows_count).map((r) => (
                        <div key={r} className="flex gap-2 mb-2 last:mb-0">
                          {[cp, cp + 1].map((c) => {
                            const s = seatMap.get(r + ':' + c)
                            return (
                              <SeatSlot key={c} id={`seat:${r}:${c}`} w={seatW}>
                                {s && (
                                  <StudentSeat s={s} w={seatW} zoom={zoom}
                                    ind={s.indicator_id ? indMap.get(s.indicator_id) : null}
                                    stat={idx.stats.get(s.id)}
                                    group={s.group_id ? groupsMap.get(s.group_id) : null}
                                    activeStatus={activeTask ? (idx.assignmentsByStudent.get(s.id) || []).find((a) => a.task_id === activeTask.id)?.status : null}
                                    selected={selected.has(s.id) || pickCur === s.id} picked={pickCur === s.id} att={mode === 'attend' ? (attMap.get(s.id) || 'none') : null} dim={matches && !matches.has(s.id)} onClick={onSeatClick} />
                                )}
                              </SeatSlot>
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            ) : (<>
            {/* column headers */}
            <div className="flex items-center gap-2 mb-1">
              <div className="w-24 shrink-0" />
              <div className="flex gap-2">
                {Array.from({ length: cls.seats_per_row }, (_, c) => (
                  <button key={c} onClick={() => selectColumn(c)} title="تحديد العمود" style={{ width: seatW }} className="text-[11px] text-slate-400 hover:text-brand-700 hover:bg-brand-50 rounded py-0.5">عمود {c + 1}</button>
                ))}
              </div>
            </div>
            {Array.from({ length: cls.rows_count }, (_, r) => (
              <div key={r} className="flex items-stretch gap-2 mb-2">
                <div className="w-24 shrink-0 flex flex-col justify-center gap-1 text-xs">
                  {editingRow === r ? (
                    <input autoFocus defaultValue={rowLabel(r)} className={inputCls + ' !px-1.5 !py-1 text-xs'} onBlur={(e) => { setLabel(r, e.target.value.trim()); setEditingRow(null) }} onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
                  ) : (
                    <button onClick={() => setEditingRow(r)} className="font-semibold text-slate-600 text-right truncate hover:text-brand-700" title="إعادة التسمية">{rowLabel(r)}</button>
                  )}
                  <div className="flex gap-0.5 text-slate-400">
                    <button onClick={() => selectRow(r)} title="تحديد الصف" className="hover:text-brand-700 px-0.5"><Ico n="check" /></button>
                    <button onClick={() => moveRow(r, -1)} title="تحريك للأمام" className="hover:text-brand-700 px-0.5">▲</button>
                    <button onClick={() => moveRow(r, 1)} title="تحريك للخلف" className="hover:text-brand-700 px-0.5">▼</button>
                    <button onClick={() => deleteRow(r)} title="حذف صف المقاعد" aria-label="حذف صف المقاعد" className="rounded border border-red-200 bg-red-50 px-1 text-red-800">✕</button>
                  </div>
                </div>
                <div className="flex gap-2">
                  {Array.from({ length: cls.seats_per_row }, (_, c) => {
                    const s = seatMap.get(r + ':' + c)
                    return (
                      <SeatSlot key={c} id={`seat:${r}:${c}`} w={seatW}>
                        {s && (
                          <StudentSeat s={s} w={seatW} zoom={zoom}
                            ind={s.indicator_id ? indMap.get(s.indicator_id) : null}
                            stat={idx.stats.get(s.id)}
                            group={s.group_id ? groupsMap.get(s.group_id) : null}
                            activeStatus={activeTask ? (idx.assignmentsByStudent.get(s.id) || []).find((a) => a.task_id === activeTask.id)?.status : null}
                            selected={selected.has(s.id) || pickCur === s.id} picked={pickCur === s.id} att={mode === 'attend' ? (attMap.get(s.id) || 'none') : null} dim={matches && !matches.has(s.id)} onClick={onSeatClick} />
                        )}
                      </SeatSlot>
                    )
                  })}
                </div>
              </div>
            ))}
            </>)}
            </Stage>
          </div>
        </div>

        <Tray students={unseated} onOpen={openStudent} indMap={indMap} />

        <DragOverlay dropAnimation={null}>
          {dragStudent && <div className="opacity-90 rotate-2"><StudentSeat s={dragStudent} w={seatW} zoom={zoom} ind={dragStudent.indicator_id ? indMap.get(dragStudent.indicator_id) : null} stat={idx.stats.get(dragStudent.id)} overlay /></div>}
        </DragOverlay>
      </DndContext>

      <IndicatorManager open={showInd} onClose={() => setShowInd(false)} indicators={indicators} />
      <ArrangeModal open={showArrange} onClose={() => setShowArrange(false)} cls={cls} idx={idx} />
      <ExamModal open={showExam} onClose={() => setShowExam(false)} cls={cls} idx={idx} printSeating={printSeating} />
    </div>
  )
}

const STAGE_W = 770
// Seat plans are drawn on a fixed-size stage and scaled to fit the screen, so portrait and landscape show the same arrangement.
function Stage({ on, scaleRef, children }) {
  const outer = useRef(null), inner = useRef(null)
  const [m, setM] = useState({ s: 1, h: 0 })
  useLayoutEffect(() => {
    if (!on) return
    const calc = () => {
      const o = outer.current, i = inner.current
      if (!o || !i) return
      const cw = o.clientWidth, nh = i.offsetHeight
      if (!cw || !nh) return
      const top = o.getBoundingClientRect().top + window.scrollY
      // fit the rest of the screen below the tool row; on short landscape phones the tool row may scroll away instead
      const availH = Math.max(window.innerHeight - top - 12, window.innerHeight - 70 > 330 ? window.innerHeight * 0.75 : window.innerHeight - 70)
      const s = Math.max(0.2, Math.min(cw / STAGE_W, availH / nh, 1.25))
      scaleRef.current = s
      setM((p) => (Math.abs(p.s - s) < 0.003 && p.h === nh ? p : { s, h: nh }))
    }
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(outer.current); ro.observe(inner.current)
    window.addEventListener('resize', calc); window.addEventListener('orientationchange', calc)
    return () => { ro.disconnect(); window.removeEventListener('resize', calc); window.removeEventListener('orientationchange', calc) }
  }, [on])
  if (!on) return children
  return (
    <div ref={outer} style={{ width: '100%', position: 'relative', height: m.h * m.s }}>
      <div ref={inner} style={{ width: STAGE_W, position: 'absolute', top: 0, left: '50%', transform: `translateX(-50%) scale(${m.s})`, transformOrigin: 'top center' }}>{children}</div>
    </div>
  )
}

function SeatSlot({ id, w, children }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <div ref={setNodeRef} style={{ width: w, minHeight: Math.round(w * 0.95) }}
      className={`rounded-2xl transition ${children ? '' : 'border-2 border-dashed border-white/40'} ${isOver ? 'ring-2 ring-white bg-white/25' : ''}`}>
      {children}
    </div>
  )
}

const ROLE_SEAT_ICON = { leader: 'crown', speaker: 'mic', scribe: 'edit', extra: 'search' }
const STATUS_SEAT_ICON = { not_started: 'pause', started: 'play', working: 'w_gear', help: 'hand', submitted: 'download', graded: 'check' }
const SEAT_INDICATOR_ICON = { '⭐':'star','🏆':'trophy','🔥':'c_flame','💡':'c_bulb','📚':'book','✋':'hand','💬':'chat','🎯':'target','🧠':'c_bulb','🚀':'c_rocket','⚠':'alert','✅':'check','❌':'x' }
function SeatIndicator({ ind }) {
  const n = SEAT_INDICATOR_ICON[ind.emoji?.replace(/\ufe0f/g, '')]
  return n ? <Ico n={n} size="12" /> : <span className="sc-seat-indicator-dot" style={{ backgroundColor: ind.color }} />
}

const StudentSeat = memo(function StudentSeat({ s, w, zoom, ind, stat, group, activeStatus, selected, picked, att, dim, onClick, overlay }) {
  const drag = useDraggable({ id: s.id, disabled: overlay })
  const pct = stat?.pct
  const lv = level(pct)
  const help = activeStatus === 'help' || (!activeStatus && stat?.help)
  const name = s.full_name.split(/\s+/).slice(0, 2).join(' ')
  const fs = Math.max(12, Math.round(14 * zoom))
  return (
    <div ref={overlay ? undefined : drag.setNodeRef} {...(overlay ? {} : drag.listeners)} {...(overlay ? {} : drag.attributes)}
      aria-label={name} onClick={() => onClick?.(s)}
      style={{ width: w, opacity: drag.isDragging ? 0.3 : dim ? 0.25 : 1, borderColor: ind ? ind.color : undefined, touchAction: 'manipulation' }}
      className={`seat-c relative cursor-pointer select-none rounded-2xl flex flex-col items-center py-1 px-0.5 ${picked ? 'z-10' : ''} ${selected ? 'ring-4 ring-white bg-white/25' : ''} ${help ? 'pulse-ring' : ''}`}>
      {att && <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 z-10 rounded-full text-[11px] px-2 leading-5 text-white font-bold shadow ${att === 'present' ? 'bg-emerald-500' : att === 'absent' ? 'bg-rose-500' : 'bg-slate-400'}`}>{att === 'present' ? '✔ حاضر' : att === 'absent' ? '✖ غائب' : '؟'}</span>}
      {att === 'absent' && <div className="absolute inset-0 rounded-2xl bg-rose-500/40 pointer-events-none" />}
      {selected && <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-brand-600 text-white text-[10px] grid place-items-center">✓</span>}
      <div className={`relative rounded-full transition-transform duration-150 ${s.info?.vip ? 'vip-av' : ''} ${picked ? 'scale-[1.35] z-20' : ''}`} style={{ width: Math.round(w * 0.64), height: Math.round(w * 0.64), boxShadow: ind ? `0 0 0 3px ${ind.color}` : undefined }}>
        {ind && <span title={ind.name} className="sc-seat-indicator" style={{ color: ind.color }}><SeatIndicator ind={ind} /></span>}
        {activeStatus && <span className="absolute -top-1 -right-1 z-10 rounded-full text-[9px] px-1 leading-4 text-white shadow" style={{ background: STATUS[activeStatus].color }} title={STATUS[activeStatus].label}><Ico n={STATUS_SEAT_ICON[activeStatus]} size="11" /></span>}
        <Avatar student={s} size={Math.round(w * 0.64)} className="ring-[3px] ring-white shadow-lg" />
        {s.info?.role && <span className="absolute -bottom-1 -left-1 z-10 grid place-items-center rounded-full bg-white shadow leading-none" style={{ width: Math.max(16, Math.round(w * 0.26)), height: Math.max(16, Math.round(w * 0.26)), fontSize: Math.max(10, Math.round(w * 0.16)) }}><Ico n={ROLE_SEAT_ICON[s.info.role] || "user"} size="12" /></span>}
        {!s.photo && !overlay && (
          <label onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()} className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white shadow border border-slate-200 grid place-items-center text-xs cursor-pointer" title="إضافة صورة"><Ico n="camera" size="14" />
            <input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) update('sc_students', s.id, { photo: await resizeImage(await fileToDataURL(f)) }) }} />
          </label>
        )}
      </div>
{s.info?.role && (() => { const r = ROLES.find((x) => x[0] === s.info.role); return r ? <div className="mt-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 font-bold text-white whitespace-nowrap" style={{ fontSize: 10, background: '#1f6fc5' }}>{r[3]}</div> : null })()}
      <div className="flex items-center gap-0.5 w-full mt-1"><div className="flex-1 min-w-0 text-center font-bold text-white leading-[1.15] break-words" style={{ fontSize: Math.max(9, Math.min(fs, Math.round(w * 0.2))), overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', textShadow: '0 1px 3px rgba(0,0,0,.55)' }}>{name}</div></div>
      {!overlay && <div className="w-full flex justify-end"><QuickCoin student={s} compact /></div>}
      
      {showLevels() && zoom >= 0.7 && pct != null && <div className="text-white/85 font-semibold leading-none mt-0.5" style={{ fontSize: fs * 0.78, textShadow: '0 1px 2px rgba(0,0,0,.5)' }}>{fmt(pct, 0)}%</div>}
    </div>
  )
})

function Tray({ students, onOpen, indMap }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'tray' })
  return (
    <div ref={setNodeRef} className={`rounded-xl border p-2 flex flex-wrap items-center gap-1.5 transition shadow-card ${isOver ? 'border-brand-400 bg-brand-50' : 'border-slate-200 bg-white'}`}>
      <span className="text-xs font-bold text-slate-600 whitespace-nowrap px-1"><Ico n="seat" /> الانتظار ({students.length})</span>
      {students.map((s) => <TrayChip key={s.id} s={s} onOpen={onOpen} ind={s.indicator_id ? indMap.get(s.indicator_id) : null} />)}
      {!students.length && <span className="text-[11px] text-slate-400">الكل جالس ✓ — اسحب طالبًا هنا لإزالته من مقعده</span>}
    </div>
  )
}
function TrayChip({ s, onOpen, ind }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: s.id })
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} onClick={() => onOpen(s.id)} style={{ opacity: isDragging ? 0.3 : 1 }}
      className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-full pl-2.5 pr-1 py-0.5 cursor-grab text-xs font-semibold">
      <Avatar student={s} size={22} />{dn(s.full_name)}<QuickCoin student={s} compact />{ind && <span title={ind.name} style={{ color: ind.color }}><SeatIndicator ind={ind} /></span>}
    </div>
  )
}

function ArrangeModal({ open, onClose, cls, idx }) {
  const [by, setBy] = useState('name')
  const tkey = 'sc-talky-' + cls.id
  const [talky, setTalky] = useState(() => { try { return new Set(JSON.parse(localStorage.getItem(tkey) || '[]')) } catch { return new Set() } })
  if (!open) return null
  const toggleTalky = (id) => setTalky((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const run = () => {
    if (by === 'separate') {
      localStorage.setItem(tkey, JSON.stringify([...talky]))
      const T = idx.students.filter((s) => talky.has(s.id))
      const O = [...idx.students.filter((s) => !talky.has(s.id))].sort(byName)
      const per = cls.seats_per_row
      let rows = cls.rows_count
      while (rows * per < idx.students.length) rows += 1
      if (rows !== cls.rows_count) update('sc_classrooms', cls.id, { rows_count: rows })
      // talkative students first: greedy farthest-apart seats, with a slight preference for the front
      const taken = new Set()
      const chosen = []
      const free = () => { const p = []; for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) if (!taken.has(r + ':' + c)) p.push([r, c]); return p }
      for (const t of T) {
        let best = null, bestScore = -1
        for (const [r, c] of free()) {
          let d = 1e9
          for (const [rr, cc] of chosen) d = Math.min(d, (r - rr) ** 2 + (c - cc) ** 2)
          const score = (chosen.length ? d : 0) - r * 0.4 // front rows preferred
          if (score > bestScore) { bestScore = score; best = [r, c] }
        }
        if (!best) break
        taken.add(best[0] + ':' + best[1]); chosen.push(best)
        update('sc_students', t.id, { seat_row: best[0], seat_col: best[1] })
      }
      const rest = free().sort((a, b) => a[0] - b[0] || a[1] - b[1])
      O.forEach((s, i) => { if (rest[i] && (s.seat_row !== rest[i][0] || s.seat_col !== rest[i][1])) update('sc_students', s.id, { seat_row: rest[i][0], seat_col: rest[i][1] }) })
      toast(`أُبعد ${arN(T.length, AR_STUDENT)} عن بعضهم ووُزّع الباقون`, 'success')
      onClose()
      return
    }
    let list = [...idx.students]
    if (by === 'name') list.sort(byName)
    if (by === 'grade_desc') list.sort((a, b) => (idx.stats.get(b.id)?.pct ?? -1) - (idx.stats.get(a.id)?.pct ?? -1))
    if (by === 'grade_asc') list.sort((a, b) => (idx.stats.get(a.id)?.pct ?? 999) - (idx.stats.get(b.id)?.pct ?? 999))
    if (by === 'group') list.sort((a, b) => (a.group_id || '~').localeCompare(b.group_id || '~') || byName(a, b))
    if (by === 'random') list = list.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    if (by === 'compact') list.sort((a, b) => ((a.seat_row ?? 1e6) * 1000 + (a.seat_col ?? 0)) - ((b.seat_row ?? 1e6) * 1000 + (b.seat_col ?? 0)))
    const per = cls.seats_per_row
    const need = Math.ceil(list.length / per)
    if (need > cls.rows_count) update('sc_classrooms', cls.id, { rows_count: need })
    list.forEach((s, i) => {
      const r = Math.floor(i / per), c = i % per
      if (s.seat_row !== r || s.seat_col !== c) update('sc_students', s.id, { seat_row: r, seat_col: c })
    })
    toast('تمت إعادة ترتيب المقاعد', 'success')
    onClose()
  }
  const opts = [['name', 'أبجديًا حسب الاسم'], ['grade_desc', 'حسب الدرجة (الأعلى في الأمام)'], ['grade_asc', 'حسب الدرجة (الأقل في الأمام للمتابعة)'], ['group', 'حسب المجموعات'], ['random', 'عشوائيًا'], ['separate', '🤐 إبعاد كثيري الكلام عن بعضهم'], ['compact', 'ملء المقاعد الفارغة مع الحفاظ على الترتيب']]
  return (
    <Modal open onClose={onClose} title="ترتيب المقاعد تلقائيًا" footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={run}>تطبيق</Btn></>}>
      <div className="space-y-2">
        {opts.map(([v, l]) => (
          <label key={v} className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${by === v ? 'border-brand-400 bg-brand-50' : 'border-slate-200'}`}>
            <input type="radio" checked={by === v} onChange={() => setBy(v)} className="accent-brand-600" />{l}
          </label>
        ))}
      </div>
      {by === 'separate' && (
        <div className="mt-3 rounded-xl border border-slate-200 p-3">
          <div className="text-sm font-semibold text-slate-600 mb-2">حدّد الطلاب كثيري الكلام (يُجلسون في أبعد المقاعد عن بعضهم قرب الأمام):</div>
          <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto scroll-thin">
            {[...idx.students].sort(byName).map((s) => (
              <button key={s.id} onClick={() => toggleTalky(s.id)}
                className={`rounded-full px-3 py-1 text-sm border transition ${talky.has(s.id) ? 'bg-rose-100 border-rose-300 text-rose-700 font-semibold' : 'bg-slate-50 border-slate-200'}`}>
                {talky.has(s.id) ? '🤐 ' : ''}{dn(s.full_name)}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-400 mt-2">يُحفظ هذا التحديد على الجهاز للمرة القادمة.</div>
        </div>
      )}
    </Modal>
  )
}

// Exam mode: checkerboard (alternating) seats so no two students sit side by side, with print.
function ExamModal({ open, onClose, cls, idx, printSeating }) {
  const [order, setOrder] = useState('name')
  if (!open) return null
  const run = (doPrint) => {
    let list = [...idx.students]
    if (order === 'name') list.sort(byName)
    else if (order === 'grade') list.sort((a, b) => (idx.stats.get(a.id)?.pct ?? 999) - (idx.stats.get(b.id)?.pct ?? 999))
    else list = list.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    let rows = cls.rows_count
    const cols = cls.seats_per_row
    const pos = () => { const p = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2 === 0) p.push([r, c]); return p }
    while (pos().length < list.length && rows < 60) rows += 1
    if (rows !== cls.rows_count) update('sc_classrooms', cls.id, { rows_count: rows })
    const seats = pos()
    list.forEach((s, i) => { if (s.seat_row !== seats[i][0] || s.seat_col !== seats[i][1]) update('sc_students', s.id, { seat_row: seats[i][0], seat_col: seats[i][1] }) })
    toast('تم ترتيب مقاعد الاختبار بشكل متباعد', 'success')
    onClose()
    if (doPrint) setTimeout(() => printSeating('خطة مقاعد الاختبار'), 400)
  }
  return (
    <Modal open onClose={onClose} title="وضع الاختبار"
      footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn onClick={() => run(false)}>تطبيق فقط</Btn><Btn variant="primary" onClick={() => run(true)}>تطبيق + طباعة الكشف</Btn></>}>
      <p className="text-sm text-white/85 mb-3">يوزّع الطلاب على مقاعد متبادلة (مقعد فارغ بين كل طالبين في الصف وبين الصفوف) حتى لا يجلس أحد بجانب أحد، ويُطبع كشف بالمقاعد.</p>
      <div className="space-y-2">
        {[['name', 'ترتيب أبجدي حسب الاسم'], ['grade', 'الأقل درجة في الأمام للمتابعة'], ['random', 'عشوائي']].map(([v, l]) => (
          <label key={v} className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer ${order === v ? 'border-brand-400 bg-brand-50' : 'border-slate-200'}`}>
            <input type="radio" checked={order === v} onChange={() => setOrder(v)} className="accent-brand-600" />{l}
          </label>
        ))}
      </div>
      <p className="text-xs text-slate-400 mt-3">إذا لم تكفِ المقاعد المتباعدة تُضاف صفوف جديدة تلقائيًا.</p>
    </Modal>
  )
}
