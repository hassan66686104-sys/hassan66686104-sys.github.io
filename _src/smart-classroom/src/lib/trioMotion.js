import { useEffect } from 'react'
import { fmt } from './utils'

export const TRIO_RISE_MS = 4600
export const TRIO_HOLD_MS = 4200
const coinFmt = new Intl.NumberFormat('ar-QA-u-nu-latn').format
const frames = 16

// One clock for the Teams panel, independent of stored scores and React rendering.
export function useTrioMotion(ref, enabled, classroomId) {
  useEffect(() => {
    const panel = ref.current
    if (!panel || !enabled) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const active = new Set()
    let timer, base = 0, last = -1, scan
    const period = TRIO_RISE_MS + TRIO_HOLD_MS
    const paint = (deck, progress) => {
      for (const el of deck.querySelectorAll('[data-count-to]')) {
        const target = Number(el.dataset.countTo)
        const current = progress === 1 ? target : Math.trunc(target * progress)
        const next = el.dataset.countKind === 'coin' ? coinFmt(current) : fmt(current)
        if (el.firstChild?.nodeType === 3 && el.firstChild.nodeValue !== next) el.firstChild.nodeValue = next
      }
      const points = deck.querySelector('[data-points-level]')
      if (points) points.style.setProperty('--sc-points-motion', `${Number(points.dataset.fillTo) * progress}%`)
      const pile = deck.querySelector('[data-desk-coin-stack]')
      if (pile) {
        const total = Number(pile.dataset.deskCoinStack)
        const shown = progress === 1 ? total : Math.ceil(total * progress)
        if (pile.dataset.motionLayers !== String(shown)) pile.dataset.motionLayers = shown
      }
    }
    const reset = () => { for (const deck of panel.querySelectorAll('.sc-metric-trio')) paint(deck, 1) }
    const tick = () => {
      const elapsed = (performance.now() - base) % period
      const step = Math.min(frames, Math.floor(elapsed / TRIO_RISE_MS * frames))
      if (step === last) return
      last = step
      for (const deck of active) paint(deck, step / frames)
    }
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { active.add(entry.target); paint(entry.target, timer ? Math.max(0, last) / frames : 1) }
        else { active.delete(entry.target); paint(entry.target, 1) }
      }
    }) : null
    const known = new Set()
    const observe = () => {
      for (const deck of known) if (!panel.contains(deck)) { io?.unobserve(deck); known.delete(deck); active.delete(deck) }
      for (const deck of panel.querySelectorAll('.sc-metric-trio')) if (!known.has(deck)) {
        known.add(deck)
        if (io) io.observe(deck); else active.add(deck)
      }
    }
    const updates = new MutationObserver(records => {
      if (!records.some(r => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1))) return
      clearTimeout(scan)
      scan = setTimeout(() => { observe(); for (const deck of known) paint(deck, active.has(deck) && timer ? Math.max(0, last) / frames : 1) }, 35)
    })
    const sync = () => {
      clearInterval(timer); timer = null
      if (media.matches || document.hidden) { reset(); return }
      last = -1; base = performance.now(); tick()
      timer = setInterval(tick, 120)
    }
    observe()
    updates.observe(panel, { subtree:true, childList:true, attributes:true, attributeFilter:['data-count-to','data-fill-to','data-desk-coin-stack'] })
    document.addEventListener('visibilitychange', sync)
    media.addEventListener('change', sync)
    sync()
    return () => {
      clearInterval(timer); clearTimeout(scan); updates.disconnect(); io?.disconnect(); reset()
      document.removeEventListener('visibilitychange', sync); media.removeEventListener('change', sync)
    }
  }, [ref, enabled, classroomId])
}
