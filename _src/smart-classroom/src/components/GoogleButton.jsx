import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

// Google sign-in with Google's own button (ID token), so Google shows the app's own address
// instead of the Supabase project address. The old redirect button stays as a fallback.
export const GOOGLE_CLIENT_ID = '1066369690051-b3s89blslca5g9m3p30d5kdrjpc1gre9.apps.googleusercontent.com'
const sha256hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('')
const loadGsi = () => new Promise((res, rej) => {
  if (window.google?.accounts?.id) return res()
  const s = document.createElement('script')
  s.src = 'https://accounts.google.com/gsi/client?hl=ar'; s.async = true
  s.onload = res; s.onerror = rej
  document.head.appendChild(s)
})

export default function GoogleButton({ onError, onBusy }) {
  const ref = useRef(null)
  const [ok, setOk] = useState(true)
  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        await loadGsi()
        if (dead || !ref.current) return
        const raw = crypto.randomUUID() + crypto.randomUUID()
        const hashed = await sha256hex(raw)
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: hashed,
          ux_mode: 'popup',
          use_fedcm_for_button: false,
          callback: async (r) => {
            onBusy?.(true)
            const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: r.credential, nonce: raw })
            if (error) { onError?.(error.message); onBusy?.(false) }
          },
        })
        const w = Math.max(200, Math.min(320, (ref.current.parentElement?.clientWidth || 320) - 56))
        window.google.accounts.id.renderButton(ref.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'ar', width: w, logo_alignment: 'left' })
      } catch { setOk(false) }
    })()
    return () => { dead = true }
  }, [])
  if (!ok) return null
  return <div ref={ref} className="flex justify-center mb-3" style={{ minHeight: 44 }} />
}
