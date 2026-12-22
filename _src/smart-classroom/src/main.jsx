window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__pwaEv = e })
import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initAuth } from './lib/store'
import { installAudioUnlock } from './lib/voice'
import { initLang } from './lib/i18n'
import { captureRosterLink, ensureLatestBuild } from './lib/linkImport'
// A tab left open across several releases may ask for a chunk that has since been
// pruned from the server. Reload once onto the current build (pending writes are
// kept in the localStorage outbox) instead of leaving a broken screen.
window.addEventListener('vite:preloadError', (e) => {
  const last = +sessionStorage.getItem('sc-chunk-reload') || 0
  if (Date.now() - last < 30000) return
  e.preventDefault()
  sessionStorage.setItem('sc-chunk-reload', String(Date.now()))
  location.reload()
})
document.body.classList.add('light-edu')
if (localStorage.getItem('sc-theme') !== 'classic') document.body.classList.add('th-vivid')

initLang()
// Private imports still check the build before consuming their fragment. Normal
// launches already get network-first navigation and the update banner below.
const privateImport = /(?:roster|pack|sc-contacts)=/.test(location.hash)
;(privateImport ? ensureLatestBuild().then(captureRosterLink) : Promise.resolve()).finally(() => {
  initAuth()
  createRoot(document.getElementById('root')).render(<App />)
})
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(() => {
  // first visit: files loaded before the worker took over are not cached yet, so fetch them once through it
  setTimeout(() => performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin)).forEach((u) => fetch(u).catch(() => {})), 1500)
}).catch(() => {}))

// iPhone Safari: one-time hint to install as an app (not shown once installed).
try {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  if (ios && !standalone && !localStorage.getItem('sc-install-hint')) setTimeout(() => {
    const d = document.createElement('div')
    d.style.cssText = 'position:fixed;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top));z-index:99999;background:#0d5a73;color:#fff;border-radius:16px;padding:12px 14px;font:600 14px Cairo,sans-serif;box-shadow:0 8px 24px #0006;display:flex;gap:10px;align-items:center'
    d.innerHTML = '<div style="flex:1;line-height:1.6">📲 لتثبيت التطبيق: اضغط زر المشاركة <b>⬆︎</b> ثم «إضافة إلى الشاشة الرئيسية»</div><button style="background:#fff3;border:0;color:#fff;border-radius:10px;padding:6px 12px;font:inherit">حسناً</button>'
    // Shown once, at the top so it never stacks on the bottom bars; hides itself.
    localStorage.setItem('sc-install-hint', '1')
    d.querySelector('button').onclick = () => d.remove()
    setTimeout(() => d.remove(), 12000)
    document.body.appendChild(d)
  }, 2500)
} catch { /* ignore */ }

installAudioUnlock()
try { navigator.storage?.persist?.() } catch { /* ignore */ }

// New-version check: when a newer build is published, show a small banner so the open app can reload.
try {
  const cur = document.querySelector('script[src*="index-"]')?.getAttribute('src')?.match(/index-[\w-]+\.js/)?.[0]
  let shown = false
  const check = async () => {
    if (!cur || shown) return
    try {
      const html = await (await fetch('./index.html?v=' + Date.now(), { cache: 'no-store' })).text()
      const nw = html.match(/index-[\w-]+\.js/)?.[0]
      if (nw && nw !== cur) {
        shown = true
        const d = document.createElement('button')
        d.textContent = '🔄 يوجد تحديث جديد، اضغط هنا للتحديث'
        d.style.cssText = 'display:block;width:100%;background:#1f6fc5;color:#fff;border:0;padding:8px 12px;font:700 13px Cairo,system-ui;cursor:pointer'
        d.onclick = () => location.reload()
        document.body.prepend(d)
      }
    } catch {}
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check() })
  setInterval(check, 180000); setTimeout(check, 20000)
} catch {}

// lock the page to the screen width: no pinch-zoom of the page, no sideways drift
;['gesturestart', 'gesturechange'].forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }))
const lockX = () => { if (window.scrollX) window.scrollTo(0, window.scrollY); if (document.documentElement.scrollLeft) document.documentElement.scrollLeft = 0; if (document.body.scrollLeft) document.body.scrollLeft = 0 }
window.addEventListener('scroll', lockX, { passive: true })
window.visualViewport?.addEventListener('scroll', lockX)
window.visualViewport?.addEventListener('resize', lockX)

// iOS PWA cold start: env(safe-area-inset-*) can initialize stale/zero on notched devices (WebKit #191872).
// Only then nudge viewport-fit to force recalculation; an unconditional toggle re-layouts a healthy page and shows as a launch jump.
if (window.navigator.standalone) {
  document.documentElement.classList.add('sc-ios-installed')
  setTimeout(() => {
    try {
      const probe = document.createElement('div')
      probe.style.cssText = 'position:fixed;top:-9999px;left:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none'
      document.body.appendChild(probe)
      const inset = parseFloat(getComputedStyle(probe).paddingTop) || 0
      probe.remove()
      if (inset > 0 || screen.height < 812) return // healthy, or a device without a status-bar inset
      const meta = document.querySelector('meta[name="viewport"]')
      if (!meta) return
      const orig = meta.getAttribute('content')
      meta.setAttribute('content', orig.replace('viewport-fit=cover', 'viewport-fit=auto'))
      setTimeout(() => meta.setAttribute('content', orig), 60)
    } catch { /* ignore */ }
  }, 350)
}

// Windows installed-app window can extend under the taskbar: reserve that overflow at the bottom so the last rows stay reachable and visible
const fitWin = () => { try { const o = Math.round(window.screenY + window.outerHeight - (screen.availTop || 0) - screen.availHeight); const v = Math.max(0, Math.min(o, 140)); document.documentElement.style.setProperty('--tb', v + 'px'); document.documentElement.classList.toggle('has-tb', v > 4) } catch {} }
fitWin(); window.addEventListener('resize', fitWin); window.addEventListener('focus', fitWin); setInterval(fitWin, 2000)
