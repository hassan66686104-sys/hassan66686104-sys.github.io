import { useEffect, useRef, useState } from 'react'
import { Btn, Modal } from './ui'
import { resizeImage } from '../lib/utils'

export default function CameraModal({ open, onClose, onCapture }) {
  const video = useRef(null)
  const [err, setErr] = useState(null)
  const [facing, setFacing] = useState('user')
  useEffect(() => {
    if (!open) return
    let stream
    setErr(null)
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: facing, width: 640, height: 640 } })
      .then((s) => { stream = s; if (video.current) { video.current.srcObject = s; video.current.play() } })
      .catch(() => setErr('تعذّر الوصول إلى الكاميرا. تأكد من منح الإذن أو استخدم رفع صورة.'))
    if (!navigator.mediaDevices?.getUserMedia) setErr('المتصفح لا يدعم الكاميرا.')
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [open, facing])
  if (!open) return null
  const snap = async () => {
    const v = video.current
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    onCapture(await resizeImage(c.toDataURL('image/jpeg', 0.9)))
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="التقاط صورة الطالب"
      footer={<><Btn onClick={() => setFacing(facing === 'user' ? 'environment' : 'user')}>🔄 تبديل الكاميرا</Btn><Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={snap} disabled={!!err}>📸 التقاط</Btn></>}>
      {err ? <div className="text-red-600 text-sm">{err}</div> : <video ref={video} playsInline muted className="w-full rounded-xl bg-black aspect-square object-cover" />}
    </Modal>
  )
}
