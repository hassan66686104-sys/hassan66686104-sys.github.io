import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initAuth } from './lib/store'
import { installAudioUnlock } from './lib/voice'
import { captureRosterLink, ensureLatestBuild } from './lib/linkImport'

ensureLatestBuild().then(captureRosterLink).finally(() => {
  initAuth()
  createRoot(document.getElementById('root')).render(<App />)
})
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))

// iPhone Safari: one-time hint to install as an app (not shown once installed).
try {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  if (ios && !standalone && !localStorage.getItem('sc-install-hint')) setTimeout(() => {
    const d = document.createElement('div')
    d.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:99999;background:#286c67;color:#fff;border-radius:16px;padding:12px 14px;font:600 14px Cairo,sans-serif;box-shadow:0 8px 24px #0006;display:flex;gap:10px;align-items:center'
    d.innerHTML = '<div style="flex:1;line-height:1.6">📲 لتثبيت التطبيق: اضغط زر المشاركة <b>⬆︎</b> ثم «إضافة إلى الشاشة الرئيسية»</div><button style="background:#fff3;border:0;color:#fff;border-radius:10px;padding:6px 12px;font:inherit">حسناً</button>'
    d.querySelector('button').onclick = () => { localStorage.setItem('sc-install-hint', '1'); d.remove() }
    document.body.appendChild(d)
  }, 2500)
} catch { /* ignore */ }

installAudioUnlock()
try { navigator.storage?.persist?.() } catch { /* ignore */ }
