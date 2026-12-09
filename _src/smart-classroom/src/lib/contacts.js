// School roster with phone numbers. The data is NEVER part of this public repo
// and is NOT sent to the cloud: phones and personal details stay in this
// device's browser storage (keyed by the student's school ID). Student names
// live in the teacher's signed-in account like any other student.
import { isDemoMode } from './store'
const KEY = 'sc-contacts-v1'
export const getContacts = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const saveContacts = (m) => { localStorage.setItem(KEY, JSON.stringify(m)); window.dispatchEvent(new Event('sc-contacts')) }
export function rememberContacts(list) {
  const m = getContacts()
  for (const s of list) { if (s.student_code) m[s.student_code] = s.info; m[nameKey(s.full_name)] = s.info }
  saveContacts(m)
}
export const nameKey = (n) => 'n:' + String(n || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim()
export const infoOf = (s) => { if (!s) return null; const m = getContacts(); return (s.student_code && m[s.student_code]) || m[nameKey(s.full_name)] || s.info?.contact || null }
import { rows, insert, update, bulkInsert, toast } from './store'
import { downloadBlob } from './utils'

export const normPhone = (v) => {
  let d = String(v ?? '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.length === 8) d = '974' + d
  return d.length >= 9 && d.length <= 15 ? d : ''
}
export const waLink = (num) => `https://wa.me/${normPhone(num)}`
export const phonesOf = (s) => (infoOf(s)?.phones || []).filter((p) => normPhone(p.num))
export const showNum = (n) => { const d = normPhone(n); return d.startsWith('974') && d.length === 11 ? d.slice(3) : d }

export async function readRosterFile(file) {
  const XLSX = await import('xlsx')
  const wb = XLSX.read(await file.arrayBuffer())
  const out = []
  for (const name of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: false }).filter((r) => r.some((c) => String(c).trim()))
    if (aoa.length < 2) continue
    const head = aoa[0].map((h) => String(h).trim())
    const col = (re) => head.findIndex((h) => re.test(h))
    const c = { cls: col(/الفصل|class/i), name: col(/^الاسم$|اسم الطالب|name/i), code: col(/رقم الطالب|الهوية|qid|id/i), en: col(/إنجليزي|english/i), bd: col(/ميلاد|birth/i), mail: col(/بريد|email/i), pq: col(/ولي/i) }
    const pc = head.map((h, i) => (/^رقم\s*\d|phone\s*\d|هاتف\s*\d/i.test(h) ? i : -1)).filter((i) => i >= 0)
    if (c.name < 0) continue
    for (const r of aoa.slice(1)) {
      const full_name = String(r[c.name] || '').trim()
      if (!full_name) continue
      out.push({
        cls: c.cls >= 0 ? String(r[c.cls] || '').trim() : name,
        full_name, student_code: c.code >= 0 ? String(r[c.code] || '').trim() : '',
        info: {
          nameEn: c.en >= 0 ? String(r[c.en] || '').trim() : '', bdate: c.bd >= 0 ? String(r[c.bd] || '').trim() : '',
          email: c.mail >= 0 ? String(r[c.mail] || '').trim() : '', parentQid: c.pq >= 0 ? String(r[c.pq] || '').trim() : '',
          phones: pc.map((i, k) => ({ label: `رقم ${k + 1}`, num: normPhone(r[i]) })).filter((p) => p.num),
        },
      })
    }
  }
  return out
}

const ORD = { 'السابع': 7, 'سابع': 7, 'الثامن': 8, 'ثامن': 8, 'التاسع': 9, 'تاسع': 9, 'العاشر': 10, 'عاشر': 10, 'الحاديعشر': 11, 'حاديعشر': 11, 'الثانيعشر': 12, 'ثانيعشر': 12 }
const ORDN = { 7: 'سابع', 8: 'ثامن', 9: 'تاسع', 10: 'عاشر', 11: 'حادي عشر', 12: 'ثاني عشر' }
// Canonical class label: «سابع A», «حادي عشر A». Understands 7/A, A/7, B/7, السابع - B, سابع B ... Returns null when it does not look like a grade+section.
export function canonClass(label) {
  const s = String(label || '').split(/[–—]/)[0].replace(/(الحادي|الثاني)\s+عشر/g, '$1عشر').replace(/[\/\-_.]+/g, ' ').replace(/\s+/g, ' ').trim()
  const parts = s.split(' ').filter(Boolean)
  const num = (x) => (/^\d+$/.test(x) ? +x : ORD[x.replace(/\s/g, '')] || null)
  const sec = (x) => (/^[A-Za-z\u0621-\u064A]$/.test(x) ? x.toUpperCase() : null)
  let g = null, c = null
  if (parts.length === 2) {
    if (num(parts[0]) && sec(parts[1])) { g = num(parts[0]); c = sec(parts[1]) }
    else if (num(parts[1]) && sec(parts[0])) { g = num(parts[1]); c = sec(parts[0]) }
  } else if (parts.length === 1) {
    const m = /^(\d+)([A-Za-z])$/.exec(parts[0]) || /^([A-Za-z])(\d+)$/.exec(parts[0])
    if (m) { if (/^\d/.test(m[1])) { g = +m[1]; c = m[2].toUpperCase() } else { g = +m[2]; c = m[1].toUpperCase() } }
    else { const m2 = /^(السابع|الثامن|التاسع|العاشر|الحاديعشر|الثانيعشر|سابع|ثامن|تاسع|عاشر)([A-Za-z])$/.exec(parts[0]); if (m2) { g = ORD[m2[1]]; c = m2[2].toUpperCase() } }
  }
  return g && c && ORDN[g] ? ORDN[g] + ' ' + c : null
}
// One-time: rename existing classrooms to the canonical names (no merging; a name that is already taken is left alone)
export function renameClassesCanonical() {
  const cl = rows('sc_classrooms')
  const used = new Set(cl.map((c) => c.name))
  const out = []
  for (const c of cl) {
    const n = canonClass(c.name)
    if (n && n !== c.name && !used.has(n)) { update('sc_classrooms', c.id, { name: n }); used.add(n); out.push([c.name, n]) }
  }
  return out
}

