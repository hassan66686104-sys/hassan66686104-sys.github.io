import { dragA11y } from '../lib/dragA11y'
import QuickCoin from '../components/QuickCoin'
import { useMemo, useState } from 'react'
import { DndContext, DragOverlay, MouseSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, useDraggable, useDroppable } from '@dnd-kit/core'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { insert, update, remove, toast } from '../lib/store'
import { fmt, level, byName, dn } from '../lib/utils'
import { playPoints } from '../lib/sound'
import { levelOf, goodOf, badOf, roleRank } from '../lib/studentdata'
import { Btn, Avatar, inputCls, Empty, Progress, Modal, Field } from '../components/ui'

const COLORS = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#ef4444', '#eab308', '#14b8a6', '#ec4899', '#6366f1', '#84cc16']

export default function GroupsView({ cls, idx, openStudent, onExit }) {
  const [hist, setHist] = useState([])
  const [dragId, setDragId] = useState(null)
  const [auto, setAuto] = useState(false)
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }), useSensor(KeyboardSensor))
  const members = useMemo(() => {
    const m = new Map(idx.groups.map((g) => [g.id, []]))
    m.set(null, [])
    for (const s of [...idx.students].sort(byName)) (m.get(s.group_id) || m.get(null)).push(s)
    for (const l of m.values()) l.sort((a, b) => roleRank(a) - roleRank(b))
    return m
  }, [idx])
  const perf = useMemo(() => idx.groups.map((g) => {
    const list = members.get(g.id) || []
    const pcts = list.map((s) => idx.stats.get(s.id)?.pct).filter((v) => v != null)
    const tasksT = list.reduce((a, s) => a + (idx.stats.get(s.id)?.tasksTotal || 0), 0)
    const tasksD = list.reduce((a, s) => a + (idx.stats.get(s.id)?.tasksDone || 0), 0)
    const part = list.reduce((a, s) => a + (idx.stats.get(s.id)?.participation || 0), 0)
    return { g, count: list.length, avg: pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null, taskPct: tasksT ? (tasksD / tasksT) * 100 : null, part }
  }), [idx, members])

  const addGroup = () => insert('sc_groups', { classroom_id: cls.id, name: `المجموعة ${idx.groups.length + 1}`, color: COLORS[idx.groups.length % COLORS.length], sort: idx.groups.length })
  const onDragEnd = ({ active, over }) => {
    setDragId(null)
    if (!over) return
    const gid = over.id === 'none' ? null : over.id
    const s = idx.students.find((x) => x.id === active.id)
    if (!s || s.group_id === gid) return
    const old = idx.groups.find((g) => g.leader_id === s.id)
    setHist((h) => [...h, { sid: s.id, gid: s.group_id || null, leader: old ? old.id : null }])
    if (old) update('sc_groups', old.id, { leader_id: null })
    update('sc_students', s.id, { group_id: gid })
  }
  const undo = () => { const h = hist[hist.length - 1]; if (!h) return; update('sc_students', h.sid, { group_id: h.gid }); if (h.leader) update('sc_groups', h.leader, { leader_id: h.sid }); setHist((x) => x.slice(0, -1)); toast('تم التراجع عن آخر نقل', 'success') }
  const dragS = dragId ? idx.students.find((s) => s.id === dragId) : null
  const chart = perf.map((p) => ({ name: p.g.name, 'النقاط': p.g.points, 'متوسط الدرجات %': p.avg == null ? 0 : +p.avg.toFixed(1), 'إنجاز المهام %': p.taskPct == null ? 0 : +p.taskPct.toFixed(1) }))

  return (
    <div className="p-3 sm:p-5 space-y-3">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="text-sm text-slate-500">اسحب الطلاب بين المجموعات لنقلهم.</div>
        <div className="flex-1" />
        <Btn size="sm" onClick={undo} disabled={!hist.length}>↩ تراجع{hist.length ? ` (${hist.length})` : ''}</Btn>
        <Btn size="sm" onClick={() => setAuto(true)}>🎲 توزيع تلقائي</Btn>
        <Btn size="sm" variant="primary" onClick={addGroup}>＋ مجموعة</Btn>
        {onExit && <button type="button" onClick={onExit} aria-label="إغلاق" title="خروج من وضع التعديل" className="pressable w-9 h-9 rounded-full grid place-items-center text-lg font-black text-white" style={{ background: '#dc2638' }}>✕</button>}
      </div>
      <DndContext accessibility={dragA11y(id => dn(idx.students.find(s => s.id === id)?.full_name) || 'الطالب', id => id === 'none' ? 'الطلاب بلا مجموعة' : (idx.groups.find(g => g.id === id)?.name || 'المجموعة'))} sensors={sensors} onDragStart={(e) => setDragId(e.active.id)} onDragEnd={onDragEnd} onDragCancel={() => setDragId(null)}>
        {idx.groups.length === 0 ? <Empty icon="👥" title="لا توجد مجموعات">أنشئ مجموعات يدويًا أو وزّع الطلاب تلقائيًا.</Empty> : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {perf.map((p, i) => <GroupCard key={p.g.id} className={cls.name} p={p} rank={[...perf].sort((a, b) => b.g.points - a.g.points).findIndex((x) => x.g.id === p.g.id) + 1} list={members.get(p.g.id) || []} idx={idx} openStudent={openStudent} />)}
          </div>
        )}
        <Pool list={members.get(null)} openStudent={openStudent} />
        <DragOverlay dropAnimation={null}>{dragS && <Chip s={dragS} overlay />}</DragOverlay>
      </DndContext>

      {idx.groups.length > 1 && (
        <div className="glass-pane rounded-2xl border border-slate-100 shadow-card p-4">
          <div className="font-bold text-slate-700 text-sm mb-2">مقارنة أداء المجموعات</div>
          <div className="h-72" dir="ltr">
            <ResponsiveContainer><BarChart data={chart}><CartesianGrid stroke="#f1f5f9" /><XAxis dataKey="name" tick={{ fontSize: 11 }} reversed /><YAxis orientation="right" tick={{ fontSize: 11 }} width={36} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="النقاط" fill="#f59e0b" radius={[6, 6, 0, 0]} /><Bar dataKey="متوسط الدرجات %" fill="#1f6fc5" radius={[6, 6, 0, 0]} /><Bar dataKey="إنجاز المهام %" fill="#6366f1" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </div>
      )}
      <AutoModal open={auto} onClose={() => setAuto(false)} cls={cls} idx={idx} />
    </div>
  )
}

