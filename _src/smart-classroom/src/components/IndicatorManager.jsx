import { useState } from 'react'
import { insert, update, remove } from '../lib/store'
import { Btn, Modal, inputCls } from './ui'

const EMOJIS = ['🟢', '🔵', '🟡', '🟠', '🔴', '🟣', '⚪', '⭐', '🏆', '🔥', '💡', '📚', '✋', '😴', '💬', '🎯', '🧠', '🚀', '❤️', '⚠️', '✅', '❌', '🤝', '👏']

export default function IndicatorManager({ open, onClose, indicators }) {
  const [draft, setDraft] = useState({ name: '', emoji: '🟣', color: '#7c3aed' })
  if (!open) return null
  const add = () => {
    if (!draft.name.trim()) return
    insert('sc_indicators', { ...draft, name: draft.name.trim(), sort: indicators.length })
    setDraft({ name: '', emoji: '🟣', color: '#7c3aed' })
  }
  const move = (i, d) => {
    const j = i + d
    if (j < 0 || j >= indicators.length) return
    update('sc_indicators', indicators[i].id, { sort: j })
    update('sc_indicators', indicators[j].id, { sort: i })
  }
  return (
    <Modal open onClose={onClose} title="إدارة المؤشرات" wide footer={<Btn variant="primary" onClick={onClose}>تم</Btn>}>
      <div className="space-y-2 mb-5">
        {indicators.map((ind, i) => (
          <div key={ind.id} className="flex items-center gap-2 bg-slate-50 rounded-xl p-2">
            <select className={inputCls + ' !w-16 !px-1 text-lg'} value={ind.emoji} onChange={(e) => update('sc_indicators', ind.id, { emoji: e.target.value })}>
              {[...new Set([ind.emoji, ...EMOJIS])].map((e) => <option key={e}>{e}</option>)}
            </select>
            <input className={inputCls} defaultValue={ind.name} onBlur={(e) => e.target.value.trim() && e.target.value !== ind.name && update('sc_indicators', ind.id, { name: e.target.value.trim() })} />
            <input type="color" className="w-10 h-9 rounded border border-slate-200 shrink-0" value={ind.color} onChange={(e) => update('sc_indicators', ind.id, { color: e.target.value })} />
            <Btn size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0}>▲</Btn>
            <Btn size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === indicators.length - 1}>▼</Btn>
            <Btn size="sm" variant="danger" onClick={() => confirm(`حذف المؤشر «${ind.name}»؟ سيُزال من الطلاب الذين يحملونه.`) && remove('sc_indicators', ind.id)}>🗑</Btn>
          </div>
        ))}
      </div>
      <div className="border-t pt-4">
        <div className="text-sm font-semibold text-slate-600 mb-2">مؤشر جديد</div>
        <div className="flex gap-2 items-center">
          <select className={inputCls + ' !w-16 !px-1 text-lg'} value={draft.emoji} onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}>
            {EMOJIS.map((e) => <option key={e}>{e}</option>)}
          </select>
          <input className={inputCls} placeholder="اسم المؤشر" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <input type="color" className="w-10 h-9 rounded border border-slate-200 shrink-0" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })} />
          <Btn variant="primary" onClick={add}>إضافة</Btn>
        </div>
      </div>
    </Modal>
  )
}
