// Imported rosters store one full-name string, not separate name fields.
export function shortStudentName(s) {
  const words=String(s.full_name||s.name||'').trim().split(/\s+/).filter(Boolean)
  if(words.length<3) return words.join(' ')
  const firstCount=words[0]==='عبد'?2:1
  const familyCount=words.length>firstCount+1 && ['آل','ال'].includes(words.at(-2))?2:1
  return [...words.slice(0,firstCount),...words.slice(-familyCount)].join(' ')
}
