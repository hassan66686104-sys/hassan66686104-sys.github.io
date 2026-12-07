// Drawn app mark (same design as the app icon): book + star on teal, gold ring. No emoji.
import { useId } from 'react'
export default function Logo({ size = 56, className = '' }) {
  const u = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={className} role="img" aria-label="الفصل الذكي">
      <defs>
        <linearGradient id={`lg-bg${u}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1a86a6" /><stop offset=".55" stopColor="#0f6f86" /><stop offset="1" stopColor="#123a63" /></linearGradient>
        <linearGradient id={`lg-gold${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe08a" /><stop offset="1" stopColor="#e0a528" /></linearGradient>
        <linearGradient id={`lg-pg${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#d8eef0" /></linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#lg-bg${u})`} />
      <circle cx="256" cy="256" r="196" fill="none" stroke={`url(#lg-gold${u})`} strokeWidth="10" />
      <path d="M256 214C222 190 160 188 118 204L118 330C160 314 222 316 256 340Z" fill={`url(#lg-pg${u})`} />
      <path d="M256 214C290 190 352 188 394 204L394 330C352 314 290 316 256 340Z" fill={`url(#lg-pg${u})`} />
      <path d="M256 214L256 340" stroke="#0f6f86" strokeWidth="5" />
      <g fill="none" stroke="#7fb9c2" strokeWidth="5" strokeLinecap="round" opacity=".8"><path d="M144 236Q190 228 232 246" /><path d="M144 262Q190 254 232 272" /><path d="M368 236Q322 228 280 246" /><path d="M368 262Q322 254 280 272" /></g>
      <path d="M104 340C160 322 222 324 256 350C290 324 352 322 408 340" fill="none" stroke={`url(#lg-gold${u})`} strokeWidth="12" strokeLinecap="round" />
      <path d="M256 98l17 36 40 5-29 27 8 39-36-20-36 20 8-39-29-27 40-5z" fill={`url(#lg-gold${u})`} />
    </svg>
  )
}
