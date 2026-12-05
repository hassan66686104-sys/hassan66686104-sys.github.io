const FWC = ['#fde047', '#f87171', '#60a5fa', '#34d399', '#f472b6', '#fb923c']
export default function Fireworks() {
  const bursts = [[22, 24, 0], [78, 20, 0.45], [50, 12, 0.9], [14, 62, 1.3], [86, 58, 1.7]]
  return (
    <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden" aria-hidden>
      {bursts.map(([x, y, d], b) => Array.from({ length: 14 }, (_, k) => {
        const a = (k / 14) * Math.PI * 2, r = 46 + (k % 3) * 14
        return <i key={b + '-' + k} className="fw-p" style={{ left: x + '%', top: y + '%', background: FWC[(b + k) % FWC.length], '--dx': Math.round(Math.cos(a) * r) + 'px', '--dy': Math.round(Math.sin(a) * r) + 'px', animationDelay: d + 's' }} />
      }))}
    </div>
  )
}
