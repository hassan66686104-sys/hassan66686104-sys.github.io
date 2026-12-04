import React from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { initAuth } from './lib/store'
import { captureRosterLink } from './lib/linkImport'

captureRosterLink().finally(() => {
  initAuth()
  createRoot(document.getElementById('root')).render(<App />)
})
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
