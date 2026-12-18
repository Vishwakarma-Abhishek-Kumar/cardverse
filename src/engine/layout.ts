/**
 * Reusable layout helpers for building snapshots. Every game's tutorial builder composes
 * these instead of computing raw coordinates.
 *
 * World: Y is up, the table top is y = 0, the south seat (the learner's view) sits at +Z.
 * Seats are numbered clockwise when viewed from above: 0 south, then west, north, east...
 */
import type { CameraSpec, CardState, Highlight, L, Snapshot, Vec3 } from './typesReexport'

export const CARD_W = 0.63
export const CARD_H = 0.88
export const CARD_T = 0.006
export const TABLE_Y = 0.004

export interface SeatFrame {
  index: number
  /** Point on the table in front of the seat where the hand rests. */
  pos: Vec3
  /** Card yaw so a card's top points toward the table centre from this seat. */
  yaw: number
  /** Unit vector toward the table centre. */
  forward: [number, number]
  /** Unit vector to the seat owner's right. */
  right: [number, number]
}

/** Seat frames on an ellipse. rx/rz are the hand radii. */
export function seatFrames(n: number, rx = 3.1, rz = 2.2): SeatFrame[] {
  return Array.from({ length: n }, (_, i) => {
    const phi = (-i * 2 * Math.PI) / n
    const s = Math.sin(phi)
    const c = Math.cos(phi)
    return {
      index: i,
      pos: [s * rx, 0, c * rz],
      yaw: phi,
      forward: [-s, -c],
      right: [c, -s],
    }
  })
}

/** Point relative to a seat frame: `side` along the owner's right, `ahead` toward the centre. */
export function local(frame: SeatFrame, side: number, ahead: number, y = 0): Vec3 {
  return [
    frame.pos[0] + frame.right[0] * side + frame.forward[0] * ahead,
    y,
    frame.pos[2] + frame.right[1] * side + frame.forward[1] * ahead,
  ]
}

/** Avatar position behind a seat. */
export function avatarPos(frame: SeatFrame, back = 1.35): Vec3 {
  return local(frame, 0, -back, 0)
}

export interface FanOptions {
  faceUp?: boolean
  /** Total fan angle cap in radians. */
  maxSpread?: number
  /** Per-card angle in radians. */
  perCard?: number
  radius?: number
  highlight?: Record<string, Highlight | undefined>
  /** Cards pushed out of the fan toward the centre (e.g. "selected"). */
  raised?: string[]
  side?: number
  ahead?: number
}

/** A hand fanned flat on the table in front of a seat. */
export function fan(ids: string[], frame: SeatFrame, opts: FanOptions = {}): Record<string, CardState> {
  const n = ids.length
  const per = Math.min(opts.perCard ?? 0.13, (opts.maxSpread ?? 1.5) / Math.max(1, n - 1))
  const r = opts.radius ?? 1.1
  const out: Record<string, CardState> = {}
  ids.forEach((id, i) => {
    const a = (i - (n - 1) / 2) * per
    const raised = opts.raised?.includes(id) ? 0.28 : 0
    const side = (opts.side ?? 0) + Math.sin(a) * (r + raised)
    const ahead = (opts.ahead ?? 0) + Math.cos(a) * (r + raised) - r
    out[id] = {
      pos: local(frame, side, ahead, TABLE_Y + 0.004 * i + (raised ? 0.06 : 0)),
      yaw: frame.yaw - a,
      faceUp: opts.faceUp ?? true,
      highlight: opts.highlight?.[id],
    }
  })
  return out
}

/** A neat stack (deck / pile). Index 0 is the bottom card. */
export function stack(
  ids: string[],
  pos: Vec3,
  opts: { yaw?: number; faceUp?: boolean; gap?: number; jitter?: number } = {},
): Record<string, CardState> {
  const out: Record<string, CardState> = {}
  ids.forEach((id, i) => {
    const j = opts.jitter ?? 0
    out[id] = {
      pos: [
        pos[0] + (j ? (hash(id, 1) - 0.5) * j : 0),
        pos[1] + TABLE_Y + i * (opts.gap ?? CARD_T * 0.9),
        pos[2] + (j ? (hash(id, 2) - 0.5) * j : 0),
      ],
      yaw: (opts.yaw ?? 0) + (j ? (hash(id, 3) - 0.5) * j * 1.6 : 0),
      faceUp: opts.faceUp ?? false,
    }
  })
  return out
}

