/** Judgement (also called Kachuful): bid the exact number of tricks you will take. */
import { choose, sortHand, trickWinner, type Play } from '../shared/tricks'
import { createDeck, highValue, rankOf, rng, shuffle, suitOf, type CardCode, type Suit } from '../shared/standard'

/** Trump rotates every round in this order. */
export const TRUMP_ORDER: Suit[] = ['S', 'D', 'C', 'H']

export interface JConfig {
  players: number
  seed: number
  /** Cards dealt to each player this round. */
  cards: number
  trump: Suit
}

export interface JTrick {
  number: number
  leader: number
  plays: Play[]
  winner: number
  wonAfter: number[]
  handsAfter: CardCode[][]
}

export interface JRound {
  config: JConfig
  dealer: number
  dealt: CardCode[][]
  stock: CardCode[]
  /** Seats in bidding order (left of the dealer first, dealer last). */
  order: number[]
  bids: number[]
  /** The dealer's restriction changed their bid. */
  hook?: { wanted: number; forbidden: number; bid: number }
  tricks: JTrick[]
  won: number[]
  points: number[]
}

export const points = (bid: number, won: number) => (bid === won ? 10 + bid : 0)

function estimate(hand: CardCode[], trump: Suit): number {
  let e = 0
  const trumps = hand.filter((c) => suitOf(c) === trump)
  e += trumps.filter((c) => highValue(rankOf(c)) >= 11).length
  if (trumps.length >= 3) e += 1
  hand.forEach((c) => {
    if (suitOf(c) === trump) return
    const v = highValue(rankOf(c))
    const len = hand.filter((x) => suitOf(x) === suitOf(c)).length
    if (v === 14) e += 1
    else if (v === 13 && len >= 2) e += 0.5
  })
  return Math.min(hand.length, Math.round(e))
}

export function simulateRound(cfg: JConfig): JRound {
  const rand = rng(cfg.seed)
  const n = cfg.players
  const deck = shuffle(createDeck(), rand)
  const dealer = n - 1
  const hands: CardCode[][] = Array.from({ length: n }, () => [])
  for (let r = 0; r < cfg.cards; r++) for (let p = 0; p < n; p++) hands[p].push(deck.shift()!)
  hands.forEach((h, i) => (hands[i] = sortHand(h, cfg.trump)))
  const dealt = hands.map((h) => [...h])

  const order = Array.from({ length: n }, (_, i) => (dealer + 1 + i) % n)
  const bids: number[] = Array(n).fill(0)
  let hook: JRound['hook']
  let total = 0
  for (const seat of order) {
    let b = estimate(hands[seat], cfg.trump)
    if (seat === dealer && total + b === cfg.cards) {
      const forbidden = b
      b = b > 0 ? b - 1 : b + 1
      hook = { wanted: forbidden, forbidden, bid: b }
    }
    bids[seat] = b
    total += b
  }

  const won: number[] = Array(n).fill(0)
  const tricks: JTrick[] = []
  let leader = order[0]
  for (let t = 0; t < cfg.cards; t++) {
    const plays: Play[] = []
    for (let k = 0; k < n; k++) {
      const seat = (leader + k) % n
      const card = choose(hands[seat], plays, seat, { want: won[seat] < bids[seat], trump: cfg.trump })
      hands[seat] = hands[seat].filter((c) => c !== card)
      plays.push({ seat, card })
    }
    const winner = plays[trickWinner(plays, cfg.trump)].seat
    won[winner]++
    tricks.push({ number: t + 1, leader, plays, winner, wonAfter: [...won], handsAfter: hands.map((h) => [...h]) })
    leader = winner
  }
  return { config: cfg, dealer, dealt, stock: deck, order, bids, hook, tricks, won, points: bids.map((b, i) => points(b, won[i])) }
}
