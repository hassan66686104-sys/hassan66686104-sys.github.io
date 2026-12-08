// On-device PDF generation for per-student reports.
// Renders the same Arabic report HTML used for printing into a hidden element,
// captures it with html2canvas (real DOM rendering, so Arabic shaping and the
// Cairo/Plex font come out right), and slices it onto A4 pages with jsPDF.
import { studentHTML } from '../views/ReportsView'
import { esc } from './utils'

export const CSS = `body{font-family:'IBM Plex Sans Arabic','Cairo',Tahoma,sans-serif;color:#0f172a}h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:18px 0 8px}
.muted{color:#64748b;font-size:12px}table{border-collapse:collapse;width:100%;font-size:12px;margin-top:8px}th,td{border:1px solid #cbd5e1;padding:5px 7px;text-align:center}
th{background:#f1f5f9}td.name{text-align:right}.kpis{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.kpi{border:1px solid #e2e8f0;border-radius:8px;padding:8px 12px;min-width:90px}
.kpi b{display:block;font-size:18px}.hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #1f6fc5;padding-bottom:8px;margin-bottom:14px}
.hdr .school{font-size:16px;font-weight:700;color:#1f6fc5}.hdr .teacher{font-size:12px;color:#475569}`

export const FONT_LINK = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap'

export async function studentPDF(s, cls, idx, data, { school = '', teacher = '' } = {}) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')])
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff;padding:32px;direction:rtl'
  const header = (school || teacher)
    ? `<div class="hdr"><span class="school">${esc(school)}</span><span class="teacher">${esc(teacher)}</span></div>` : ''
  host.innerHTML = `<style>${CSS}</style><link rel="stylesheet" href="${FONT_LINK}">${header}${studentHTML(s, cls, idx, data)}`
  document.body.appendChild(host)
  try {
    await document.fonts.ready
    await new Promise((r) => setTimeout(r, 120))
    const canvas = await html2canvas(host, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageW = 210, pageH = 297
    const pxPerMm = canvas.width / pageW
    const slicePx = Math.floor(pageH * pxPerMm)
    let y = 0, page = 0
    while (y < canvas.height) {
      const h = Math.min(slicePx, canvas.height - y)
      const part = document.createElement('canvas')
      part.width = canvas.width; part.height = h
      part.getContext('2d').drawImage(canvas, 0, y, canvas.width, h, 0, 0, canvas.width, h)
      if (page) pdf.addPage()
      pdf.addImage(part.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pageW, h / pxPerMm)
      y += h; page++
    }
    const safe = s.full_name.trim().split(/\s+/).slice(0, 3).join('-')
    return { blob: pdf.output('blob'), name: `تقرير-${safe}.pdf` }
  } finally {
    host.remove()
  }
}

export async function zipPDFs(items, zipName = 'تقارير-الطلاب.zip') {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const used = new Map()
  for (const { blob, name } of items) {
    let n = name
    const k = used.get(name) || 0
    if (k) n = name.replace(/\.pdf$/, `-${k + 1}.pdf`)
    used.set(name, k + 1)
    zip.file(n, blob)
  }
  return zip.generateAsync({ type: 'blob' })
}

// True when this browser can hand a PDF file to another app (WhatsApp) through
// the share sheet. Desktop browsers and some Android builds return false.
export function canShareFiles() {
  try {
    const f = new File([new Blob(['x'])], 't.pdf', { type: 'application/pdf' })
    return !!(navigator.canShare && navigator.canShare({ files: [f] }))
  } catch { return false }
}

// Report as an image (PNG): same rendering as the PDF, all on the device.
export async function reportImageBlob(html, { school = '', teacher = '' } = {}) {
  const { default: html2canvas } = await import('html2canvas')
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff;padding:32px;direction:rtl'
  const header = (school || teacher) ? `<div class="hdr"><span class="school">${esc(school)}</span><span class="teacher">${esc(teacher)}</span></div>` : ''
  host.innerHTML = `<style>${CSS}</style><link rel="stylesheet" href="${FONT_LINK}">${header}${html}`
  document.body.appendChild(host)
  try {
    await document.fonts.ready
    await new Promise((r) => setTimeout(r, 150))
    const canvas = await html2canvas(host, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
    return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'))
  } finally { host.remove() }
}
