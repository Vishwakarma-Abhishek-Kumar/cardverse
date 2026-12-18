/**
 * Festive backdrop for the opening screen, all CSS/SVG so it costs almost nothing: a warm maroon
 * base, a diya glow, a rangoli turning slowly on the "floor" and a few
 * rising sparks. Purely decorative (aria-hidden); every animation stops in reduced motion.
 */
const MARIGOLD = '#ffb02e'
const SAFFRON = '#ff7a1a'
const HOT = '#ff4a1c'
const IVORY = '#f2ede4'
const ROSE = '#e0457b'

/** A ring of petals: n teardrops pointing outward at radius r. */
function Petals({ n, r, len, w, color, offset = 0, fill = false }: { n: number; r: number; len: number; w: number; color: string; offset?: number; fill?: boolean }) {
  const d = `M 0 ${-r} C ${w} ${-r - len * 0.35}, ${w * 0.6} ${-r - len * 0.85}, 0 ${-r - len} C ${-w * 0.6} ${-r - len * 0.85}, ${-w} ${-r - len * 0.35}, 0 ${-r} Z`
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={d} transform={`rotate(${offset + (360 / n) * i})`} fill={fill ? color : 'none'} fillOpacity={fill ? 0.55 : 0} stroke={color} strokeWidth={1.6} />
      ))}
    </g>
  )
}

function Dots({ n, r, size, color }: { n: number; r: number; size: number; color: string }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r={size} fill={color} />
      })}
    </g>
  )
}

export function Rangoli() {
  return (
    <svg viewBox="-400 -400 800 800" className="h-full w-full">
      <g className="cv-spin-slow">
        <circle r={22} fill={MARIGOLD} fillOpacity={0.8} />
        <Petals n={8} r={24} len={46} w={20} color={HOT} fill />
        <Dots n={16} r={84} size={4} color={IVORY} />
        <circle r={100} fill="none" stroke={MARIGOLD} strokeWidth={1.6} />
        <Petals n={16} r={104} len={56} w={18} color={MARIGOLD} />
        <Petals n={16} r={110} len={34} w={9} color={ROSE} offset={11.25} fill />
        <circle r={176} fill="none" stroke={IVORY} strokeWidth={1.2} strokeDasharray="2 8" />
        <Petals n={24} r={182} len={62} w={16} color={SAFFRON} />
        <Dots n={48} r={262} size={3.2} color={MARIGOLD} />
        <circle r={278} fill="none" stroke={HOT} strokeWidth={1.4} />
        <Petals n={32} r={284} len={70} w={14} color={IVORY} offset={5.6} />
        <Petals n={32} r={286} len={40} w={8} color={MARIGOLD} fill />
        <Dots n={64} r={372} size={2.6} color={SAFFRON} />
      </g>
    </svg>
  )
}

/** A few warm sparks rising from the diya glow. */
export function Sparks({ count = 14 }: { count?: number }) {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 61) % 100
        const delay = (i * 1.7) % 9
        const dur = 9 + ((i * 3) % 7)
        const size = 2 + (i % 3)
        return (
          <span
            key={i}
            className="cv-spark absolute bottom-0 rounded-full"
            style={{ left: `${left}%`, width: size, height: size, background: i % 2 ? MARIGOLD : SAFFRON, boxShadow: `0 0 ${size * 4}px ${MARIGOLD}`, animationDelay: `${delay}s`, animationDuration: `${dur}s` }}
          />
        )
      })}
    </div>
  )
}

/** Everything behind the 3D canvas on the opening screen. */
export function FestiveBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {/* maroon base, fading into the site's black at the bottom edge */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 30%, #5a1424 0%, #3a0c18 45%, #1e070d 78%, #0b0a0d 100%)' }} />
      {/* rangoli on the floor, half below the fold */}
      <div className="absolute left-1/2 top-[64%] aspect-square w-[150vmin] -translate-x-1/2 opacity-[0.22] sm:top-[58%] sm:w-[120vmin]">
        <Rangoli />
      </div>
      {/* diya glow behind the fan and from below */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(48% 38% at 50% 34%, rgba(255,165,49,0.22), transparent 70%)' }} />
      <div className="absolute inset-x-0 bottom-0 h-[55%]" style={{ background: 'radial-gradient(60% 70% at 50% 100%, rgba(255,122,26,0.22), transparent 70%)' }} />
      <Sparks />
      <div className="absolute inset-x-0 bottom-0 h-24" style={{ background: 'linear-gradient(transparent, #0b0a0d)' }} />
    </div>
  )
}
