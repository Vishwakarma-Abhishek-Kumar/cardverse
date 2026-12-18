/**
 * Shedding-game rules for the three colour-card games: Classic, Flip and No Mercy.
 * Pure and seeded: the same config always produces the same game, which the tutorial narrates.
 */
import { rng, shuffle } from '../shared/standard'

export type Variant = 'classic' | 'flip' | 'nomercy'
export type Side = 'L' | 'D'

export interface Face {
  color: string // 'red' | … | 'wild'
  value: string // '0'…'9', 'skip', 'reverse', 'draw2', 'wild', 'wild4', …
}

export interface UCard {
  id: string
  light: Face
  /** Flip only: the dark side of the same card. */
  dark?: Face
}

export const COLORS: Record<Side, string[]> = {
  L: ['red', 'yellow', 'green', 'blue'],
  D: ['pink', 'teal', 'orange', 'purple'],
}

// ---------------------------------------------------------------- decks

function build(variant: Variant, rand: () => number): UCard[] {
  const out: UCard[] = []
  let k = 0
  const add = (f: Face, copies: number) => {
    for (let i = 0; i < copies; i++) out.push({ id: `u${k++}`, light: f })
  }
  if (variant === 'classic') {
    for (const c of COLORS.L) {
      add({ color: c, value: '0' }, 1)
      for (let v = 1; v <= 9; v++) add({ color: c, value: String(v) }, 2)
      for (const v of ['skip', 'reverse', 'draw2']) add({ color: c, value: v }, 2)
    }
    add({ color: 'wild', value: 'wild' }, 4)
    add({ color: 'wild', value: 'wild4' }, 4)
    return out
  }
  if (variant === 'nomercy') {
    for (const c of COLORS.L) {
      for (let v = 0; v <= 9; v++) add({ color: c, value: String(v) }, 2)
      add({ color: c, value: 'skip' }, 3)
      add({ color: c, value: 'skipall' }, 2)
      add({ color: c, value: 'reverse' }, 4)
      add({ color: c, value: 'draw2' }, 2)
      add({ color: c, value: 'draw4' }, 2)
      add({ color: c, value: 'discardall' }, 3)
    }
    add({ color: 'wild', value: 'wildrev4' }, 8)
    add({ color: 'wild', value: 'wild6' }, 4)
    add({ color: 'wild', value: 'wild10' }, 4)
    add({ color: 'wild', value: 'roulette' }, 8)
    return out
  }
  // Flip: every card has a light and a dark side, paired at random.
  const light: Face[] = []
  const dark: Face[] = []
  for (const c of COLORS.L) {
    for (let v = 1; v <= 9; v++) light.push({ color: c, value: String(v) }, { color: c, value: String(v) })
    for (const v of ['draw1', 'reverse', 'skip', 'flip']) light.push({ color: c, value: v }, { color: c, value: v })
  }
  for (let i = 0; i < 4; i++) light.push({ color: 'wild', value: 'wild' }, { color: 'wild', value: 'wild2' })
  for (const c of COLORS.D) {
    for (let v = 1; v <= 9; v++) dark.push({ color: c, value: String(v) }, { color: c, value: String(v) })
    for (const v of ['draw5', 'reverse', 'skipall', 'flip']) dark.push({ color: c, value: v }, { color: c, value: v })
  }
  for (let i = 0; i < 4; i++) dark.push({ color: 'wild', value: 'wild' }, { color: 'wild', value: 'wildcolor' })
  const darkShuffled = shuffle(dark, rand)
  return light.map((f, i) => ({ id: `u${i}`, light: f, dark: darkShuffled[i] }))
}

/** Texture keys for a card: front (what a face-up card shows) and back. */
export function faceKeys(variant: Variant, c: UCard): { face: string; back: string } {
  if (variant === 'flip') return { face: `F:L:${c.light.color}:${c.light.value}`, back: `F:D:${c.dark!.color}:${c.dark!.value}` }
  if (variant === 'nomercy') return { face: `N:${c.light.color}:${c.light.value}`, back: 'NBACK' }
  return { face: `C:${c.light.color}:${c.light.value}`, back: 'CBACK' }
}

// ---------------------------------------------------------------- simulation

export interface UnoConfig {
  variant: Variant
  players: number
  seed: number
  /** Cards dealt to each player. */
  hand?: number
}

