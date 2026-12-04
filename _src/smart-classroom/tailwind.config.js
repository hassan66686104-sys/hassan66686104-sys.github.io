/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"Cairo", "IBM Plex Sans Arabic"', 'Tajawal', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { 50:'#eef7f6',100:'#d5ecea',200:'#aed9d5',300:'#7cbfb9',400:'#4fa29b',500:'#348780',600:'#286c67',700:'#235754',800:'#1f4745',900:'#1c3c3a' },
      },
      boxShadow: { card: '0 1px 2px rgba(15,23,42,.06), 0 4px 14px rgba(15,23,42,.06)' },
    },
  },
  plugins: [],
}
