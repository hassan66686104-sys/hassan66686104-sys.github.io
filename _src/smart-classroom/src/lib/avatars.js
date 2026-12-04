// Illustrated student avatars (SVG data URLs) used by the sample classroom.
const SKIN = ['#f5d0a9', '#eab98c', '#d9a066', '#c68642', '#a86b3c', '#f1c27d']
const BG = ['#dbeafe', '#dcfce7', '#fef3c7', '#fce7f3', '#e0e7ff', '#ccfbf1', '#ffedd5', '#ede9fe', '#cffafe', '#fae8ff']
const HAIR = ['#1f1a17', '#2d2118', '#3b2a1e', '#111827']

export function avatarSVG(i) {
  const skin = SKIN[(i * 5) % SKIN.length]
  const bg = BG[(i * 3) % BG.length]
  const hair = HAIR[i % HAIR.length]
  const head = ['ghutra', 'shemagh', 'kufi', 'hair', 'ghutra', 'hair2'][i % 6]
  const glasses = i % 7 === 3
  const smile = ['M43 63 Q50 69 57 63', 'M42 62 Q50 71 58 62', 'M44 64 Q50 67 56 64'][i % 3]
  const brow = i % 4 === 1 ? 'M36 44 L45 42 M55 42 L64 44' : 'M36 43 Q40 41 45 43 M55 43 Q60 41 64 43'
  let hat = ''
  let back = ''
  if (head === 'ghutra' || head === 'shemagh') {
    const fill = head === 'shemagh' ? 'url(#chk)' : '#ffffff'
    back = `<path d="M22 50 Q20 26 50 22 Q80 26 78 50 L84 92 L16 92 Z" fill="${fill}" stroke="#e5e7eb" stroke-width="1"/>`
    hat = `<path d="M27 46 Q28 24 50 23 Q72 24 73 46 Q62 36 50 36 Q38 36 27 46 Z" fill="${fill}" stroke="#e5e7eb" stroke-width="1"/>
      <ellipse cx="50" cy="29" rx="23" ry="5.5" fill="none" stroke="#111" stroke-width="3.2"/><ellipse cx="50" cy="32.5" rx="23.5" ry="5" fill="none" stroke="#111" stroke-width="2.6"/>`
  } else if (head === 'kufi') {
    hat = `<path d="M30 38 Q31 22 50 21 Q69 22 70 38 Z" fill="#fff" stroke="#d1d5db"/><path d="M33 33 H67" stroke="#cbd5e1" stroke-dasharray="2 2"/>`
  } else {
    hat = head === 'hair'
      ? `<path d="M29 46 Q26 22 50 21 Q74 22 71 46 Q68 33 58 31 Q50 36 40 31 Q32 34 29 46 Z" fill="${hair}"/>`
      : `<path d="M29 45 Q27 20 52 21 Q75 24 71 45 Q70 30 52 30 Q38 29 29 45 Z" fill="${hair}"/><path d="M44 24 Q52 19 60 26" stroke="${hair}" stroke-width="5" fill="none"/>`
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <defs><pattern id="chk" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#fff"/><rect width="3" height="3" fill="#dc2626"/><rect x="3" y="3" width="3" height="3" fill="#dc2626"/></pattern></defs>
  <rect width="100" height="100" fill="${bg}"/>
  ${back}
  <path d="M18 100 Q20 78 50 76 Q80 78 82 100 Z" fill="#fff" stroke="#e5e7eb"/>
  <path d="M50 77 V95" stroke="#e5e7eb" stroke-width="1.5"/><circle cx="50" cy="84" r="1.6" fill="#d1d5db"/>
  <rect x="43" y="64" width="14" height="14" rx="5" fill="${skin}"/>
  <ellipse cx="29" cy="50" rx="4" ry="6" fill="${skin}"/><ellipse cx="71" cy="50" rx="4" ry="6" fill="${skin}"/>
  <ellipse cx="50" cy="49" rx="21" ry="23" fill="${skin}"/>
  ${hat}
  <path d="${brow}" stroke="#3b2a1e" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="41" cy="50" rx="2.8" ry="3.4" fill="#1f2937"/><ellipse cx="59" cy="50" rx="2.8" ry="3.4" fill="#1f2937"/>
  <circle cx="42" cy="49" r="0.9" fill="#fff"/><circle cx="60" cy="49" r="0.9" fill="#fff"/>
  ${glasses ? '<g fill="none" stroke="#334155" stroke-width="1.8"><circle cx="41" cy="50" r="6"/><circle cx="59" cy="50" r="6"/><path d="M47 50 H53"/></g>' : ''}
  <ellipse cx="36" cy="58" rx="3.5" ry="2" fill="#f87171" opacity=".25"/><ellipse cx="64" cy="58" rx="3.5" ry="2" fill="#f87171" opacity=".25"/>
  <path d="M50 52 Q48 57 51 58" stroke="#00000033" stroke-width="1.5" fill="none"/>
  <path d="${smile}" stroke="#7f1d1d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
</svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replace(/\s+/g, ' '))
}
