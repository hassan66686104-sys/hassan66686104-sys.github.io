import { useEffect } from 'react'
export const TRIO_RISE_MS = 4600
export const TRIO_HOLD_MS = 4200
const ZERO_HOLD_MS = 500
const ease = t => t * t * (3 - 2 * t)
export const trioProgress = elapsed => {
  const t = Math.max(0, elapsed) % (TRIO_RISE_MS + TRIO_HOLD_MS + ZERO_HOLD_MS)
  if (t < TRIO_RISE_MS) return ease(t / TRIO_RISE_MS)
  if (t < TRIO_RISE_MS + TRIO_HOLD_MS) return 1
  return 0
}

// One animation clock for visible indicator rows; the stored values stay unchanged.
export function useTrioMotion(ref, enabled, classroomId) {
  useEffect(() => {
    const panel = ref.current
    if (!panel || !enabled) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const active = new Set(), known = new Map()
    let frame = null, base = 0, progress = 1, scan
    const measure = deck => ({
      points: deck.querySelector('[data-points-level]'),
      grade: deck.querySelector('[data-grade-fill]'),
    })
    const paint = (row, value) => {
      if (!row) return
      if (row.points) row.points.style.setProperty('--sc-points-motion', `${Number(row.points.dataset.fillTo) * value}%`)
      if (row.grade) row.grade.style.transform = `scaleX(${value})`
    }
    const reset = () => { for (const row of known.values()) paint(row, 1) }
    const tick = now => {
      const next = trioProgress(now - base)
      if (next !== progress) {
        progress = next
        for (const deck of active) paint(known.get(deck), progress)
      }
      frame = requestAnimationFrame(tick)
    }
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) { active.add(entry.target); paint(known.get(entry.target), frame !== null ? progress : 1) }
        else { active.delete(entry.target); paint(known.get(entry.target), 1) }
      }
    }) : null
    const observe = () => {
      for (const deck of known.keys()) if (!panel.contains(deck) || !deck.classList.contains('sc-metric-trio')) { io?.unobserve(deck); known.delete(deck); active.delete(deck) }
      for (const deck of panel.querySelectorAll('.sc-metric-trio')) {
        if (!known.has(deck)) { if (io) io.observe(deck); else active.add(deck) }
        const row = measure(deck)
        known.set(deck, row)
        paint(row, active.has(deck) && frame !== null ? progress : 1)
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
      if (media.matches || document.hidden) { reset(); return }
      base = performance.now(); progress = 1
      tick(base)
    }
    observe()
    updates.observe(panel, { subtree:true, childList:true, attributes:true, attributeFilter:['data-fill-to'] })
    document.addEventListener('visibilitychange', sync)
    media.addEventListener('change', sync)
    sync()
    return () => {
      if (frame !== null) cancelAnimationFrame(frame)
      clearTimeout(scan); updates.disconnect(); io?.disconnect(); reset()
      document.removeEventListener('visibilitychange', sync); media.removeEventListener('change', sync)
    }
  }, [ref, enabled, classroomId])
}
