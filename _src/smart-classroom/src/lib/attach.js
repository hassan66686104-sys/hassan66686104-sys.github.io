// Attachments on a grade cell (photo / audio / note). Stored in the teacher's own
// Supabase account: table sc_attachments + private bucket sc-attach (RLS by owner).
import { supabase } from './supabase'

const BUCKET = 'sc-attach'
let cache = { ready: null, rows: [], at: 0 }
const subs = new Set()
const emit = () => subs.forEach((f) => f())
export const onAttach = (f) => { subs.add(f); return () => subs.delete(f) }

export async function loadAttachments() {
  const { data, error } = await supabase.from('sc_attachments').select('id,column_id,student_id,kind,path,mime,note,created_at').order('created_at')
  if (error) { cache.ready = false; cache.err = error.message; emit(); return cache }
  cache = { ready: true, rows: data || [], at: Date.now() }; emit(); return cache
}
export const attachState = () => cache
export const cellAttachments = (colId, stuId) => cache.rows.filter((r) => r.column_id === colId && r.student_id === stuId)

export function compressImage(file, max = 1280, q = 0.7) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file); const img = new Image()
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url)
      c.toBlob((b) => (b ? res(b) : rej(new Error('compress'))), 'image/jpeg', q)
    }
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')) }
    img.src = url
  })
}

const extOf = (mime) => (mime.includes('mp4') || mime.includes('aac') || mime.includes('m4a') ? 'm4a' : mime.includes('webm') ? 'webm' : mime.includes('ogg') ? 'ogg' : mime.includes('mpeg') ? 'mp3' : mime.includes('wav') ? 'wav' : mime.includes('jpeg') ? 'jpg' : 'bin')

export async function addAttachment({ colId, stuId, kind, blob, note }) {
  const { data: u } = await supabase.auth.getUser(); const uid = u?.user?.id; if (!uid) throw new Error('غير مسجّل الدخول')
  let path = null, mime = null
  if (blob) {
    if (blob.size > 8 * 1024 * 1024) throw new Error('الملف كبير (الحد 8 ميغابايت)')
    mime = blob.type || (kind === 'photo' ? 'image/jpeg' : 'audio/mp4')
    path = `${uid}/${colId}/${stuId}/${crypto.randomUUID()}.${extOf(mime)}`
    const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: mime })
    if (up.error) throw new Error(up.error.message)
  }
  const { data, error } = await supabase.from('sc_attachments').insert({ column_id: colId, student_id: stuId, kind, path, mime, note: note || null }).select().single()
  if (error) { if (path) supabase.storage.from(BUCKET).remove([path]); throw new Error(error.message) }
  cache = { ...cache, rows: [...cache.rows, data] }; emit(); return data
}

export async function removeAttachment(row) {
  if (row.path) await supabase.storage.from(BUCKET).remove([row.path])
  const { error } = await supabase.from('sc_attachments').delete().eq('id', row.id)
  if (error) throw new Error(error.message)
  cache = { ...cache, rows: cache.rows.filter((r) => r.id !== row.id) }; emit()
}

export async function signedUrl(path) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  if (error) throw new Error(error.message); return data.signedUrl
}

export async function startRecording() {
  const v = await import('./voice')
  v.beginRecordingSession()
  let stream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) }
  catch (e) {
    // iOS: "AudioSession category is not compatible with audio capture": release the session and retry once
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto' } catch {}
    await new Promise((r) => setTimeout(r, 250))
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  }
  const mt = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => window.MediaRecorder?.isTypeSupported?.(t))
  const rec = new MediaRecorder(stream, { ...(mt ? { mimeType: mt } : {}), audioBitsPerSecond: 32000 })
  const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const done = new Promise((r) => { rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); v.endRecordingSession(); r(new Blob(chunks, { type: rec.mimeType || mt || 'audio/mp4' })) } })
  rec.start()
  return { stop: () => { rec.stop(); return done } }
}
