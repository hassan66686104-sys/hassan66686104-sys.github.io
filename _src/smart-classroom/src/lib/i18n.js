// Arabic/English switch. The app is written in Arabic; in English mode a DOM translator swaps known strings
// (text, placeholder, title, aria-label) and flips the page direction. Switching language reloads the page.
import { EN_DICT } from './en'

const ARABIC = /[\u0600-\u06FF]/
const DICT = new Map(Object.entries(EN_DICT))
const LONG = [...DICT.keys()].filter((k) => k.length >= 5).sort((a, b) => b.length - a.length)
let LONG_RE = null
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const cache = new Map()
const AR_DIG = /[٠-٩]/g
const westernDigits = (s) => s.replace(AR_DIG, (d) => String(d.charCodeAt(0) - 1632))

const PLURALS = [
  [/^(\d+) طالبًا$/, (n) => n + ' students'], [/^(\d+) طلاب$/, (n) => n + ' students'], [/^(\d+) طالب$/, (n) => n + (n === '1' ? ' student' : ' students')],
  [/^(\d+) نقطة$/, (n) => n + (n === '1' ? ' point' : ' points')], [/^(\d+) نقاط$/, (n) => n + ' points'],
  [/^(\d+) دقيقة$/, (n) => n + ' min'], [/^(\d+) دقائق$/, (n) => n + ' min'], [/^(\d+) ثانية$/, (n) => n + ' sec'],
  [/^(\d+) فصول$/, (n) => n + ' classes'], [/^(\d+) فصل$/, (n) => n + (n === '1' ? ' class' : ' classes')],
  [/^(\d+) مجموعات$/, (n) => n + ' groups'], [/^(\d+) مجموعة$/, (n) => n + (n === '1' ? ' group' : ' groups')],
  [/^الحصة (\d+)$/, (n) => 'Lesson ' + n], [/^من (\d+)$/, (n) => 'out of ' + n],
]

function build() { if (!LONG_RE) LONG_RE = new RegExp(LONG.map(esc).join('|'), 'g') }

export function translate(raw) {
  if (!raw || !ARABIC.test(raw)) return raw
  const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0]
  const core = raw.trim()
  if (cache.has(core)) return lead + cache.get(core) + trail
  let out = DICT.get(core)
  if (out == null) {
    const c2 = westernDigits(core)
    for (const [re, f] of PLURALS) { const m = c2.match(re); if (m) { out = f(m[1]); break } }
  }
  if (out == null) {
    // leading symbols/emoji (e.g. "🧰 أدوات الصف") and trailing punctuation
    const m = core.match(/^([^\u0600-\u06FFA-Za-z0-9]*)(.*?)([\s:：.…!؟?،,]*)$/)
    if (m && m[2] && DICT.has(m[2]) && (m[1] || m[3])) out = m[1] + DICT.get(m[2]) + m[3].replace(/،/g, ',').replace(/؟/g, '?')
  }
  if (out == null) {
    build()
    const r = core.replace(LONG_RE, (k) => DICT.get(k))
    out = r !== core ? r : core
  }
  out = out.replace(/،/g, ',').replace(/؟/g, '?')
  if (cache.size > 5000) cache.clear()
  cache.set(core, out)
  return lead + out + trail
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt']
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE'])
const last = new WeakMap()
function doText(n) {
  const p = n.parentElement
  if (!p || SKIP.has(p.tagName) || p.isContentEditable || p.closest('[data-no-i18n]')) return
  const v = n.nodeValue
  if (last.get(n) === v) return
  const t = translate(v)
  if (t !== v) { n.nodeValue = t; last.set(n, t) }
}
function doEl(el) {
  if (el.closest && el.closest('[data-no-i18n]')) return
  for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && ARABIC.test(v)) { const t = translate(v); if (t !== v) el.setAttribute(a, t) } }
  if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && ARABIC.test(el.value)) el.value = translate(el.value)
}
function walk(root) {
  if (root.nodeType === 3) return doText(root)
  if (root.nodeType !== 1) return
  doEl(root)
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let n
  while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doEl(n) }
}

export const getLang = () => { try { return (JSON.parse(localStorage.getItem('sc-prefs')) || {}).lang === 'en' ? 'en' : 'ar' } catch { return 'ar' } }

let obs = null, queued = false, pending = []
function flush() {
  queued = false
  const list = pending; pending = []
  obs && obs.disconnect()
  for (const r of list) { try { if (r.type === 'characterData') doText(r.target); else if (r.type === 'attributes') doEl(r.target); else r.addedNodes.forEach((n) => walk(n)) } catch {} }
  obs && obs.observe(document.body, OPTS)
}
const OPTS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }

export function initLang() {
  const lang = getLang()
  const root = document.documentElement
  root.lang = lang
  root.dir = lang === 'en' ? 'ltr' : 'rtl'
  root.classList.toggle('lang-en', lang === 'en')
  let shown = lang
  window.addEventListener('sc-prefs', () => { if (getLang() !== shown) { shown = getLang(); setTimeout(() => location.reload(), 150) } })
  if (lang !== 'en') return
  const start = () => {
    walk(document.body)
    obs = new MutationObserver((recs) => { pending.push(...recs); if (!queued) { queued = true; requestAnimationFrame(flush) } })
    obs.observe(document.body, OPTS)
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start)
}
