// Level and compatibility live on the student row (info.lvl / info.good / info.bad), behind the teacher's login.
export const LEVELS = [
  { v: 4, label: 'ممتاز', icon: '🌟', color: '#16a34a' },
  { v: 3, label: 'جيد', icon: '👍', color: '#0ea5a4' },
  { v: 2, label: 'متوسط', icon: '🙂', color: '#d97706' },
  { v: 1, label: 'يحتاج دعم', icon: '🤝', color: '#dc2626' },
]
export const autoLevel = (pct) => (pct == null ? 0 : pct >= 85 ? 4 : pct >= 70 ? 3 : pct >= 55 ? 2 : 1)
export const levelOf = (s, idx) => s.info?.lvl || autoLevel(idx?.stats?.get(s.id)?.pct)
export const levelMeta = (v) => LEVELS.find((l) => l.v === v) || { v: 0, label: 'غير محدد', icon: '➖', color: '#94a3b8' }
export const goodOf = (s) => s.info?.good || []
export const badOf = (s) => s.info?.bad || []

const extraRole = () => { try { return (localStorage.getItem('sc-role-extra') || '').trim() || 'الباحث' } catch { return 'الباحث' } }
export const ROLES = [['leader', 'قائد المجموعة', '👑', 'قائد'], ['speaker', 'المتحدث باسم المجموعة', '🎤', 'متحدث'], ['scribe', 'الكاتب', '✍️', 'كاتب'], ['extra', extraRole(), '🔎', extraRole()]]
// order inside a group: leader, speaker, writer, extra, then students without a role
export const roleRank = (s) => { const i = ROLES.findIndex((r) => r[0] === s.info?.role); return i < 0 ? 99 : i }

// Guardian = the student's full Arabic name without his own first name (compound first names like "عبد الله" count as one).
const AR = /^[\u0600-\u06FF\s]+$/
const COMPOUND = new Set(['عبد', 'ابو', 'أبو', 'ام', 'أم'])
export function guardianFrom(full) {
  const f = String(full || '').trim().replace(/\s+/g, ' ')
  if (!f || !AR.test(f)) return null
  const w = f.split(' ')
  const drop = COMPOUND.has(w[0]) ? 2 : 1
  const rest = w.slice(drop)
  return rest.length >= 2 ? rest.join(' ') : null
}
