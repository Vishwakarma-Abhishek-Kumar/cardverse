import type { TutorialDefinition, TutorialStep } from '../../engine/types'
import { getFaceDataUrl } from '../../three/cardTextures'
import { useT } from '../../i18n/useT'

/**
 * Graceful fallback for devices without WebGL: the same snapshot drawn top-down with DOM
 * elements. Every step, card and explanation stays available.
 */
export function Fallback2D({ def, step }: { def: TutorialDefinition; step: TutorialStep }) {
  const { t } = useT()
  const [w, d] = def.table.size
  const W = w + 2.4
  const D = d + 2.4
  const toPct = (x: number, z: number) => ({ left: `${((x + W / 2) / W) * 100}%`, top: `${((z + D / 2) / D) * 100}%` })
  const cards = def.cards.filter((c) => step.snapshot.cards[c.id] && !step.snapshot.cards[c.id].hidden)

  return (
    <div className="relative h-full w-full overflow-hidden bg-night">
      <div
        className="absolute rounded-[40px] border-[10px] border-[#2a1d16]"
        style={{ left: `${(1.2 / W) * 100}%`, right: `${(1.2 / W) * 100}%`, top: `${(1.2 / D) * 100}%`, bottom: `${(1.2 / D) * 100}%`, background: def.table.felt }}
      />
      {cards.map((c) => {
        const s = step.snapshot.cards[c.id]
        const ring = s.highlight ? (s.highlight === 'danger' || s.highlight === 'red' ? '#ff4a1c' : s.highlight === 'green' ? '#5fd39a' : '#ff7a52') : null
        return (
          <img
            key={c.id}
            src={getFaceDataUrl(s.faceUp ? c.face : (c.back ?? 'BACK'))}
            alt={c.name ? t(c.name) : c.id}
            className="absolute w-[5.5%] min-w-6 rounded-[3px] transition-all duration-500"
            style={{
              ...toPct(s.pos[0], s.pos[2]),
              transform: `translate(-50%,-50%) rotate(${(-s.yaw * 180) / Math.PI}deg) scale(${s.scale ?? 1})`,
              zIndex: Math.round(s.pos[1] * 1000) + 10,
              boxShadow: ring ? `0 0 0 2px ${ring}, 0 0 12px ${ring}` : '0 2px 6px rgba(0,0,0,.6)',
            }}
          />
        )
      })}
      {step.snapshot.seats?.map((seat, i) => (
        <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2" style={toPct(seat.pos[0] * 0.86, seat.pos[2] * 0.86)}>
          <div className={`cv-seat ${seat.status === 'turn' ? 'cv-seat-turn' : seat.status === 'loser' ? 'cv-seat-loser' : seat.status === 'safe' ? 'cv-seat-safe' : ''}`}>
            <span className="cv-seat-name">{t(seat.name)}</span>
            {seat.badge && <span className="cv-seat-badge">{t(seat.badge)}</span>}
            {seat.info && <span className="cv-seat-info">{t(seat.info)}</span>}
          </div>
        </div>
      ))}
      <p className="absolute inset-x-3 bottom-3 rounded-xl border border-white/20 bg-white/[0.04] p-2 text-center text-xs text-ink">{t('noWebgl')}</p>
    </div>
  )
}
