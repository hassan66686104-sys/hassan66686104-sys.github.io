// App-wide display preferences (saved on this device).
import { useEffect, useState } from 'react'

export const FLOORS = {
  navy: { ar: 'كحلي', en: 'Navy', css: '#123c73' },
  wood: { ar: 'خشب', en: 'Wood', css: 'repeating-linear-gradient(90deg,#c58a54 0,#b97d47 60px,#d29a62 62px,#c58a54 122px)' },
  dark: { ar: 'خشب داكن', en: 'Dark wood', css: 'repeating-linear-gradient(90deg,#6d4426 0,#5c371d 60px,#7a4f2e 62px,#6d4426 122px)' },
  gray: { ar: 'رمادي', en: 'Gray', css: 'repeating-linear-gradient(90deg,#9aa1a8 0,#8b9299 60px,#a6adb4 62px,#9aa1a8 122px)' },
  blue: { ar: 'أزرق', en: 'Blue', css: 'repeating-linear-gradient(90deg,#2f6db5 0,#2a62a3 60px,#3a7ac6 62px,#2f6db5 122px)' },
  green: { ar: 'أخضر', en: 'Green', css: 'repeating-linear-gradient(90deg,#3c9a5f 0,#348a55 60px,#46a96b 62px,#3c9a5f 122px)' },
}
export const CURTAINS = {
  navy: { ar: 'تركوازي كحلي', en: 'Teal navy', a: '#1f6fc5', b: '#123c73' },
  red: { ar: 'أحمر', en: 'Red', a: '#a3171b', b: '#6a0a0d' },
  blue: { ar: 'أزرق', en: 'Blue', a: '#1f4f9a', b: '#12305f' },
  green: { ar: 'أخضر', en: 'Green', a: '#1f8a4c', b: '#115a30' },
  purple: { ar: 'بنفسجي', en: 'Purple', a: '#7b2fa0', b: '#4a1a63' },
  gold: { ar: 'ذهبي', en: 'Gold', a: '#c9a227', b: '#8a6d12' },
  none: { ar: 'بدون ستارة', en: 'None', a: '#222', b: '#111' },
}
export const PALETTES = {
  bright: { ar: 'زاهية', en: 'Bright', list: ['#e74c3c', '#3b8fd6', '#9b59b6', '#27ae60', '#f1c40f', '#1abc9c', '#e67e22', '#d35db0', '#5b6fd6', '#2ecc71'] },
  pastel: { ar: 'هادئة', en: 'Pastel', list: ['#f28b82', '#8ab4f8', '#c58af9', '#81c995', '#fdd663', '#78d9ec', '#fcad70', '#ff8bcb'] },
  teal: { ar: 'أخضر وأزرق', en: 'Teal & blue', list: ['#0f766e', '#14b8a6', '#0e7490', '#2563eb', '#4f46e5', '#0891b2'] },
  warm: { ar: 'دافئة', en: 'Warm', list: ['#dc2626', '#ea580c', '#d97706', '#ca8a04', '#be185d', '#9a3412'] },
}
export const DEFAULTS = { floor: 'navy', curtains: 'navy', badgeSize: 'md', badgePos: 'bottom', palette: 'bright', slow: true, noOpen: false, lang: 'ar' }

const read = () => { try { const o = JSON.parse(localStorage.getItem('sc-prefs')) || {}; if (!o.v2) { if ((o.curtains || 'red') === 'red') o.curtains = 'navy'; if ((o.floor || 'wood') === 'wood') o.floor = 'navy'; o.v2 = 1 } return { ...DEFAULTS, ...o } } catch { return { ...DEFAULTS } } }
export function getPrefs() { return read() }
export function setPrefs(patch) { localStorage.setItem('sc-prefs', JSON.stringify({ ...read(), ...patch })); window.dispatchEvent(new Event('sc-prefs')) }
export function usePrefs() {
  const [p, setP] = useState(read)
  useEffect(() => { const f = () => setP(read()); window.addEventListener('sc-prefs', f); return () => window.removeEventListener('sc-prefs', f) }, [])
  return [p, setPrefs]
}

const EN = {
  'الفصول': 'Classes', 'الصفحة الرئيسية': 'Home', 'الفرق': 'Teams', 'جلسة الطلاب': 'Seating', 'الفرق والنقاط': 'Teams & points', 'إدارة المجموعات': 'Manage groups', 'الفصل': 'Seating', 'أولياء الأمور': 'Parents', 'المراقبة المباشرة': 'Live monitor', 'المهام': 'Tasks', 'الدرجات': 'Grades',
  'المجموعات': 'Groups', 'التقارير': 'Reports', 'إرسال التقارير': 'Send reports', 'البيانات والنسخ': 'Data & backup', 'الروليت': 'Roulettes', 'الإعدادات': 'Settings',
  'القائمة': 'Menu', 'إدارة الصف': 'Classroom', 'التعليم والمتابعة': 'Teaching', 'الأدوات': 'Tools', 'النظام': 'System',
  'أدوات الصف': 'Class tools', 'اختيار عشوائي': 'Random pick', 'خروج': 'Sign out',
}
export const tr = (lang, s) => (lang === 'en' ? EN[s] || s : s)
