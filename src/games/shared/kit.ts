/**
 * Shared building blocks for tutorial builders. A Kit is created once per build for the
 * learner's table; it knows the seats, their names and grammar, where each seat sits in 3D,
 * and the cameras that fit that table. Seat 0 is the learner; play passes to the left
 * (seat i → i+1) unless a game says otherwise.
 */
import type { L } from '../../i18n/types'
import type { CameraSpec, CardState, Highlight, SeatState, Snapshot, Vec3 } from '../../engine/types'
import { CAMERA, TABLE_Y, avatarPos, fan, local, pile, seatFrames, type SeatFrame } from '../../engine/layout'
import {
  SEAT_COLORS,
  people,
  scaleCamera,
  tableGeometry,
  type Person,
  type TableConfig,
  type TableGeometry,
} from '../../engine/table'

export type Lg = 'en' | 'hi'
/** Bilingual text from one function per language. */
export const bi = (f: (l: Lg) => string): L => ({ en: f('en'), hi: f('hi') })
export const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)

export const cardsCount = (n: number): L =>
  n === 1 ? { en: '1 card', hi: '1 पत्ता' } : { en: `${n} cards`, hi: `${n} पत्ते` }

export interface SeatOpts {
  turn?: number
  safe?: number[]
  out?: number[]
  winners?: number[]
  loser?: number
  badges?: Record<number, L>
  info?: Record<number, L>
  /** Show "n cards" under each seat from these hands. */
  counts?: unknown[][] | null
}

export interface Kit {
  n: number
  ps: Person[]
  frames: SeatFrame[]
  geo: TableGeometry
  dealer: number
  cam: { overview: CameraSpec; close: CameraSpec; low: CameraSpec; top: CameraSpec }
  /** Display name of a seat. */
  P: (i: number) => L
  who: (i: number) => Person
  FR: (i: number) => SeatFrame
  others: (...not: number[]) => number[]
  /** Seat to the left of i (who plays next clockwise). */
  left: (i: number, step?: number) => number
  /** One list per seat, empty except the seats given. */
  H: <T>(m: Record<number, T[]>) => T[][]
  /** Face-up everywhere except these seats. */
  upExcept: (...down: number[]) => boolean[]
  focus: (seatIdx: number[], k?: number) => CameraSpec
  seats: (o?: SeatOpts) => SeatState[]
  hands: (
    hands: string[][],
    opts?: { faceUp?: boolean | boolean[]; highlight?: Record<string, Highlight>; raised?: string[]; ahead?: number },
  ) => Record<string, CardState>
  slotPos: (hand: string[], seat: number, card: string, lift?: number) => Vec3
  snap: (cards: Record<string, CardState>, extra?: Partial<Snapshot>) => Snapshot
  /** A loose face-up pile in the middle. */
  centre: (ids: string[], at?: Vec3, spread?: number) => Record<string, CardState>
  /** Point in front of a seat, toward the centre. */
  spot: (seat: number, ahead?: number, side?: number, y?: number) => Vec3
}