// Creates missing classrooms, adds new students, and updates the contact info of existing ones.
export function applyRoster(list) {
  const byCls = new Map()
  for (const s of list) { if (!byCls.has(s.cls)) byCls.set(s.cls, []); byCls.get(s.cls).push(s) }
  let added = 0, updated = 0, classes = 0
  const cmap = getContacts()
  for (const s of list) { if (s.student_code) cmap[s.student_code] = s.info; cmap[nameKey(s.full_name)] = s.info }
  saveContacts(cmap)
  for (const [label, studs] of byCls) {
    const cn = (x) => String(x).replace(/\s|[\/\-–_.]/g, '').toLowerCase()
    const AR = { 7: 'السابع', 8: 'الثامن', 9: 'التاسع', 10: 'العاشر', 11: 'الحاديعشر', 12: 'الثانيعشر' }
    const mm = /^(\d+)\s*[\/\-]?\s*([A-Za-z\u0621-\u064A])$/.exec(String(label).trim())
    const alias = mm && AR[+mm[1]] ? cn(AR[+mm[1]] + mm[2]) : null
    const alias2 = mm ? cn(mm[1] + mm[2]) : null
    const alias3 = mm ? cn(mm[2] + mm[1]) : null
    const canon = canonClass(label)
    let cls = rows('sc_classrooms').find((c) => cn(c.name) === cn(label))
      || (canon && rows('sc_classrooms').find((c) => canonClass(c.name) === canon))
      || rows('sc_classrooms').find((c) => { const n = cn(c.name.split(/[–—]| - /)[0]); return n === alias || n === alias2 || n === alias3 })
    const current = cls ? rows('sc_students').filter((s) => s.classroom_id === cls.id) : []
    const all = rows('sc_students')
    const fresh = []
    for (const s of studs) {
      const ex = current.find((c) => (s.student_code && c.student_code === s.student_code) || nameKey(c.full_name) === nameKey(s.full_name))
        || all.find((c) => (s.student_code && c.student_code === s.student_code) || nameKey(c.full_name) === nameKey(s.full_name))
      // contact info is also kept on the student row (behind the teacher's login) so it survives Safari/app storage resets and syncs to every device
      if (ex) { update('sc_students', ex.id, { ...(!ex.student_code && s.student_code ? { student_code: s.student_code } : {}), info: { ...(ex.info || {}), contact: s.info } }); updated++ } else fresh.push(s)
    }
    if (fresh.length) {
    if (!cls) {
      cls = insert('sc_classrooms', { name: canon || label, subject: 'التربية الإسلامية', rows_count: 4, seats_per_row: 4, row_labels: [], sort: rows('sc_classrooms').length })
      classes++
    }
      const taken = new Set(current.filter((s) => s.seat_row != null).map((s) => s.seat_row + ':' + s.seat_col))
      const free = []; let r = 0
      while (free.length < fresh.length) { for (let c = 0; c < cls.seats_per_row && free.length < fresh.length; c++) if (!taken.has(r + ':' + c)) free.push([r, c]); r++ }
      const need = Math.max(cls.rows_count, free[free.length - 1][0] + 1)
      bulkInsert('sc_students', fresh.map((s, i) => ({ classroom_id: cls.id, full_name: s.full_name, student_code: s.student_code || null, seat_row: free[i][0], seat_col: free[i][1], info: { contact: s.info } })))
      if (need !== cls.rows_count) update('sc_classrooms', cls.id, { rows_count: need })
      added += fresh.length
    }
  }
  return { added, updated, classes }
}