function GroupCard({ className, p, rank, list, idx, openStudent }) {
  const { g } = p
  const { setNodeRef, isOver } = useDroppable({ id: g.id })
  const pts = (d) => { update('sc_groups', g.id, { points: (g.points || 0) + d }); playPoints(d) }
  const [custom, setCustom] = useState('')
  return (
    <div ref={setNodeRef} className={`bg-white rounded-2xl border-2 shadow-card transition ${isOver ? 'scale-[1.01]' : ''}`} style={{ borderColor: isOver ? g.color : g.color + '40' }}>
      <div className="p-3 rounded-t-2xl flex items-center gap-2" style={{ background: g.color + '14' }}>
        <input type="color" value={g.color} onChange={(e) => update('sc_groups', g.id, { color: e.target.value })} className="w-7 h-7 rounded border-0 bg-transparent" />
        <input className="font-bold bg-transparent flex-1 min-w-0 focus:bg-white rounded px-1" defaultValue={g.name} key={g.name} onBlur={(e) => e.target.value.trim() && e.target.value !== g.name && update('sc_groups', g.id, { name: e.target.value.trim() })} />
        {rank <= 3 && g.points > 0 && <span title="الترتيب">{['🥇', '🥈', '🥉'][rank - 1]}</span>}
      </div>
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2">
          <div className="text-3xl font-bold text-amber-500 tabular-nums">{g.points || 0}</div><div className="text-xs text-slate-500">نقطة</div>
          <div className="flex-1" />
          <Btn size="sm" onClick={() => pts(-1)}>−1</Btn><Btn size="sm" onClick={() => pts(1)}>+1</Btn><Btn size="sm" onClick={() => pts(2)}>+2</Btn><Btn size="sm" variant="primary" onClick={() => pts(5)}>+5</Btn><Btn size="sm" variant="primary" onClick={() => pts(10)}>+10</Btn>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <input type="number" placeholder="درجة أخرى (مثلاً 3 أو -2)" className={inputCls + ' !py-1 text-xs flex-1'} value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && +custom && (pts(Math.round(+custom)), setCustom(''))} />
          <Btn size="sm" onClick={() => { if (+custom) { pts(Math.round(+custom)); setCustom('') } }}>إضافة</Btn>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="bg-slate-50 rounded-lg p-1.5"><div className="font-bold" style={{ color: level(p.avg).color }}>{p.avg == null ? '—' : fmt(p.avg, 0) + '%'}</div><div className="text-slate-500">الدرجات</div></div>
          <div className="bg-slate-50 rounded-lg p-1.5"><div className="font-bold text-indigo-600">{p.taskPct == null ? '—' : fmt(p.taskPct, 0) + '%'}</div><div className="text-slate-500">المهام</div></div>
          <div className="bg-slate-50 rounded-lg p-1.5"><div className="font-bold text-sky-600">{p.part}</div><div className="text-slate-500">مشاركات</div></div>
        </div>
        <Progress value={p.taskPct} color={g.color} h={5} />
        <select className={inputCls + ' !py-1 text-xs'} value={g.leader_id || ''} onChange={(e) => update('sc_groups', g.id, { leader_id: e.target.value || null })}>
          <option value="">👑 اختر قائد المجموعة</option>
          {list.map((s) => <option key={s.id} value={s.id}>👑 {dn(s.full_name)}</option>)}
        </select>
        <div className="flex flex-wrap gap-1.5 min-h-[40px]">
          {list.map((s) => <Chip key={s.id} s={s} leader={g.leader_id === s.id} onOpen={openStudent} />)}
          {!list.length && <div className="text-xs text-slate-400 py-2">اسحب الطلاب إلى هنا</div>}
        </div>
        <div className="mt-3 border-t border-red-200 pt-2">
          <Btn size="sm" variant="danger" data-delete-group onClick={() => confirm(`حذف المجموعة «${g.name}» من الفصل «${className}»؟ عدد الطلاب المتأثرين: ${list.length}. يبقى الطلاب وسجلاتهم، وتُحذف المجموعة ونقاطها.`) && remove('sc_groups', g.id)}>حذف المجموعة</Btn>
        </div>
      </div>
    </div>
  )
}

