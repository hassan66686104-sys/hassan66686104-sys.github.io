/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Cairo", "IBM Plex Sans Arabic"', 'Tajawal', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { 50:'#eef5f9',100:'#d5e6ef',200:'#aecfe0',300:'#7cadc9',400:'#4a8cb0',500:'#0f6f86',600:'#0d5a73',700:'#0b4767',800:'#0a3a5c',900:'#0a2f4d' },
      },
      boxShadow: { card: '0 1px 2px rgba(15,23,42,.06), 0 4px 14px rgba(15,23,42,.06)' },
    },
  },
  plugins: [],
}