export interface UnoTurn {
  number: number
  player: number
  /** Card played (null = could not play). */
  played: string | null
  /** Cards this player drew during the turn, in order. */
  drew: string[]
  /** Colour named with a wild. */
  chose?: string
  /** A draw penalty that hit another player, and the cards they took. */
  penalty?: { seat: number; cards: string[] }
  /** No Mercy: the stack grew instead of being paid. */
  stacked?: number
  skipped?: number[]
  reversed?: boolean
  flipped?: boolean
  discarded?: string[]
  swapped?: number
  rotated?: boolean
  knockedOut?: number[]
  uno?: boolean
  /** Everyone was skipped: this player goes again. */
  again?: boolean
  winner?: boolean
  side: Side
  direction: 1 | -1
  colorAfter: string
  handsAfter: string[][]
  drawAfter: string[]
  discardAfter: string[]
  out: number[]
  next: number | null
}

export interface UnoGame {
  config: UnoConfig
  cards: Record<string, UCard>
  dealt: string[][]
  drawStart: string[]
  starter: string
  startColor: string
  turns: UnoTurn[]
  winner: number
}

const DRAW: Record<string, number> = { draw1: 1, draw2: 2, draw4: 4, draw5: 5, wild2: 2, wild4: 4, wildrev4: 4, wild6: 6, wild10: 10 }
export const drawValue = (v: string) => DRAW[v] ?? 0

