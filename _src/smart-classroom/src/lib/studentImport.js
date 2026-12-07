import { normPhone } from './contacts'

// Smart column detection for a teacher's roster sheet (Arabic or English headers).
const AR = (t) => String(t ?? '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase()
const PARENT = /ولي|والد|(^|\s)اب($|\s)|الاب|(^|\s)ام($|\s)|الام|parent|guardian|father|mother/
const PHONE = /جوال|هاتف|موبايل|تلفون|واتس|رقم|phone|mobile|tel|whats|contact|cell/
const STUDENT = /طالب|طلاب|student|pupil/
export const NONE = -1

export function detectColumns(head, aoa) {
  const h = head.map(AR)
  const idx = (f) => h.map((x, i) => (x && f(x) ? i : -1)).filter((i) => i >= 0)
  const PW = /جوال|هاتف|موبايل|تلفون|واتس|phone|mobile|tel|whats|cell/
  const isCode = (x) => !PW.test(x) && (/(هويه|معرف|كود|qid|\bid\b|code|student number)/.test(x) || /^(رقم الطالب)$/.test(x))
  const isPhone = (x) => PW.test(x) || (/رقم/.test(x) && PARENT.test(x))
  const phoneCols = idx(isPhone)
  const parentCols = phoneCols.filter((i) => PARENT.test(h[i]))
  const studentPhone = phoneCols.find((i) => !PARENT.test(h[i]) && STUDENT.test(h[i]))
  const unlabeled = phoneCols.filter((i) => !PARENT.test(h[i]) && i !== studentPhone)
  const codeCol = idx(isCode)[0]
  // name column
  let name = idx((x) => /^(الاسم|اسم الطالب|اسم|name|student name|full name|الاسم الكامل|اسم الطالب الكامل)$/.test(x))[0]
  if (name == null) name = idx((x) => /(اسم|name|طالب|student)/.test(x) && !PARENT.test(x) && !isPhone(x) && !/انجليزي|english/.test(x))[0]
  if (name == null && aoa?.length) {
    // fall back to the column with the most text (non numeric) cells
    let best = -1, score = 0
    for (let c = 0; c < head.length; c++) {
      const n = aoa.slice(0, 40).filter((r) => { const v = String(r[c] ?? '').trim(); return v && /[A-Za-z\u0600-\u06FF]/.test(v) && v.split(/\s+/).length >= 1 && !/^\+?\d[\d\s-]*$/.test(v) }).length
      if (n > score) { score = n; best = c }
    }
    if (best >= 0) name = best
  }
  const pc = parentCols.length ? parentCols : (studentPhone != null ? unlabeled : unlabeled.slice(0, 1))
  let sp = studentPhone
  if (sp == null && parentCols.length && unlabeled.length) sp = unlabeled[0]
  if (sp == null && !parentCols.length && unlabeled.length > 1) sp = unlabeled[1]
  return {
    name: name ?? NONE,
    code: codeCol != null && codeCol !== name ? codeCol : NONE,
    studentPhone: sp ?? NONE,
    parent1: pc[0] ?? NONE,
    parent2: pc[1] ?? NONE,
  }
}

export async function readSheet(file) {
  const XLSX = await import('xlsx')
  const wb = XLSX.read(await file.arrayBuffer(), { cellText: true })
  for (const sn of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, defval: '', raw: false }).filter((r) => r.some((c) => String(c).trim()))
    if (aoa.length >= 1) {
      const width = Math.max(...aoa.map((r) => r.length))
      const head = Array.from({ length: width }, (_, i) => String(aoa[0][i] ?? '').trim())
      // header row looks like data (a phone or no text header at all)? then there is no header row
      const headerLike = head.some((x) => /[A-Za-z\u0600-\u06FF]/.test(x)) && !head.some((x) => normPhone(x).length >= 9 && /^\+?\d[\d\s-]{7,}$/.test(x))
      if (!headerLike) return { head: head.map((_, i) => `عمود ${i + 1}`), rows: aoa, sheet: sn }
      return { head: head.map((x, i) => x || `عمود ${i + 1}`), rows: aoa.slice(1), sheet: sn }
    }
  }
  return { head: [], rows: [], sheet: '' }
}

export function buildList(rows, map) {
  const get = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '')
  const out = []
  for (const r of rows) {
    const full_name = get(r, map.name)
    if (!full_name || /^\+?\d[\d\s-]*$/.test(full_name)) continue
    const phones = [get(r, map.parent1), get(r, map.parent2)].map(normPhone).filter(Boolean)
    out.push({
      full_name, student_code: get(r, map.code),
      studentPhone: normPhone(get(r, map.studentPhone)),
      phones: [...new Set(phones)].map((num, k) => ({ label: k === 0 ? 'ولي الأمر' : 'ولي الأمر ' + (k + 1), num })),
    })
  }
  return out
}

export async function downloadTemplate(downloadBlob) {
  const XLSX = await import('xlsx')
  const ws = XLSX.utils.aoa_to_sheet([['الاسم', 'رقم الطالب (اختياري)', 'جوال الطالب', 'جوال ولي الأمر', 'جوال ولي الأمر 2 (اختياري)']])
  ws['!cols'] = [{ wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 18 }, { wch: 24 }]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'الطلاب')
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'قالب-الطلاب.xlsx')
}
