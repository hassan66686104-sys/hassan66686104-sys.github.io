// The same +1 participation behavior used by the board. Never accesses the coin ledger.
export function planRemoteParticipation({kind,id,students,groups,absent}) {
  if(kind==='student') {
    const s=students.find(x=>x.id===id)
    if(!s) return null
    const group=groups.find(x=>x.id===s.group_id)
    return {group,studentIds:[s.id],note:'مشاركة صفية'}
  }
  if(kind==='team') {
    const group=groups.find(x=>x.id===id)
    if(!group) return null
    return {group,studentIds:students.filter(x=>x.group_id===id&&!absent.has(x.id)).map(x=>x.id),note:'مشاركة صفية (نقاط الفريق)'}
  }
  return null
}