/** Cards in a straight row, centred on `center`, along the direction given by yaw. */
export function row(
  ids: string[],
  center: Vec3,
  opts: { yaw?: number; spacing?: number; faceUp?: boolean; y?: number } = {},
): Record<string, CardState> {
  const yaw = opts.yaw ?? 0
  const sp = opts.spacing ?? CARD_W + 0.08
  const dx = Math.cos(yaw)
  const dz = -Math.sin(yaw)
  const out: Record<string, CardState> = {}
  ids.forEach((id, i) => {
    const o = (i - (ids.length - 1) / 2) * sp
    out[id] = {
      pos: [center[0] + dx * o, (opts.y ?? 0) + center[1] + TABLE_Y + i * 0.0015, center[2] + dz * o],
      yaw,
      faceUp: opts.faceUp ?? true,
    }
  })
  return out
}

/** Hide cards (keeps them parked at `pos` so they can re-appear from there). */
export function hidden(ids: string[], pos: Vec3 = [0, -0.5, 0]): Record<string, CardState> {
  const out: Record<string, CardState> = {}
  ids.forEach((id) => (out[id] = { pos, yaw: 0, faceUp: false, hidden: true }))
  return out
}

/** Add increasing delays in the given order. */
export function stagger(
  cards: Record<string, CardState>,
  order: string[],
  step: number,
  extra: Partial<CardState> = {},
  start = 0,
): Record<string, CardState> {
  const out = { ...cards }
  order.forEach((id, i) => {
    if (out[id]) out[id] = { ...out[id], ...extra, delay: start + i * step }
  })
  return out
}

/** Apply props to a subset of cards. */
export function patch(
  cards: Record<string, CardState>,
  ids: string[],
  p: Partial<CardState> | ((c: CardState, i: number) => Partial<CardState>),
): Record<string, CardState> {
  const out = { ...cards }
  ids.forEach((id, i) => {
    if (out[id]) out[id] = { ...out[id], ...(typeof p === 'function' ? p(out[id], i) : p) }
  })
  return out
}

export function highlight(cards: Record<string, CardState>, ids: string[], h: Highlight) {
  return patch(cards, ids, { highlight: h })
}

export function label(cards: Record<string, CardState>, id: string, text: L, tone: CardState['labelTone'] = 'gold') {
  return patch(cards, [id], { label: text, labelTone: tone })
}

/** Deterministic pseudo-random number in [0,1) from a string. */
export function hash(s: string, salt = 0): number {
  let h = 2166136261 ^ salt
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

/** Messy discard pile: each card gets a stable random offset/rotation. */
export function pile(ids: string[], center: Vec3, opts: { faceUp?: boolean; spread?: number } = {}) {
  const out: Record<string, CardState> = {}
  const spread = opts.spread ?? 0.35
  ids.forEach((id, i) => {
    out[id] = {
      pos: [
        center[0] + (hash(id, 7) - 0.5) * spread,
        center[1] + TABLE_Y + i * CARD_T * 0.9,
        center[2] + (hash(id, 8) - 0.5) * spread,
      ],
      yaw: (hash(id, 9) - 0.5) * 1.4,
      faceUp: opts.faceUp ?? true,
    }
  })
  return out
}

export const CAMERA = {
  overview: { pos: [0, 7.6, 6.6], target: [0, 0, 0.35] } as CameraSpec,
  top: { pos: [0, 9.2, 2.2], target: [0, 0, 0.1] } as CameraSpec,
  close: { pos: [0, 4.6, 4.2], target: [0, 0, 0.3] } as CameraSpec,
  low: { pos: [0, 4.6, 7.6], target: [0, 0, -0.2] } as CameraSpec,
}

/** Camera looking at a seat from behind-and-above the table centre. */
export function cameraOnSeat(frame: SeatFrame, dist = 4.2, height = 4.4): CameraSpec {
  const t = local(frame, 0, 0.2)
  return {
    pos: [t[0] + frame.forward[0] * dist * 0.9, height, t[2] + frame.forward[1] * dist * 0.9],
    target: [t[0], 0, t[2]],
  }
}

/** Seconds until every animation in a snapshot finishes (used for auto-play timing). */
export function animationLength(s: Snapshot): number {
  let max = 0
  for (const c of Object.values(s.cards)) {
    let t = c.delay ?? 0
    for (const w of c.via ?? []) t += (w.duration ?? 0.5) + (w.wait ?? 0)
    t += c.duration ?? 0.6
    if (t > max) max = t
  }
  for (const o of Object.values(s.objects ?? {})) {
    const t = (o.delay ?? 0) + (o.duration ?? 0.6)
    if (t > max) max = t
  }
  return max
}

/** Merge several card maps; later maps win. */
export function merge(...maps: Record<string, CardState>[]): Record<string, CardState> {
  return Object.assign({}, ...maps)
}