export function createKit(cfg: TableConfig, opts: { dealer?: number; size?: number } = {}): Kit {
  const n = cfg.names.length
  const geo = tableGeometry(opts.size ?? n)
  // A bigger table than the seat count needs (e.g. room for a board): seats spread around its rim.
  const frames = n === (opts.size ?? n) ? geo.frames : seatFrames(n, geo.theme.size[0] / 2 - 1.3, geo.theme.size[1] / 2 - 1.05)
  const ps = people(cfg)
  const range_ = range(n)
  const z = geo.zoom
  const k: Kit = {
    n,
    ps,
    frames,
    geo,
    dealer: opts.dealer ?? n - 1,
    cam: {
      overview: geo.overview,
      close: scaleCamera(CAMERA.close, z),
      low: scaleCamera(CAMERA.low, z),
      top: scaleCamera(CAMERA.top, z),
    },
    P: (i) => ps[i].name,
    who: (i) => ps[i],
    FR: (i) => frames[i],
    others: (...not) => range_.filter((i) => !not.includes(i)),
    left: (i, step = 1) => (((i + step) % n) + n) % n,
    H: <T,>(m: Record<number, T[]>) => range_.map((i) => m[i] ?? []),
    upExcept: (...down) => range_.map((i) => !down.includes(i)),
    focus: (seatIdx, kk = 1) => {
      const pts = seatIdx.map((i) => local(frames[i], 0, 0.9))
      const x = pts.reduce((a, p) => a + p[0], 0) / pts.length
      const zz = pts.reduce((a, p) => a + p[2], 0) / pts.length
      const zoom = z * kk
      return { target: [x * 0.85, 0, zz * 0.85], pos: [x * 0.6, 4.7 * zoom, zz * 0.5 + 4.6 * zoom] }
    },
    seats: (o = {}) =>
      ps.map((p, i) => {
        const status: SeatState['status'] = o.winners?.includes(i)
          ? 'winner'
          : o.loser === i
            ? 'loser'
            : o.out?.includes(i)
              ? 'out'
              : o.turn === i
                ? 'turn'
                : o.safe?.includes(i)
                  ? 'safe'
                  : 'idle'
        return {
          name: p.you && p.name.en !== 'You' ? { en: `${p.name.en} (you)`, hi: `${p.name.hi} (आप)` } : p.name,
          color: SEAT_COLORS[i % SEAT_COLORS.length],
          pos: avatarPos(frames[i], 1.6),
          status,
          badge: o.badges?.[i],
          info: o.info?.[i] ?? (o.counts ? cardsCount(o.counts[i]?.length ?? 0) : undefined),
        }
      }),
    hands: (hands, o = {}) => {
      const out: Record<string, CardState> = {}
      hands.forEach((h, i) => {
        if (!h.length) return
        Object.assign(
          out,
          fan(h, frames[i], {
            ...geo.fan,
            faceUp: Array.isArray(o.faceUp) ? o.faceUp[i] : (o.faceUp ?? true),
            highlight: o.highlight,
            raised: o.raised,
            ahead: o.ahead,
          }),
        )
      })
      return out
    },
    slotPos: (hand, seat, card, lift = 0.35) => {
      const f = fan(hand, frames[seat], { ...geo.fan, faceUp: false })
      const p = f[card]?.pos ?? frames[seat].pos
      return [p[0], p[1] + lift, p[2]]
    },
    snap: (cards, extra = {}) => ({ camera: k.cam.overview, ...extra, cards }),
    centre: (ids, at = [0, 0, 0], spread = 0.5) => pile(ids, at, { spread }),
    spot: (seat, ahead = 0.9, side = 0, y = TABLE_Y) => local(frames[seat], side, ahead, y),
  }
  return k
}

/** "Next: Meera plays." style helpers, grammar-aware for the learner. */
export const says = {
  /** "You play" / "Meera plays"; Hindi uses the given verb stems. */
  verb: (p: Person, third: string, you: string): string => `${p.sub.en} ${p.v(third, you)}`,
}

/** Hindi dative: "आपको" / "मीरा को". */
export const ko = (p: Person): string => (p.you ? 'आपको' : `${p.name.hi} को`)

/** Join names: "you, Meera and Kabir". */
export function namesList(ps: L[]): L {
  if (ps.length === 0) return { en: '', hi: '' }
  if (ps.length === 1) return ps[0]
  const head = ps.slice(0, -1)
  const last = ps[ps.length - 1]
  return { en: `${head.map((p) => p.en).join(', ')} and ${last.en}`, hi: `${head.map((p) => p.hi).join(', ')} और ${last.hi}` }
}

/** Replace "आप से" with the natural "आपसे" in every step's Hindi text. */
export function tidyHindi<T extends { title: L; body: L; result?: L; why?: L; tip?: L }>(steps: T[]) {
  const t = (l?: L) => l && { en: l.en, hi: l.hi.replace(/आप से/g, 'आपसे').replace(/आप का /g, 'आपका ').replace(/आप की /g, 'आपकी ') }
  steps.forEach((s) => {
    s.title = t(s.title)!
    s.body = t(s.body)!
    s.result = t(s.result)
    s.why = t(s.why)
    s.tip = t(s.tip)
  })
  return steps
}
