/**
 * The learner's table: how many people are playing and what they are called.
 * Seat 0 is always the learner ("you"). Every tutorial builder receives a TableConfig and
 * must produce seats, demo games and narration for exactly that table.
 */
import type { L } from '../i18n/types'
import type { CameraSpec, TableTheme } from './types'
import { seatFrames, type SeatFrame } from './layout'

export interface TableConfig {
  /** Display names, seat 0 first. Seat 0 is the learner; an empty name there means "You". */
  names: (string | L)[]
}

export const MAX_SEATS = 12
export const MAX_NAME = 14

export const SEAT_COLORS = ['#ff4a1c', '#3d7bd9', '#e8b33d', '#8f5bd6', '#3fb37f', '#e0566f', '#2bb3b3', '#c7834a', '#d96bb0', '#6b7cff', '#9bc53d', '#f28c28']

/**
 * Seats with a fixed player. Abhishek made CARDVERSE and sits at every table, on the learner's
 * left — the player the learner draws from first. Nobody can rename this seat.
 */
export const FIXED_SEATS: Record<number, L> = { 1: { en: 'Abhishek', hi: 'अभिषेक' } }

/** Names suggested for the remaining seats, in order of the free seats after the fixed ones. */
export const SUGGESTED_NAMES: L[] = [
  { en: 'Meera', hi: 'मीरा' },
  { en: 'Kabir', hi: 'कबीर' },
  { en: 'Tara', hi: 'तारा' },
  { en: 'Rohan', hi: 'रोहन' },
  { en: 'Zoya', hi: 'ज़ोया' },
  { en: 'Dev', hi: 'देव' },
  { en: 'Isha', hi: 'ईशा' },
  { en: 'Arjun', hi: 'अर्जुन' },
  { en: 'Naina', hi: 'नैना' },
  { en: 'Vikram', hi: 'विक्रम' },
  { en: 'Anaya', hi: 'अनाया' },
]

/**
 * Bilingual grammar for one seat. English verbs and Hindi forms differ when the subject is
 * the learner ("You draw" / "आपने खींचा") versus anyone else ("Meera draws" / "मीरा ने खींचा").
 * All Hindi forms avoid gendered verb endings so any name works.
 */
export interface Person {
  seat: number
  you: boolean
  /** Name as displayed on the table (never "you"). */
  name: L
  /** Subject: "You" / "Meera"; Hindi "आप" / "मीरा". */
  sub: L
  /** Sentence-internal subject: "you" / "Meera". */
  subLower: L
  /** Object: "you" / "Meera"; Hindi "आप" / "मीरा". */
  obj: L
  /** Possessive: "your" / "Meera's"; Hindi "आपके" / "मीरा के". */
  pos: L
  /** Hindi ergative subject: "आपने" / "मीरा ने" (English same as sub). */
  ne: L
  /** Hindi "आपकी" / "मीरा की". */
  ki: L
  /** Hindi "आपका" / "मीरा का". */
  ka: L
  /** "are" / "is"; Hindi "हैं" / "है". */
  is: L
  /** English 3rd-person verb helper: v('draws','draw'). */
  v: (third: string, you: string) => string
}

/** A seat's name in both languages ('' when the learner left theirs blank). */
export function nameOf(names: TableConfig['names'], seat: number): L {
  const n = names[seat]
  if (n && typeof n === 'object') return n
  const raw = (n ?? '').trim().slice(0, MAX_NAME)
  if (raw) return { en: raw, hi: raw }
  return seat === 0 ? { en: '', hi: '' } : { en: `Player ${seat + 1}`, hi: `खिलाड़ी ${seat + 1}` }
}

export function person(names: TableConfig['names'], seat: number): Person {
  const raw = nameOf(names, seat)
  const you = seat === 0
  const name: L = raw.en ? raw : { en: 'You', hi: 'आप' }
  if (you) {
    return {
      seat,
      you,
      name,
      sub: { en: 'You', hi: 'आप' },
      subLower: { en: 'you', hi: 'आप' },
      obj: { en: 'you', hi: 'आप' },
      pos: { en: 'your', hi: 'आपके' },
      ne: { en: 'You', hi: 'आपने' },
      ki: { en: 'your', hi: 'आपकी' },
      ka: { en: 'your', hi: 'आपका' },
      is: { en: 'are', hi: 'हैं' },
      v: (_t, y) => y,
    }
  }
  return {
    seat,
    you,
    name,
    sub: name,
    subLower: name,
    obj: name,
    pos: { en: `${raw.en}’s`, hi: `${raw.hi} के` },
    ne: { en: raw.en, hi: `${raw.hi} ने` },
    ki: { en: `${raw.en}’s`, hi: `${raw.hi} की` },
    ka: { en: `${raw.en}’s`, hi: `${raw.hi} का` },
    is: { en: 'is', hi: 'है' },
    v: (t) => t,
  }
}

export const people = (cfg: TableConfig) => cfg.names.map((_, i) => person(cfg.names, i))

/** Join names naturally: "Meera, Kabir and Tara" / "मीरा, कबीर और तारा". */
export function listNames(ps: L[]): L {
  if (ps.length === 0) return { en: '', hi: '' }
  if (ps.length === 1) return ps[0]
  const head = ps.slice(0, -1)
  const last = ps[ps.length - 1]
  return {
    en: `${head.map((p) => p.en).join(', ')} and ${last.en}`,
    hi: `${head.map((p) => p.hi).join(', ')} और ${last.hi}`,
  }
}

export interface TableGeometry {
  frames: SeatFrame[]
  theme: Pick<TableTheme, 'size' | 'shape'>
  /** Multiplier for camera distances so bigger tables still fit. */
  zoom: number
  /** Card fan tuning for this many hands. */
  fan: { radius: number; maxSpread: number; perCard: number }
  overview: CameraSpec
}

/** Seat layout, table size and camera for n players. */
export function tableGeometry(n: number): TableGeometry {
  const big = n >= 7 ? 2 : n >= 5 ? 1 : 0
  const size: [number, number] = [[8.6, 6.4], [9.8, 7.2], [10.8, 8.0]][big] as [number, number]
  const rx = size[0] / 2 - 1.3
  const rz = size[1] / 2 - 1.05
  const zoom = [1, 1.13, 1.27][big]
  return {
    frames: seatFrames(n, rx, rz),
    theme: { size, shape: 'rect' },
    zoom,
    fan: [
      { radius: 1.1, maxSpread: 1.5, perCard: 0.13 },
      { radius: 0.95, maxSpread: 1.1, perCard: 0.12 },
      { radius: 0.85, maxSpread: 0.9, perCard: 0.11 },
    ][big],
    overview: { pos: [0, 7.6 * zoom, 6.6 * zoom], target: [0, 0, 0.35] },
  }
}

/** Scale a camera spec's offset from its target. */
export function scaleCamera(c: CameraSpec, k: number): CameraSpec {
  return {
    target: c.target,
    pos: [
      c.target[0] + (c.pos[0] - c.target[0]) * k,
      c.target[1] + (c.pos[1] - c.target[1]) * k,
      c.target[2] + (c.pos[2] - c.target[2]) * k,
    ],
  }
}