function Pool({ list, openStudent }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'none' })
  return (
    <div ref={setNodeRef} className={`rounded-2xl border-2 border-dashed p-3 ${isOver ? 'border-brand-400 bg-brand-50' : 'border-slate-200 bg-white'}`}>
      <div className="text-sm font-semibold text-slate-600 mb-2">طلاب بدون مجموعة ({list.length})</div>
      <div className="flex flex-wrap gap-1.5">{list.map((s) => <Chip key={s.id} s={s} onOpen={openStudent} />)}</div>
    </div>
  )
}

function Chip({ s, leader, onOpen, overlay }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: s.id, disabled: overlay })
  return (
    <div ref={overlay ? undefined : setNodeRef} {...(overlay ? {} : listeners)} {...(overlay ? {} : attributes)} aria-label={dn(s.full_name)} onClick={() => onOpen?.(s.id)}
      style={{ opacity: isDragging ? 0.3 : 1, touchAction: 'manipulation' }}
      className={`flex items-center gap-1.5 rounded-full pl-2.5 pr-0.5 py-0.5 text-xs cursor-grab border ${leader ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200'} ${overlay ? 'shadow-lg' : ''}`}>
      <Avatar student={s} size={22} />{leader && '👑'}{s.full_name.split(' ').slice(0, 2).join(' ')}{!overlay && <QuickCoin student={s} compact />}
    </div>
  )
}

