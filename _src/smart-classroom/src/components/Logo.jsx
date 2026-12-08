// Drawn app mark (same design as the app icon): white book + white rounded-square selection mark on a cobalt blue tile. No emoji.
import { useId } from 'react'
export default function Logo({ size = 56, className = '' }) {
  const u = useId().replace(/:/g, '')
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" className={className} role="img" aria-label="الفصل الذكي">
      <defs>
        <linearGradient id={`lg-cb${u}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b82d6" /><stop offset=".55" stopColor="#1f6fc5" /><stop offset="1" stopColor="#124e8c" /></linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#lg-cb${u})`} />
      <rect x="82" y="82" width="348" height="348" rx="72" fill="none" stroke="#ffffff" strokeWidth="14" opacity=".95" />
      <path d="M256 218C224 196 166 194 126 208L126 326C166 312 224 314 256 336Z" fill="#ffffff" />
      <path d="M256 218C288 196 346 194 386 208L386 326C346 312 288 314 256 336Z" fill="#ffffff" />
      <path d="M256 218L256 336" stroke="#1f6fc5" strokeWidth="5" />
      <g fill="none" stroke="#bcd6f2" strokeWidth="5" strokeLinecap="round" opacity=".9"><path d="M146 238Q192 230 232 246" /><path d="M146 262Q192 254 232 270" /><path d="M366 238Q320 230 280 246" /><path d="M366 262Q320 254 280 270" /></g>
      <path d="M112 336C164 320 222 322 256 346C290 322 348 320 400 336" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round" />
      <path d="M256 116l15 31 34 4-25 23 7 34-31-17-31 17 7-34-25-23 34-4z" fill="#ffffff" />
    </svg>
  )
}
