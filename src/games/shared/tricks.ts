/**
 * Trick-taking basics shared by Judgement and Mendi: follow-suit legality, the trick winner,
 * a small heuristic player, and where trick cards sit on the 3D table.
 */
import type { CardState, Vec3 } from '../../engine/types'
import { TABLE_Y, stack } from '../../engine/layout'
import type { Kit } from './kit'
import { highValue, rankOf, suitOf, type CardCode, type Suit } from './standard'

export interface Play {
  seat: number
  card: CardCode
}

export const value = (c: CardCode) => highValue(rankOf(c))
const byValue = (a: CardCode, b: CardCode) => value(a) - value(b)

/** Index (into plays) of the card that wins the trick. */
export function trickWinner(plays: Play[], trump: Suit | null): number {
  const led = suitOf(plays[0].card)
  let best = 0
  plays.forEach((p, i) => {
    const b = plays[best].card
    const s = suitOf(p.card)
    const bs = suitOf(b)
    if (trump && s === trump && bs !== trump) best = i
    else if (s === bs && value(p.card) > value(b) && (s === led || s === trump)) best = i
  })
  return best
}

export function legal(hand: CardCode[], led: Suit | null): CardCode[] {
  if (!led) return hand
  const follow = hand.filter((c) => suitOf(c) === led)
  return follow.length ? follow : hand
}

/** Sort a hand by suit then rank, so fans read nicely. */
export function sortHand(hand: CardCode[], trump: Suit | null = null): CardCode[] {
  const order: Suit[] = ['S', 'H', 'C', 'D']
  const rank = (s: Suit) => (s === trump ? -1 : order.indexOf(s))
  return [...hand].sort((a, b) => rank(suitOf(a)) - rank(suitOf(b)) || value(b) - value(a))
}

export interface ChooseOpts {
  /** true: try to take the trick; false: try to lose it. */
  want: boolean
  trump: Suit | null
  /** Seats on the same team as the player (Mendi). */
  partner?: (seat: number) => boolean
  /** Cards to keep away from opponents and give to partners (Mendi's tens). */
  precious?: (c: CardCode) => boolean
  /** Cut-hukum: when void and no trump is set yet, the card played names trump. */
  cutHukum?: boolean
}

/** A simple, readable player: wins cheaply when it wants tricks, ducks when it does not. */
export function choose(hand: CardCode[], plays: Play[], seat: number, o: ChooseOpts): CardCode {
  const led = plays.length ? suitOf(plays[0].card) : null
  const ok = legal(hand, led).sort(byValue)
  const precious = o.precious ?? (() => false)
  if (!plays.length) {
    if (!o.want) return ok[0]
    // Lead the highest card of the longest side suit.
    const suits = new Map<Suit, CardCode[]>()
    ok.forEach((c) => suits.set(suitOf(c), [...(suits.get(suitOf(c)) ?? []), c]))
    const side = [...suits.entries()].filter(([s]) => s !== o.trump)
    const pick = (side.length ? side : [...suits.entries()]).sort((a, b) => value(b[1].at(-1)!) - value(a[1].at(-1)!))[0][1]
    const top = pick.at(-1)!
    return value(top) >= 13 ? top : (ok.find((c) => !precious(c)) ?? ok[0])
  }
  const w = plays[trickWinner(plays, o.trump)]
  const friendWinning = o.partner?.(w.seat) ?? false
  const beats = (c: CardCode) => trickWinner([...plays, { seat, card: c }], o.trump) === plays.length
  const following = led !== null && suitOf(ok[0]) === led

  // Cut-hukum: void with no trump yet. Name the suit you hold most of.
  if (o.cutHukum && !o.trump && !following) {
    const count = (s: Suit) => hand.filter((c) => suitOf(c) === s).length
    const best = [...ok].sort((a, b) => count(suitOf(b)) - count(suitOf(a)) || value(b) - value(a))
    return friendWinning ? (ok.find((c) => precious(c)) ?? ok[0]) : best[0]
  }

  if (friendWinning) return ok.find((c) => precious(c)) ?? ok.find((c) => !beats(c)) ?? ok[0]
  const winners = ok.filter(beats)
  if (o.want) return winners[0] ?? ok.find((c) => !precious(c)) ?? ok[0]
  const losers = ok.filter((c) => !beats(c))
  if (losers.length) return losers.filter((c) => !precious(c)).at(-1) ?? losers.at(-1)!
  return ok.at(-1)!
}

// ---------------------------------------------------------------- table placement

/** Where a seat's card sits in the middle of the table during a trick. */
export function trickSpot(K: Kit, seat: number): Vec3 {
  const p = K.FR(seat).pos
  const k = K.n <= 4 ? 0.42 : 0.5
  return [p[0] * k, TABLE_Y + 0.004 * seat, p[2] * k]
}

export function trickCards(K: Kit, plays: Play[], o: { winner?: number; startDelay?: number } = {}): Record<string, CardState> {
  const out: Record<string, CardState> = {}
  plays.forEach((p, i) => {
    out[p.card] = {
      pos: [trickSpot(K, p.seat)[0], TABLE_Y + 0.003 * i, trickSpot(K, p.seat)[2]],
      yaw: K.FR(p.seat).yaw,
      faceUp: true,
      delay: (o.startDelay ?? 0) + i * 0.35,
      arc: 0.35,
      highlight: o.winner === i ? 'gold' : undefined,
    }
  })
  return out
}

/** Face-down pile of tricks a seat (or team) has won, beside the seat. */
export function wonPile(K: Kit, seat: number, cards: CardCode[]): Record<string, CardState> {
  const at = K.spot(seat, 0.75, K.n <= 4 ? 1.55 : 1.15)
  return stack(cards, at, { yaw: K.FR(seat).yaw + 0.5, gap: 0.004 })
}
