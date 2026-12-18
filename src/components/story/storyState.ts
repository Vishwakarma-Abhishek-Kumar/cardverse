import type { GameMeta } from '../../data/games'

/**
 * Shared, non-React state for the scroll story. The page writes scroll progress and pointer
 * position every frame; the 3D scene reads them in useFrame. Keeping this outside React means
 * scrolling never triggers a re-render.
 */
export const story = {
  /** Raw scroll progress through the hero, 0..1. */
  target: 0,
  /** Smoothed progress the scene actually animates to. */
  value: 0,
  /** Pointer in normalised device coordinates (-1..1). */
  px: 0,
  py: 0,
  /** Deck under the pointer or keyboard focus, or -1. */
  hover: -1,
  /** Deck the camera is diving into after a click, or -1. */
  dive: -1,
  reduced: false,
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** Maps x from [a, b] to [0, 1], clamped. */
export const span = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** Scroll beats of the hero, as fractions of its scroll length. */
export const BEATS = {
  shuffle: [0.03, 0.27] as const,
  cascade: [0.3, 0.6] as const,
  decks: [0.64, 0.92] as const,
}

/** The card a game's deck shows on top. */
export function signatureFace(g: GameMeta) {
  const p = g.preview
  if (p.kind === 'board') return 'S-J'
  return p.faces[0]
}