export function simulate(cfg: UnoConfig): UnoGame {
  const rand = rng(cfg.seed)
  const deck = build(cfg.variant, rand)
  const cards = Object.fromEntries(deck.map((c) => [c.id, c]))
  let draw = shuffle(deck.map((c) => c.id), rand)
  const n = cfg.players
  const handSize = cfg.hand ?? 7
  const hands: string[][] = Array.from({ length: n }, () => [])
  for (let r = 0; r < handSize; r++) for (let p = 0; p < n; p++) hands[p].push(draw.shift()!)
  const dealt = hands.map((h) => [...h])

  let side: Side = 'L'
  const face = (id: string): Face => (side === 'L' ? cards[id].light : cards[id].dark!)
  // Start with a number card so the first turn is plain.
  const si = draw.findIndex((id) => /^\d$/.test(face(id).value))
  const starter = draw.splice(si, 1)[0]
  const drawStart = [...draw]
  let discard = [starter]
  let color = face(starter).color
  const startColor = color
  let dir: 1 | -1 = 1
  let pending = 0
  const out: number[] = []
  const turns: UnoTurn[] = []
  const active = () => hands.map((_, i) => i).filter((i) => !out.includes(i))
  const step = (from: number, k = 1) => {
    let p = from
    for (let s = 0; s < k; s++) {
      do p = (((p + dir) % n) + n) % n
      while (out.includes(p))
    }
    return p
  }
  const takeOne = () => {
    if (!draw.length) {
      const top = discard.pop()!
      draw = shuffle(discard, rand)
      discard = [top]
    }
    return draw.shift()
  }
  const favourite = (seat: number) => {
    const counts = new Map<string, number>()
    hands[seat].forEach((id) => {
      const c = face(id).color
      if (c !== 'wild') counts.set(c, (counts.get(c) ?? 0) + 1)
    })
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? COLORS[side][Math.floor(rand() * 4)]
  }
  const playable = (id: string) => {
    const f = face(id)
    const top = face(discard[discard.length - 1])
    if (pending > 0) return drawValue(f.value) >= pendingFloor
    return f.color === 'wild' || f.color === color || (top.color !== 'wild' && f.value === top.value)
  }
  let pendingFloor = 0
  const pick = (seat: number) => {
    const ok = hands[seat].filter(playable)
    if (!ok.length) return null
    const score = (id: string) => {
      const f = face(id)
      if (f.color === 'wild') return 0
      if (!/^\d$/.test(f.value)) return f.color === color ? 3 : 2
      return f.color === color ? 2.5 : 1
    }
    return ok.sort((a, b) => score(b) - score(a))[0]
  }

  let current = 0
  let winner = -1
  while (winner < 0 && turns.length < 400) {
    const t: Partial<UnoTurn> = { number: turns.length + 1, player: current, played: null, drew: [] }
    const me = current
    // No Mercy: a draw stack is waiting.
    if (pending > 0 && cfg.variant === 'nomercy') {
      const stackCard = pick(me)
      if (!stackCard) {
        const got: string[] = []
        for (let i = 0; i < pending; i++) {
          const c = takeOne()
          if (c) got.push(c)
        }
        hands[me].push(...got)
        t.drew = got
        t.penalty = { seat: me, cards: got }
        pending = 0
        pendingFloor = 0
        finish(t, step(me))
        continue
      }
    }
    let card = pick(me)
    if (!card) {
      // Classic / Flip: draw one, play it if you can. No Mercy: draw until you can.
      do {
        const c = takeOne()
        if (!c) break
        hands[me].push(c)
        t.drew!.push(c)
        if (playable(c)) card = c
      } while (!card && cfg.variant === 'nomercy')
    }
    let next = step(me)
    if (card) {
      hands[me] = hands[me].filter((id) => id !== card)
      discard.push(card)
      t.played = card
      const f = face(card)
      color = f.color === 'wild' ? favourite(me) : f.color
      if (f.color === 'wild') t.chose = color
      const v = f.value
      const dv = drawValue(v)
      if (v === 'reverse' || v === 'wildrev4') {
        dir = (dir * -1) as 1 | -1
        t.reversed = true
        next = active().length === 2 && v === 'reverse' ? me : step(me)
        if (active().length === 2 && v === 'reverse') t.skipped = [step(me)]
      }
      if (v === 'skip') {
        t.skipped = [step(me)]
        next = step(me, 2)
      }
      if (v === 'skipall') {
        t.skipped = active().filter((p) => p !== me)
        t.again = true
        next = me
      }
      if (v === 'flip') {
        side = side === 'L' ? 'D' : 'L'
        t.flipped = true
        const top = face(card)
        color = top.color === 'wild' ? favourite(me) : top.color
        if (top.color === 'wild') t.chose = color
        // The draw pile turns over too, so its order reverses.
        draw = [...draw].reverse()
      }
      if (v === 'discardall') {
        const same = hands[me].filter((id) => face(id).color === f.color)
        hands[me] = hands[me].filter((id) => !same.includes(id))
        discard.push(...same)
        t.discarded = same
      }
      if (dv > 0) {
        if (cfg.variant === 'nomercy') {
          pending += dv
          pendingFloor = dv
          t.stacked = pending
          next = step(me)
        } else {
          const victim = step(me)
          const got: string[] = []
          for (let i = 0; i < dv; i++) {
            const c = takeOne()
            if (c) got.push(c)
          }
          hands[victim].push(...got)
          t.penalty = { seat: victim, cards: got }
          t.skipped = [victim]
          next = step(me, 2)
        }
      }
      if (v === 'wildcolor' || v === 'roulette') {
        // The next player turns cards over until the named colour appears, and keeps them all.
        const victim = step(me)
        const want = v === 'roulette' ? favourite(victim) : color
        if (v === 'roulette') {
          color = want
          t.chose = want
        }
        const got: string[] = []
        for (let guard = 0; guard < 40; guard++) {
          const c = takeOne()
          if (!c) break
          got.push(c)
          if (face(c).color === want) break
        }
        hands[victim].push(...got)
        t.penalty = { seat: victim, cards: got }
        t.skipped = [victim]
        next = step(me, 2)
      }
      if (cfg.variant === 'nomercy' && v === '7' && hands[me].length > 0) {
        const target = active()
          .filter((p) => p !== me)
          .sort((a, b) => hands[a].length - hands[b].length)[0]
        ;[hands[me], hands[target]] = [hands[target], hands[me]]
        t.swapped = target
      }
      if (cfg.variant === 'nomercy' && v === '0') {
        const seats = active()
        const before = seats.map((p) => hands[p])
        seats.forEach((_p, i) => (hands[(seats[(i + (dir === 1 ? 1 : seats.length - 1)) % seats.length])] = before[i]))
        t.rotated = true
      }
      if (hands[me].length === 1) t.uno = true
      if (hands[me].length === 0) {
        winner = me
        t.winner = true
      }
    }
    // No Mercy: anyone holding 25 or more cards is knocked out.
    if (cfg.variant === 'nomercy') {
      const ko = active().filter((p) => hands[p].length >= 25)
      if (ko.length) {
        ko.forEach((p) => {
          out.push(p)
          draw.push(...hands[p])
          hands[p] = []
        })
        t.knockedOut = ko
        if (active().length === 1) {
          winner = active()[0]
        }
        if (ko.includes(next)) next = step(next)
      }
    }
    finish(t, winner >= 0 ? null : next)
  }

  function finish(t: Partial<UnoTurn>, next: number | null) {
    turns.push({
      ...(t as UnoTurn),
      side,
      direction: dir,
      colorAfter: color,
      handsAfter: hands.map((h) => [...h]),
      drawAfter: [...draw],
      discardAfter: [...discard],
      out: [...out],
      next,
    })
    if (next !== null) current = next
  }

  return { config: cfg, cards, dealt, drawStart, starter, startColor, turns, winner }
}