// One .vcf with every parent's number of a class, so the teacher can save them all
// to the phone's contacts in one go. Generated locally in the browser only.
export async function exportParentsVcf(cls, students) {
  const esc = (t) => String(t).replace(/([,;\\])/g, '\\$1').replace(/\n/g, ' ')
  const cards = []
  for (const s of [...students].sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'))) {
    const ph = phonesOf(s)
    ph.forEach((p, i) => {
      const num = normPhone(p.num)
      if (!num) return
      const fn = esc(`ولي أمر ${s.full_name}${ph.length > 1 ? ' ' + (i + 1) : ''} - ${cls.name}`)
      cards.push(`BEGIN:VCARD\r\nVERSION:3.0\r\nPRODID:-//smart-classroom//AR\r\nFN;CHARSET=UTF-8:${fn}\r\nN;CHARSET=UTF-8:${fn};;;;\r\nTEL;TYPE=CELL:+${num}\r\nEND:VCARD`)
    })
  }
  if (!cards.length) return 0
  const text = cards.join('\r\n') + '\r\n', name = `أرقام-أولياء-${cls.name}.vcf`
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  // iPhone Safari cannot download a blob .vcf ("Safari can't download this file"). Share it as a real File (opens the share sheet with Contacts); if sharing is unavailable, open it as a text/x-vcard data URL, which iOS hands to Contacts.
  try {
    const file = new File([text], name, { type: 'text/vcard' })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'أرقام أولياء الأمور' }); return cards.length }
  } catch (e) { if (e?.name === 'AbortError') return cards.length }
  if (ios) { location.href = 'data:text/x-vcard;charset=utf-8,' + encodeURIComponent(text); return cards.length }
  downloadBlob(new Blob(['\ufeff' + text], { type: 'text/vcard;charset=utf-8' }), name)
  return cards.length
}

export async function exportContacts(classrooms, data) {
  const XLSX = await import('xlsx')
  const cm = getContacts()
  const head = ['الفصل', 'الاسم', 'رقم الطالب', 'الاسم بالإنجليزية', 'تاريخ الميلاد', 'رقم 1', 'رقم 2', 'رقم 3', 'هوية ولي الأمر', 'البريد']
  const body = []
  for (const c of classrooms) for (const s of [...data.sc_students.values()].filter((x) => x.classroom_id === c.id)) {
    const i = infoOf(s) || {}; const p = (k) => (i.phones?.[k]?.num ? showNum(i.phones[k].num) : '')
    if (i.phones?.length) body.push([c.name, s.full_name, s.student_code || '', i.nameEn || '', i.bdate || '', p(0), p(1), p(2), i.parentQid || '', i.email || ''])
  }
  const wb = XLSX.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...body]), 'الطلاب')
  XLSX.writeFile(wb, 'قائمة-الطلاب-والأرقام.xlsx')
}


// Import from a pasted link/code or a picked Excel file (works inside the installed app, no link tap needed).
export async function importFromText(text) {
  const { parsePackRef, importPack, packMsg } = await import('./pack')
  const pr = parsePackRef(text)
  if (pr) { const r = await importPack(pr); return packMsg(r) }
  const { decodeRoster, toRosterList } = await import('./linkImport')
  const json = await decodeRoster(text)
  if (!json) throw new Error('الرابط أو الرمز غير صالح')
  const list = toRosterList(json); const r = applyRoster(list)
  return `تم الاستيراد: ${list.length} طالب (${r.added} جديد، ${r.updated} محدّث)، ${r.classes} فصل جديد`
}
export async function importFromFile(file) {
  const l = await readRosterFile(file); if (!l.length) throw new Error('لم أجد طلابًا في الملف')
  const r = applyRoster(l); return `تم: ${r.added} طالب جديد، ${r.updated} تحديث، ${r.classes} فصل جديد`
}

// Save one parent number for a student (device only, same store as the imported roster). Used by the certificate's WhatsApp button.
export function setParentPhone(s, num) {
  const n = normPhone(num); if (!s || !n) return false
  const m = getContacts()
  const key = s.student_code || nameKey(s.full_name)
  const cur = m[key] || infoOf(s) || {}
  const phones = [...(cur.phones || []).filter((p) => normPhone(p.num) !== n), { label: 'ولي الأمر', num: n }]
  m[key] = { ...cur, phones }
  saveContacts(m)
  return true
}

// Demo class helpers: dummy parent numbers live in the same device-only store; removed with the demo class.
export function putDemoContacts(map) { if (isDemoMode()) return; const m = getContacts(); Object.assign(m, map); saveContacts(m) }
export function dropDemoContacts() { if (isDemoMode()) return; const m = getContacts(); for (const k of Object.keys(m)) if (k.startsWith('DEMO-')) delete m[k]; saveContacts(m) }
