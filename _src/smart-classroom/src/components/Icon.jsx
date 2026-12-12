import React from 'react'

// Consistent monoline SVG icon set (24px grid, 2px stroke). Replaces color emoji used as UI icons.
const STROKE = {
  folder: 'M3 7V5h7l2 2h9v13H3z',
  globe: [['c',12,12,9],['e',12,12,4,9],'M3 12h18'],
  key: [['c',8,9,4],'M11 12l9 9m-4-4 3-3m-5 1 2-2'],
  flask: 'M9 3h6M10 3v6l-6 10a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10',
  box: 'M4 4h16v16H4z',

  clip: 'M8 12l6.4-6.4a3 3 0 0 1 4.2 4.2l-8.2 8.3A4.5 4.5 0 0 1 4 11.7l8.3-8.3m3.4 4.3-7.1 7.1a1 1 0 0 0 1.4 1.4l7-7',
  image: ['M4 4h16v16H4zM4 17l5-5 4 4 3-3 4 4', ['c',15.5,8.5,1]],
  stop: 'M6 6h12v12H6z',

  mic: ['M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6'],
  play: 'M7 4l14 8-14 8z',
  pause: 'M9 5v14M15 5v14',

  layout_u: 'M4 4v16h16V4M8 4v12h8V4',
  layout_rows: 'M4 5h16M4 12h16M4 19h16M4 3v4M4 10v4M4 17v4',
  layout_horse: 'M5 4v11l3 5h8l3-5V4M9 4v2M15 4v2',
  fit: 'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
  clock: [['c',12,12,9], 'M12 7v5l3 2'],
  shuffle: 'M3 6h3c4 0 7 12 12 12h3m-3-3 3 3-3 3m-4-12c1-2 2-3 4-3h3m-3-3 3 3-3 3M3 18h3c1 0 2-1 3-2',

  palette: ['M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.4-3.4 1.6 1.6 0 0 1 1.1-2.8H18a3 3 0 0 0 3-3c0-4.8-4-8.8-9-8.8z', ['c',7,12,.45], ['c',10,7,.45], ['c',15,7,.45], ['c',18,10,.45]],
  chevron: 'M15 6l-6 6 6 6',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  medal: ['M8 3l4 7 4-7', ['c', 12, 15, 5]],
  grid: ['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2',
  live: ['M16.2 7.8a6 6 0 010 8.4M7.8 16.2a6 6 0 010-8.4M19 5a10 10 0 010 14M5 19a10 10 0 010-14', ['c', 12, 12, 2]],
  clipboard: 'M9 2h6v4H9zM16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2M9 12h6M9 16h4',
  table: 'M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 10h18M3 15h18M9 10v11',
  users: ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8', ['c', 9, 7, 4]],
  chart: 'M3 3v18h18M7 15v3M12 9v9M17 5v13',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  target: [['c', 12, 12, 10], ['c', 12, 12, 6], ['c', 12, 12, 2]],
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  db: ['M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5', ['e', 12, 5, 9, 3]],
  dice: 'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
  x: 'M18 6L6 18M6 6l12 12',
  check: 'M20 6L9 17l-5-5',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', ['c', 12, 12, 3]],
  chat: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  alert: 'M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3',
  hand: 'M18 11V6a2 2 0 00-4 0M14 10V4a2 2 0 00-4 0v6M10 10.5V6a2 2 0 00-4 0v8M18 8a2 2 0 014 0v6a8 8 0 01-8 8h-2c-2.8 0-4.5-.9-5.9-2.4L3 14.4a2 2 0 013-2.8L8 14',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5zM20 17v4H6.5A2.5 2.5 0 014 18.5',
  calendar: 'M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2zM16 2v4M8 2v4M3 10h18',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15',
  download: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  upload: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12',
  share: 'M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13',
  search: ['M21 21l-4.3-4.3', ['c', 11, 11, 8]],
  plus: 'M12 5v14M5 12h14',
  volume: 'M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
  mute: 'M11 5L6 9H2v6h4l5 4zM23 9l-6 6M17 9l6 6',
  tools: 'M4 7h16a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2zM16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2M2 13h20',
  school: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M12 10h.01',
  menu: 'M4 6h16M4 12h16M4 18h16',
  sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  user: ['M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2', ['c', 12, 7, 4]],
  camera: ['M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z', ['c', 12, 13, 4]],
  crown: 'M2 8l5 4 5-7 5 7 5-4-2 12H4z',
  flame: 'M12 22a7 7 0 007-7c0-4-3-6-4-9-2 2-3 3-3 5-2-1-3-3-3-5-2 3-4 6-4 9a7 7 0 007 7z',
  cap: 'M22 10L12 5 2 10l10 5zM6 12v5c3 2 9 2 12 0v-5',
  file: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M9 13h6M9 17h6',
}

const EMOJI = {
  home: '🏠', medal: '🏅', grid: '🪑', phone: '📞', live: '📡', clipboard: '📋', table: '🧮', users: '👥', chart: '📊', send: '📲', target: '🎡',
  sliders: '⚙️', db: '💾', dice: '🎲', x: '✕', check: '✓', trash: '🗑', edit: '✏️', eye: '👁', chat: '💬', alert: '⚠️', star: '⭐', trophy: '🏆',
  hand: '✋', book: '📚', calendar: '🗓', refresh: '🔄', download: '⬇', upload: '📤', share: '📤', search: '🔍', plus: '＋', volume: '🔊', mute: '🔇',
  tools: '🧰', school: '🏫', menu: '☰', sparkles: '🧹', undo: '⎋', user: '👤', camera: '📸', crown: '👑', flame: '🔥', cap: '🎓', file: '📕',
}
// Icons are the original emoji again (the user prefers them); kept as one component so layouts stay unchanged.
export function Icon({ n, size = '1.15em', className = '' }) {
  const e = EMOJI[n]
  if (!e) return null
  return <span className={`inline-block leading-none ${className}`} style={{ fontSize: size }} aria-hidden="true">{e}</span>
}

// emoji (variation selectors stripped) -> icon name
const MAP = {
  '🏠': 'home', '🏅': 'medal', '🎖': 'medal', '🪑': 'grid', '📞': 'phone', '📡': 'live', '📋': 'clipboard', '🧮': 'table', '👥': 'users',
  '📊': 'chart', '📲': 'send', '🎡': 'target', '🎯': 'target', '⚙': 'sliders', '💾': 'db', '🎲': 'dice', '✕': 'x', '✖': 'x', '❌': 'x',
  '✓': 'check', '✔': 'check', '✅': 'check', '🗑': 'trash', '✏': 'edit', '🖌': 'edit', '👁': 'eye', '💬': 'chat', '⚠': 'alert',
  '⭐': 'star', '🌟': 'star', '🏆': 'trophy', '✋': 'hand', '🙋': 'hand', '📚': 'book', '📖': 'book', '📇': 'book', '🗓': 'calendar', '🔄': 'refresh',
  '📤': 'share', '📥': 'download', '⬇': 'download', '🔍': 'search', '🔊': 'volume', '🔇': 'mute', '🧰': 'tools', '🏫': 'school',
  '☰': 'menu', '🧹': 'sparkles', '↩': 'undo', '👤': 'user', '🧑': 'user', '📸': 'camera', '👑': 'crown', '🔥': 'flame', '🎓': 'cap',
  '📕': 'file', '📗': 'file', '📝': 'edit', '☑': 'check',
}
const RE = new RegExp(`(${Object.keys(MAP).join('|')})\\ufe0f?`, 'g')

// Swaps mapped emoji inside strings (and arrays of nodes) for SVG icons; leaves everything else alone.
export function iconize(node) { return node }

// Inline SVG glyphs for symbols that some devices draw as empty boxes (newer emoji). currentColor, sized in em.
const SVGS = {
  c_snow: <><path d="M12 2v20M4.9 4.9l14.2 14.2M2 12h20M19.1 4.9L4.9 19.1M9 4l3 2 3-2M9 20l3-2 3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_dumb: <><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_target: <><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  c_rocket: <><path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 00-2.9-.1zM12 15l-3-3a22 22 0 012-3.9A12.9 12.9 0 0122 2c0 2.7-.8 7.5-6 11a22 22 0 01-4 2zM9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_star: <><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_book: <><path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5zM20 17v4H6.5A2.5 2.5 0 014 18.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_moon: <><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_flame: <><path d="M12 22a7 7 0 007-7c0-4-3-6-4-9-2 2-3 3-3 5-2-1-3-3-3-5-2 3-4 6-4 9a7 7 0 007 7z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_leaf: <><path d="M11 20A7 7 0 019.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.5 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.5 5-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  c_bulb: <><path d="M9 18h6M10 22h4M12 2a7 7 0 00-4 12.7V17h8v-2.3A7 7 0 0012 2z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_wheel: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="12" r="2" fill="currentColor" /></>,
  w_back: <><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  w_eyeoff: <><path d="M17.9 17.9A10.9 10.9 0 0112 20C5 20 1 12 1 12a18.5 18.5 0 015.1-5.9M9.9 4.2A9.1 9.1 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.2 3.2M1 1l22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_vol: <><path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_mute: <><path d="M11 5L6 9H2v6h4l5 4zM23 9l-6 6M17 9l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_gear: <><path d="M12 15a3 3 0 100-6 3 3 0 000 6z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_x: <><path d="M18 6L6 18M6 6l12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  w_team: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  w_stu: <><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  w_ref: <><path d="M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0114.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0020.5 15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_home: <><path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_class: <><path d="M9 11a3 3 0 100-6 3 3 0 000 6zM3.5 20v-1a5.5 5.5 0 015.5-5.5 5.5 5.5 0 015.5 5.5v1M15.5 5.3a3 3 0 010 5.4M20.5 20v-1a5.5 5.5 0 00-3.8-5.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_teams: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_seat: <><path d="M7 3v9M7 6h5M7 9h5M5 12h14v3.5H5V12zM7 15.5V21M17 15.5V21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_stu: <><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  m_grades: <><path d="M9 2h6v4H9zM16 4h2a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h2M9 12h6M9 16h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_reports: <><path d="M3 3v18h18M7 15v3M12 9v9M17 5v13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_set: <><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_data: <><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><ellipse cx="12" cy="5" rx="9" ry="3" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  m_out: <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></>,
  m_groups: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="2" /></>,
  crown: <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />,
  seat: <><path d="M7 3h6a2 2 0 012 2v8H7z" fill="currentColor" /><path d="M5 14h13a1 1 0 011 1v1a1 1 0 01-1 1H6a1 1 0 01-1-1z" fill="currentColor" /><path d="M8 17v4M16 17v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /></>,
  dice: <><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" /><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor" /></>,
  hourglass: <><path d="M6 2h12M6 22h12M7 2c0 5 3 6 5 10-2 4-5 5-5 10M17 2c0 5-3 6-5 10 2 4 5 5 5 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M9 20c.8-2 2-3 3-3s2.200 1 3 3z" fill="currentColor" /></>,
}
function monoShape(n) {
  const a = STROKE[n]
  if (!a) return null
  return <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{(typeof a === 'string' ? [a] : a).map((v, i) => typeof v === 'string' ? <path key={i} d={v} /> : v[0] === 'c' ? <circle key={i} cx={v[1]} cy={v[2]} r={v[3]} /> : <ellipse key={i} cx={v[1]} cy={v[2]} rx={v[3]} ry={v[4]} />)}</g>
}
export function Ico({ n, size = '1.1em', className = '', style }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} className={`inline-block align-[-0.15em] ${className}`} style={style} aria-hidden="true">{SVGS[n] ?? monoShape(n)}</svg>
}
// '👑' -> crown svg, anything else unchanged (role icons next to student names)
export const emo = (e) => (e === '👑' ? <Ico n="crown" /> : e)

// class tile icon: the stored emoji choice maps to a clean SVG; anything else gets one by position
export const CLS_SVG = { '❄️': 'c_snow', '💪': 'c_dumb', '🎯': 'c_target', '🚀': 'c_rocket', '🦁': 'c_shield', '⭐': 'c_star', '📘': 'c_book', '🌙': 'c_moon', '🏆': 'c_trophy', '🔥': 'c_flame', '🌿': 'c_leaf', '🧠': 'c_bulb' }
export const clsSvg = (e, i = 0) => CLS_SVG[e] || Object.values(CLS_SVG)[i % 12]
