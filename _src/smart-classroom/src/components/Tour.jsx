import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const KEY = 'sc-tour-v4'
const NAVY = '#1f6fc5', GOLD = '#c0d8f8'
const q = (s) => { try { return document.querySelector(s) } catch { return null } }

// icon = small inline SVG path set (stroke icons), no emoji
const I = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  plus: 'M12 5v14M5 12h14',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  bar: 'M4 12h16M4 6h16M4 18h10',
  menu: 'M4 7h16M4 12h16M4 17h16',
  dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M9 15h.01M15 15h.01M12 12h.01',
  timer: 'M12 8v5l3 2M9 2h6M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  team: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M21 19c0-2-1.5-3.5-3.5-4',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  msg: 'M4 5h16v11H9l-5 4z',
  tools: 'M14 6a4 4 0 0 0 5 5l-9 9a2.1 2.1 0 0 1-3-3l9-9zM14 6l3-3 3 3-3 3',
  ok: 'M5 12l5 5 9-10',
}
const Ic = ({ n, s = 26 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={I[n]} /></svg>

const STEPS = [
  { icon: 'home', title: 'أهلًا بك في الفصل الذكي', text: 'جولة سريعة تعرّفك على أهم الأدوات. اضغط «التالي» للمتابعة.' },
  { icon: 'plus', sel: '[aria-label="إنشاء فصل جديد"]', title: 'إنشاء فصل', text: 'ابدأ من هنا: أضف فصلك وأسماء طلابك.' },
  { icon: 'cal', sel: '[aria-label="جدول الحصص"]', title: 'جدول الحصص', text: 'جدولك الأسبوعي. اضغط على حصة لفتح فصلها مباشرة.' },
  { icon: 'bar', sel: '[aria-label="شريط وقت الحصة"]', title: 'شريط الحصة', text: 'يعرض أهداف الحصة ووقتها المتبقي أمام الطلاب.' },
  { icon: 'menu', sel: '[aria-label="القائمة"]', title: 'القائمة الجانبية', text: 'منها تصل إلى كل أقسام التطبيق.' },
  { icon: 'chart', sel: 'aside', open: true, title: 'أقسام التطبيق', text: 'الفصول، المجموعات، الدرجات، التقارير والإعدادات. من التقارير: رسائل أولياء الأمور وصورة أو PDF.' },
  { icon: 'team', pre: 'class', sel: '.team-card', title: 'المجموعات', text: 'هذا فصلك: كل مجموعة بطاقة فيها أسماء طلابها ونقاطها.' },
  { icon: 'star', pre: 'class', sel: '.team-row [aria-label="+1"]', title: 'نقطة مشاركة', text: 'اضغط صورة الطالب لتمنحه +1 فورًا. واضغط الاسم لفتح ملفه.' },
  { icon: 'dice', pre: 'class', sel: '[aria-label="اختيار عشوائي"]', title: 'الاختيار العشوائي', text: 'اختر طالبًا أو مجموعة بالقرعة، بإحساس ماكينة الحظ.' },
  { icon: 'timer', pre: 'class', sel: '[aria-label="المؤقت"]', title: 'المؤقت', text: 'مؤقت للنشاط وتحدي السرعة مع أصوات.' },
  { icon: 'tools', pre: 'class', sel: '[aria-label="الأدوات"]', title: 'الأدوات', text: 'أدوات الفصل: تحدي السرعة وغيرها.' },
  { icon: 'home', pre: 'class', sel: '[aria-label="الرئيسية"]', title: 'العودة للرئيسية', text: 'هذا الزر يرجعك لصفحة الفصول في أي وقت.' },
  { icon: 'msg', pre: 'home', title: 'رسائل أولياء الأمور والتقارير', text: 'من «التقارير» أنشئ رسالة مركّبة لولي الأمر وتقريرًا بصيغة PDF أو صورة. بيانات الطلاب تبقى على جهازك.' },
  { icon: 'ok', pre: 'home', title: 'جاهز!', text: 'تجد «دليل الاستخدام» في القائمة الجانبية متى أردت إعادة الجولة.' },
]

export default function Tour() {
  const [on, setOn] = useState(false)
  const [i, setI] = useState(0)
  const [r, setR] = useState(null)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const menuOpened = useRef(false)
  const where = useRef('home')

  useEffect(() => {
    let t
    const start = () => { where.current = 'home'; window.dispatchEvent(new Event('sc-tour-home')); setI(0); setR(null); setOn(true) }
    let seen = false
    try { seen = !!localStorage.getItem(KEY) } catch {}
    // First visit: wait until the teacher pauses, so the tour never lands on top of
    // a menu or dialog they just opened. Give up for this visit after ~40 s busy.
    let last = Date.now(), tries = 0
    var touch = () => { last = Date.now() }
    const tryStart = () => {
      const shown = (sel) => [...document.querySelectorAll(sel)].some((e) => e.getClientRects().length)
      const busy = Date.now() - last < 2500 || q('[aria-label="القائمة"][aria-expanded="true"]') || shown('.fixed.inset-0') || shown('[role="dialog"]')
      if (!busy) { window.removeEventListener('pointerdown', touch, true); return start() }
      if (++tries < 16) t = setTimeout(tryStart, 2500)
    }
    if (!seen) { window.addEventListener('pointerdown', touch, true); t = setTimeout(tryStart, 2800) }
    where.current = 'home'
    const f = () => setTimeout(start, 450)
    window.addEventListener('sc-tour', f)
    return () => { clearTimeout(t); window.removeEventListener('sc-tour', f); window.removeEventListener('pointerdown', touch, true) }
  }, [])

  const closeDrawer = () => { if (menuOpened.current) { menuOpened.current = false; q('aside [aria-label="إغلاق"]')?.click() } }
  const finish = () => { try { localStorage.setItem(KEY, '1') } catch {}; closeDrawer(); if (where.current === 'class') { where.current = 'home'; window.dispatchEvent(new Event('sc-tour-home')) }; setOn(false) }

  const step = STEPS[i]
  useEffect(() => {
    if (!on) return
    let alive = true, tries = 0, raf
    setR(null)
    const want = step.pre || 'home'
    if (want !== where.current) {
      where.current = want
      window.dispatchEvent(new Event(want === 'class' ? 'sc-tour-open-class' : 'sc-tour-home'))
      if (want === 'class') [1500, 2200, 2900, 3600, 4400, 5500, 7000].forEach((ms) => setTimeout(() => { const o = q('div.fixed.inset-0[class*="bg-black/85"]'); if (o) { o.dispatchEvent(new Event('pointerdown', { bubbles: true })); o.click() } }, ms))
    }
    if (step.open) { if (!q('aside') || !menuOpened.current) { q('[aria-label="القائمة"]')?.click(); menuOpened.current = true } } else closeDrawer()
    const look = () => {
      if (!alive) return
      if (want === 'class') { const o = q('div.fixed.inset-0[class*="bg-black/85"]'); if (o) { o.dispatchEvent(new Event('pointerdown', { bubbles: true })); o.click(); setTimeout(look, 300); return } }
      const el = step.sel ? q(step.sel) : null
      if (el) { const b = el.getBoundingClientRect(); if (b.width > 4 && b.height > 4 && b.bottom > 0 && b.top < window.innerHeight) { el.scrollIntoView?.({ block: 'nearest' }); const b2 = el.getBoundingClientRect(); setR({ x: b2.left, y: b2.top, w: b2.width, h: b2.height }); return } }
      if (++tries < 70) raf = setTimeout(look, 50); else setR({ none: true })
    }
    const d = setTimeout(look, step.open ? 450 : want === 'class' ? 900 : 60)
    return () => { alive = false; clearTimeout(raf); clearTimeout(d) }
  }, [on, i])

  useEffect(() => { const f = () => setVp({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  if (!on) return null

  const last = i === STEPS.length - 1
  const next = () => { if (last) finish(); else setI(i + 1) }
  const hasT = r && !r.none
  const pad = 6
  const cardW = Math.min(330, vp.w - 24)
  let cardStyle = { left: (vp.w - cardW) / 2, width: cardW, top: Math.max(80, vp.h / 2 - 110) }
  let arrow = null
  if (hasT) {
    const below = r.y + r.h / 2 < vp.h * 0.55
    const cx = Math.min(Math.max(r.x + r.w / 2, 30), vp.w - 30)
    if (r.w > vp.w * 0.6 && r.h > vp.h * 0.5) {
      cardStyle = { left: (vp.w - cardW) / 2, width: cardW, top: Math.max(90, vp.h - 240) }
    } else if (below) {
      cardStyle = { left: (vp.w - cardW) / 2, width: cardW, top: Math.min(r.y + r.h + pad + 44, vp.h - 210) }
      arrow = { x: cx, y: r.y + r.h + pad + 4, up: true }
    } else {
      cardStyle = { left: (vp.w - cardW) / 2, width: cardW, bottom: Math.min(vp.h - r.y + pad + 44, vp.h - 120) }
      arrow = { x: cx, y: r.y - pad - 40, up: false }
    }
  }
  const btn = { touchAction: 'manipulation', cursor: 'pointer' }

  return createPortal(
    <div dir="rtl" style={{ position: 'fixed', inset: 0, zIndex: 300, fontFamily: 'inherit' }} onClick={(e) => e.stopPropagation()}>
      <style>{`@keyframes tourBounceUp{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}@keyframes tourBounceDn{0%,100%{transform:translateY(0)}50%{transform:translateY(9px)}}@keyframes tourPulse{0%,100%{box-shadow:0 0 0 9999px rgba(6,36,52,.86),0 0 0 3px ${GOLD},0 0 0 0 rgba(192,216,248,.7)}50%{box-shadow:0 0 0 9999px rgba(6,36,52,.86),0 0 0 3px ${GOLD},0 0 0 12px rgba(192,216,248,0)}}@keyframes tourIn{from{opacity:0;transform:translateY(8px)}}`}</style>
      {hasT
        ? <div style={{ position: 'absolute', left: r.x - pad, top: r.y - pad, width: r.w + pad * 2, height: r.h + pad * 2, borderRadius: 16, animation: 'tourPulse 1.5s infinite', transition: 'all .25s', pointerEvents: 'none' }} />
        : <div style={{ position: 'absolute', inset: 0, background: 'rgba(6,36,52,.88)' }} />}
      {arrow && (
        <svg width="34" height="40" viewBox="0 0 34 40" style={{ position: 'absolute', left: arrow.x - 17, top: arrow.y, animation: `${arrow.up ? 'tourBounceUp' : 'tourBounceDn'} .9s ease-in-out infinite`, pointerEvents: 'none' }}>
          <path d={arrow.up ? 'M17 4v28M7 14l10-10 10 10' : 'M17 36V8M7 26l10 10 10-10'} stroke={GOLD} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      )}
      <div key={i} style={{ position: 'absolute', ...cardStyle, background: NAVY, border: `2px solid ${GOLD}`, borderRadius: 20, padding: '14px 16px 12px', color: '#fff', boxShadow: '0 12px 40px rgba(0,0,0,.45)', animation: 'tourIn .25s ease' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(192,216,248,.16)', border: `1.5px solid ${GOLD}`, display: 'grid', placeItems: 'center', flex: 'none' }}><Ic n={step.icon} /></span>
          <b style={{ fontSize: 17, lineHeight: 1.3 }}>{step.title}</b>
        </div>
        <div style={{ fontSize: 14.5, lineHeight: 1.6, color: '#e6f1f6', minHeight: 44 }}>{step.text}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <button onClick={next} style={{ ...btn, background: GOLD, color: '#10294e', border: 0, borderRadius: 12, height: 42, padding: '0 22px', fontWeight: 800, fontSize: 15 }}>{last ? 'ابدأ' : 'التالي'}</button>
          {!last && <button onClick={finish} style={{ ...btn, background: 'transparent', color: '#cfe3ec', border: '1.5px solid rgba(255,255,255,.35)', borderRadius: 12, height: 42, padding: '0 16px', fontWeight: 700, fontSize: 14 }}>تخطي</button>}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 5, marginTop: 11 }}>{STEPS.map((_, k) => <i key={k} style={{ width: k === i ? 16 : 6, height: 6, borderRadius: 3, background: k === i ? GOLD : 'rgba(255,255,255,.3)', transition: 'all .2s' }} />)}</div>
      </div>
    </div>, document.body)
}