function AutoModal({ open, onClose, cls, idx }) {
  const [n, setN] = useState(4)
  const [how, setHow] = useState('balanced')
  const hasCompat = idx.students.some((x) => goodOf(x).length || badOf(x).length)
  const [compat, setCompat] = useState(hasCompat)
  if (!open) return null
  const run = () => {
    const count = Math.max(1, Math.min(50, +n || 1))
    const groups = [...idx.groups]
    for (let i = groups.length; i < count; i++) groups.push(insert('sc_groups', { classroom_id: cls.id, name: `المجموعة ${i + 1}`, color: COLORS[i % COLORS.length], sort: i }))
    let list = [...idx.students]
    const lv = (st) => levelOf(st, idx) || 2.5
    if (how === 'random') list = list.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    else list.sort((a, b) => lv(b) - lv(a) || (idx.stats.get(b.id)?.pct ?? 50) - (idx.stats.get(a.id)?.pct ?? 50) || Math.random() - 0.5)
    // initial deal: snake order keeps groups balanced by level
    const slots = Array.from({ length: count }, () => [])
    list.forEach((s, i) => {
      const round = Math.floor(i / count), pos = i % count
      slots[how === 'balanced' && round % 2 ? count - 1 - pos : pos].push(s)
    })
    let conflicts = 0
    if (compat) {
      // swap students between groups while it lowers the cost: separate incompatible pairs, keep compatible pairs together, stay level-balanced when asked
      const gl = new Map(), bl = new Map()
      for (const st of idx.students) { gl.set(st.id, new Set(goodOf(st))); bl.set(st.id, new Set(badOf(st))) }
      const mean = idx.students.reduce((a, st) => a + lv(st), 0) / Math.max(1, idx.students.length)
      const cost = () => {
        let c = 0
        for (const g of slots) {
          for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
            if (bl.get(g[i].id).has(g[j].id) || bl.get(g[j].id).has(g[i].id)) c += 100
            if (gl.get(g[i].id).has(g[j].id) || gl.get(g[j].id).has(g[i].id)) c -= 25
          }
          if (how === 'balanced' && g.length) c += 30 * Math.pow(g.reduce((a, st) => a + lv(st), 0) / g.length - mean, 2) * g.length
        }
        return c
      }
      let cur = cost()
      for (let it = 0; it < 4000 && slots.length > 1; it++) {
        const a = Math.floor(Math.random() * slots.length); let b = Math.floor(Math.random() * slots.length)
        if (a === b || !slots[a].length || !slots[b].length) continue
        const i = Math.floor(Math.random() * slots[a].length), j = Math.floor(Math.random() * slots[b].length)
        ;[slots[a][i], slots[b][j]] = [slots[b][j], slots[a][i]]
        const c = cost()
        if (c <= cur) cur = c; else [slots[a][i], slots[b][j]] = [slots[b][j], slots[a][i]]
      }
      for (const g of slots) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) if (bl.get(g[i].id).has(g[j].id) || bl.get(g[j].id).has(g[i].id)) conflicts++
    }
    slots.forEach((g, gi) => g.forEach((st) => update('sc_students', st.id, { group_id: groups[gi].id })))
    groups.slice(0, count).forEach((g) => g.leader_id && update('sc_groups', g.id, { leader_id: null }))
    toast(compat ? (conflicts ? `تم التوزيع. تعذّر فصل ${conflicts} زوج غير منسجم` : 'تم التوزيع مع مراعاة التوافق') : 'تم توزيع الطلاب على المجموعات', 'success')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="توزيع تلقائي" footer={<><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={run}>توزيع</Btn></>}>
      <Field label="عدد المجموعات"><input type="number" min="1" className={inputCls} value={n} onChange={(e) => setN(e.target.value)} /></Field>
      <div className="space-y-2">
        <label className="flex items-center gap-2"><input type="radio" checked={how === 'balanced'} onChange={() => setHow('balanced')} className="accent-brand-600" />متوازن حسب المستوى (كل مجموعة فيها متفوقون ومحتاجون للدعم)</label>
        <label className="flex items-center gap-2"><input type="radio" checked={how === 'random'} onChange={() => setHow('random')} className="accent-brand-600" />عشوائي</label>
      </div>
      <label className="flex items-center gap-2 mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2"><input type="checkbox" checked={compat} onChange={(e) => setCompat(e.target.checked)} className="accent-emerald-600 w-5 h-5" /><span className="text-sm font-semibold text-emerald-900">🤝 مراعاة التوافق (فصل غير المنسجمين وجمع المنسجمين){!hasCompat && <span className="block text-xs font-normal text-slate-500">لم تحدد توافقًا بعد: من صفحة «الطلاب».</span>}</span></label>
      <p className="text-xs text-slate-400 mt-3">يعيد توزيع جميع طلاب الفصل، وتُنشأ المجموعات الناقصة تلقائيًا.</p>
    </Modal>
  )
}
