import { useEffect, useSyncExternalStore } from 'react'
import { fmt } from './utils'

export const TRIO_RISE_MS = 4600
export const TRIO_HOLD_MS = 4200
const ZERO_HOLD_MS = 500
const COIN_DROP_MS = 170
const COIN_GAP_MS = 70
const coinFmt = new Intl.NumberFormat('ar-QA-u-nu-latn').format
const ease = t => t * t * (3 - 2 * t)
const dropEase = t => 1 - Math.pow(1 - t, 3)
export const trioProgress = elapsed => {
  const t = Math.max(0, elapsed) % (TRIO_RISE_MS + TRIO_HOLD_MS + ZERO_HOLD_MS)
  if (t < TRIO_RISE_MS) return ease(t / TRIO_RISE_MS)
  if (t < TRIO_RISE_MS + TRIO_HOLD_MS) return 1
  return 0
}

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const getReducedMotion = () => window.matchMedia(reducedMotionQuery).matches
const subscribeReducedMotion = listener => {
  const media = window.matchMedia(reducedMotionQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
export const useSystemReducedMotion = () => useSyncExternalStore(subscribeReducedMotion, getReducedMotion)

// One animation clock for visible indicator rows; the stored values stay unchanged.
export function useTrioMotion(ref, enabled, classroomId) {
  useEffect(() => {
    const panel = ref.current
    if (!panel || !enabled) return
    const active = new Set(), known = new Map()
    let frame = null, base = 0, progress = 1, phase = TRIO_RISE_MS, scan
    const measure = deck => ({
      counters: [...deck.querySelectorAll('[data-count-to]')].map(el => [el, Number(el.dataset.countTo), el.dataset.countKind === 'coin' ? coinFmt : fmt]),
      points: deck.querySelector('[data-points-level]'),
      grade: deck.querySelector('[data-grade-fill]'),
      coins: [...deck.querySelectorAll('[data-coin-layer]')],
      coinSparkles: [...deck.querySelectorAll('[data-coin-sparkle]')],
      coinDetails: [...deck.querySelectorAll('[data-desk-coin-stack] > ellipse, [data-desk-coin-stack] > .sc-desk-coin-glint')],
    })
    const paint = (row, value, at = TRIO_RISE_MS) => {
      if (!row) return
      for (const [el, target, format] of row.counters) {
        const current = value === 1 ? target : Math.trunc(target * value)
        const next = format(current)
        if (el.firstChild?.nodeType === 3 && el.firstChild.nodeValue !== next) el.firstChild.nodeValue = next
      }
      if (row.points) row.points.style.setProperty('--sc-points-motion', `${Number(row.points.dataset.fillTo) * value}%`)
      if (row.grade) row.grade.style.setProperty('--sc-grade-motion', `${Number(row.grade.dataset.gradeFill) * value}%`)
      const coinElapsed = at < TRIO_RISE_MS ? at : value === 1 ? TRIO_RISE_MS : 0
      for (const [index, layer] of row.coins.entries()) {
        const starts = index * (COIN_DROP_MS + COIN_GAP_MS)
        const drop = Math.max(0, Math.min(1, (coinElapsed - starts) / COIN_DROP_MS))
        const eased = dropEase(drop)
        layer.style.opacity = drop <= 0 ? 0 : 1
        layer.style.transform = `translateY(${-24 * (1 - eased)}px)`
        const sparkle = row.coinSparkles[index]
        if (sparkle) {
          sparkle.style.opacity = drop > 0 && drop < 1 ? Math.sin(Math.PI * drop) : 0
          sparkle.style.transform = `scale(${0.7 + drop * 0.5})`
        }
      }
      if (row.coins.length) for (const detail of row.coinDetails) detail.style.visibility = value === 1 ? '' : 'hidden'
    }
    const reset = () => { for (const row of known.values()) paint(row, 1, TRIO_RISE_MS) }
    const tick = now => {
      const elapsed = now - base
      phase = Math.max(0, elapsed) % (TRIO_RISE_MS + TRIO_HOLD_MS + ZERO_HOLD_MS)
      const next = trioProgress(elapsed)
      if (next !== progress) {
        progress = next
        for (const deck of active) paint(known.get(deck), progress, phase)
      }
      frame = requestAnimationFrame(tick)
    }
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { active.add(entry.target); paint(known.get(entry.target), frame !== null ? progress : 1, frame !== null ? phase : TRIO_RISE_MS) }
        else { active.delete(entry.target); paint(known.get(entry.target), 1, TRIO_RISE_MS) }
      }
    }) : null
    const observe = () => {
      for (const deck of known.keys()) if (!panel.contains(deck) || !deck.classList.contains('sc-metric-deck')) { io?.unobserve(deck); known.delete(deck); active.delete(deck) }
      for (const deck of panel.querySelectorAll('.sc-metric-deck')) {
        if (!known.has(deck)) { if (io) io.observe(deck); else active.add(deck) }
        const row = measure(deck)
        known.set(deck, row)
        paint(row, active.has(deck) && frame !== null ? progress : 1, active.has(deck) && frame !== null ? phase : TRIO_RISE_MS)
      }
    }
    const updates = new MutationObserver(records => {
      if (!records.some(r => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1))) return
      clearTimeout(scan)
      scan = setTimeout(observe, 35)
    })
    const sync = () => {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      if (document.hidden) { reset(); return }
      base = performance.now(); progress = 1; phase = 0
      tick(base)
    }
    observe()
    updates.observe(panel, { subtree:true, childList:true, attributes:true, attributeFilter:['data-count-to','data-fill-to','data-grade-fill','data-desk-coin-stack'] })
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      clearTimeout(scan); updates.disconnect(); io?.disconnect(); reset()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [ref, enabled, classroomId])
}
