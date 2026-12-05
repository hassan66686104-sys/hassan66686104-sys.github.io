const loadXLSX = () => import('xlsx')
import { fmt, level, esc, printHTML, todayISO } from './utils'

export function gradeRows(idx, students) {
  return students.map((s, i) => {
    const st = idx.stats.get(s.id)
    const g = idx.grades.get(s.id)
    return {
      n: i + 1, s, scores: idx.columns.map((c) => g?.get(c.id)?.score ?? null),
      sum: st.sum, max: st.max, pct: st.pct, avg: avgPct(idx, s.id), level: level(st.pct).label,
    }
  })
}
export function avgPct(idx, sid) {
  const g = idx.grades.get(sid)
  const vals = idx.columns.map((c) => (g?.get(c.id)?.score != null ? (g.get(c.id).score / c.max_score) * 100 : null)).filter((v) => v != null)
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
}

export async function exportGradesExcel(cls, idx, students) {
  const XLSX = await loadXLSX()
  const head = ['#', 'اسم الطالب', 'المعرّف', ...idx.columns.map((c) => `${String(c.name).replace('‖', ' › ')} (${fmt(c.max_score)})`), 'المجموع', 'من', 'النسبة %', 'المتوسط %', 'المستوى']
  const body = gradeRows(idx, students).map((r) => [r.n, r.s.full_name, r.s.student_code || '', ...r.scores.map((v) => (v == null ? '' : Number(v))), r.sum, r.max, r.pct == null ? '' : +r.pct.toFixed(1), r.avg == null ? '' : +r.avg.toFixed(1), r.level])
  const ws = XLSX.utils.aoa_to_sheet([head, ...body])
  ws['!cols'] = head.map((h, i) => ({ wch: i === 1 ? 28 : Math.max(8, String(h).length + 2) }))
  const wb = XLSX.utils.book_new()
  wb.Workbook = { Views: [{ RTL: true }] }
  XLSX.utils.book_append_sheet(wb, ws, 'الدرجات')
  XLSX.writeFile(wb, `درجات-${cls.name}-${todayISO()}.xlsx`)
}

export function exportGradesPDF(cls, idx, students) {
  const rows = gradeRows(idx, students)
  const html = `<h1>كشف درجات: ${esc(cls.name)}${cls.subject ? ' – ' + esc(cls.subject) : ''}</h1><div class="muted">تاريخ الطباعة: ${new Date().toLocaleDateString('ar')} · عدد الطلاب: ${students.length}</div>
  <table><thead><tr><th>#</th><th>اسم الطالب</th>${idx.columns.map((c) => `<th>${esc(String(c.name).replace('‖', ' › '))}<br><span class="muted">${fmt(c.max_score)}</span></th>`).join('')}<th>المجموع</th><th>النسبة</th><th>المستوى</th></tr></thead>
  <tbody>${rows.map((r) => `<tr><td>${r.n}</td><td class="name">${esc(r.s.full_name)}</td>${r.scores.map((v) => `<td>${v == null ? '' : fmt(v)}</td>`).join('')}<td>${fmt(r.sum)} / ${fmt(r.max)}</td><td>${r.pct == null ? '—' : fmt(r.pct) + '%'}</td><td>${r.level}</td></tr>`).join('')}</tbody></table>`
  printHTML('كشف الدرجات', html)
}

export async function exportStudentsExcel(classrooms, data) {
  const XLSX = await loadXLSX()
  const wb = XLSX.utils.book_new()
  wb.Workbook = { Views: [] }
  for (const c of classrooms) {
    const list = [...data.sc_students.values()].filter((s) => s.classroom_id === c.id).sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'))
    const groups = data.sc_groups
    const ws = XLSX.utils.aoa_to_sheet([
      ['الاسم', 'المعرّف', 'الصف', 'المقعد', 'المجموعة', 'المؤشر الحالي'],
      ...list.map((s) => [s.full_name, s.student_code || '', s.seat_row != null ? (c.row_labels?.[s.seat_row] || s.seat_row + 1) : '', s.seat_col != null ? s.seat_col + 1 : '', groups.get(s.group_id)?.name || '', data.sc_indicators.get(s.indicator_id)?.name || '']),
    ])
    ws['!cols'] = [{ wch: 30 }, { wch: 12 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 18 }]
    XLSX.utils.book_append_sheet(wb, ws, c.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'فصل')
    wb.Workbook.Views.push({ RTL: true })
  }
  if (!classrooms.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['لا توجد بيانات']]), 'الطلاب')
  XLSX.writeFile(wb, `الطلاب-${todayISO()}.xlsx`)
}

// Reads a sheet and guesses the name / id columns.
export async function readStudentsFile(file) {
  const XLSX = await loadXLSX()
  const wb = XLSX.read(await file.arrayBuffer())
  const ws = wb.Sheets[wb.SheetNames[0]]
  const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }).filter((r) => r.some((c) => String(c).trim()))
  if (!aoa.length) return []
  const head = aoa[0].map((h) => String(h).trim().toLowerCase())
  let nameCol = head.findIndex((h) => /اسم|name|الطالب/.test(h))
  let codeCol = head.findIndex((h) => /رقم|معرف|معرّف|هوية|id|code|number|الرقم/.test(h) && !/اسم|name/.test(h))
  let start = 1
  if (nameCol < 0) {
    // no header row: pick the first column with mostly text
    start = 0
    nameCol = aoa[0].findIndex((c) => isNaN(Number(c)) && String(c).trim().length > 1)
    if (nameCol < 0) nameCol = 0
    codeCol = aoa[0].findIndex((c, i) => i !== nameCol && String(c).trim() !== '')
  }
  return aoa.slice(start).map((r) => ({ full_name: String(r[nameCol] || '').trim(), student_code: codeCol >= 0 ? String(r[codeCol] || '').trim() : '' })).filter((r) => r.full_name)
}
