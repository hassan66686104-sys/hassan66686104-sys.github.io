import {useEffect,useRef,useState} from 'react'
import {Btn} from './ui'

const qrCode=/^[0-9A-F]{8}$/
const prefix='SC-REMOTE:1:'
const decodePair = value => typeof value==='string' ? /^SC-REMOTE:1:([0-9A-F]{8})$/.exec(value.trim())?.[1]||null : null

export function RemotePairQr({code}){
  const [src,setSrc]=useState('')
  useEffect(()=>{
    let cancelled=false
    setSrc('')
    if(!qrCode.test(code||''))return
    import('qrcode').then(q=>q.default.toDataURL(prefix+code,{width:272,margin:4,errorCorrectionLevel:'M'})).then(url=>{if(!cancelled)setSrc(url)}).catch(()=>{})
    return()=>{cancelled=true}
  },[code])
  return src?<img data-remote-pair-qr className="mx-auto aspect-square w-44 max-w-full rounded-xl border border-slate-200 bg-white sm:w-48" src={src} alt="رمز QR لاقتران ريموت الفصل" width="192" height="192"/>:null
}
export function RemotePairScanner({onScan,onClose}){
  const vid=useRef(null), scan=useRef(onScan), [note,setNote]=useState('جارٍ تشغيل الكاميرا…');scan.current=onScan
  useEffect(()=>{
    let stop=false,stream,timer,limit
    const finish=()=>{
      stop=true;clearTimeout(timer);clearTimeout(limit);stream?.getTracks().forEach(track=>track.stop())
      if(vid.current){vid.current.pause();vid.current.srcObject=null}
    }
    const visibility=()=>{if(document.hidden&&!stop){finish();setNote('أوقفت الكاميرا عند إخفاء التطبيق. افتح المسح من جديد أو اكتب الرمز.')}}
    document.addEventListener('visibilitychange',visibility)
    const start=async()=>{
      if(!navigator.mediaDevices?.getUserMedia){setNote('الكاميرا غير متاحة هنا. اكتب الرمز يدويًا.');return}
      try {
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:960}},audio:false})
        if(stop){stream.getTracks().forEach(track=>track.stop());return}
        if(!vid.current){finish();return}
        vid.current.srcObject=stream
        limit=setTimeout(()=>{if(!stop){finish();setNote('توقف المسح. جرّب مرة أخرى أو اكتب الرمز يدويًا.')}},45000)
        const {default:jsQR}=await import('jsqr')
        if(stop)return
        await vid.current.play()
        if(stop)return
        setNote('وجّه الكاميرا إلى الرمز الظاهر على شاشة العرض.')
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
        if(!ctx)throw new Error('scanner-unavailable')
        const loop=()=>{
          const v=vid.current
          if(stop||!v)return
          try {
            if(v.readyState>=2&&v.videoWidth&&v.videoHeight){
              const w=Math.min(640,v.videoWidth),h=Math.round(v.videoHeight*w/v.videoWidth)
              if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
              ctx.drawImage(v,0,0,w,h)
              const image=ctx.getImageData(0,0,w,h)
              const result=jsQR(image.data,w,h,{inversionAttempts:'dontInvert'})
              const code=decodePair(result?.data)
              if(code){finish();scan.current?.(code);return}
              if(result?.data)setNote('هذا ليس رمز ريموت الفصل. وجّه الكاميرا إلى الرمز على الشاشة.')
            }
            timer=setTimeout(loop,125)
          }catch{finish();setNote('تعذّر قراءة الكاميرا. اكتب الرمز يدويًا.')}
        }
        loop()
      }catch(e){if(stop)return;finish();setNote(e?.name==='NotAllowedError'?'ما عندنا إذن للكاميرا. اكتب الرمز يدويًا.':'تعذّر تشغيل الكاميرا. اكتب الرمز يدويًا.')}
    }
    start()
    return()=>{document.removeEventListener('visibilitychange',visibility);finish()}
  },[])
  return <div data-remote-qr-scanner className="space-y-2" aria-label="ماسح رمز ريموت الفصل">
    <video ref={vid} playsInline autoPlay muted data-remote-qr-camera className="mx-auto aspect-[4/3] max-h-52 w-full max-w-xs rounded-xl bg-slate-900 object-cover"/>
    <p role="status" data-remote-qr-status className="text-sm font-bold text-blue-950">{note}</p>
    <Btn data-remote-stop-scan className="min-h-11" onClick={onClose}>إغلاق الكاميرا · إدخال يدوي</Btn>
  </div>
}
