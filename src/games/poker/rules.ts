/**
 * Texas Hold'em: a hand evaluator (best five of seven) and a seeded one-hand simulation with
 * simple, readable betting: one bet and at most one raise per round, no all-ins.
 */
import { createDeck, highValue, rankOf, rng, shuffle, suitOf, type CardCode } from '../shared/standard'

export const SB = 5
export const BB = 10
export const START = 200

// ---------------------------------------------------------------- evaluator

/** 0 high card … 9 royal flush. */
export type Category = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9
export interface HandValue {
  cat: Category
  /** Tie-break values, most important first. */
  kick: number[]
  cards: CardCode[]
}

export function eval5(cs: CardCode[]): HandValue {
  const vals = cs.map((c) => highValue(rankOf(c))).sort((a, b) => b - a)
  const flush = cs.every((c) => suitOf(c) === suitOf(cs[0]))
  const uniq = [...new Set(vals)]
  let straightHigh = 0
  if (uniq.length === 5) {
    if (vals[0] - vals[4] === 4) straightHigh = vals[0]
    else if (vals.join() === '14,5,4,3,2') straightHigh = 5
  }
  const counts = new Map<number, number>()
  vals.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1))
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])
  const byGroup = groups.map((g) => g[0])
  const shape = groups.map((g) => g[1]).join('')
  let cat: Category
  let kick = byGroup
  if (straightHigh && flush) {
    cat = straightHigh === 14 ? 9 : 8
    kick = [straightHigh]
  } else if (shape === '41') cat = 7
  else if (shape === '32') cat = 6
  else if (flush) {
    cat = 5
    kick = vals
  } else if (straightHigh) {
    cat = 4
    kick = [straightHigh]
  } else if (shape === '311') cat = 3
  else if (shape === '221') cat = 2
  else if (shape === '2111') cat = 1
  else {
    cat = 0
    kick = vals
  }
  return { cat, kick, cards: cs }
}

export function compare(a: HandValue, b: HandValue): number {
  if (a.cat !== b.cat) return a.cat - b.cat
  for (let i = 0; i < Math.max(a.kick.length, b.kick.length); i++) {
    const d = (a.kick[i] ?? 0) - (b.kick[i] ?? 0)
    if (d) return d
  }
  return 0
}

export function best(cards: CardCode[]): HandValue {
  let top: HandValue | null = null
  const n = cards.length
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      for (let c = b + 1; c < n; c++)
        for (let d = c + 1; d < n; d++)
          for (let e = d + 1; e < n; e++) {
            const v = eval5([cards[a], cards[b], cards[c], cards[d], cards[e]])
            if (!top || compare(v, top) > 0) top = v
          }
  return top!
}

// ---------------------------------------------------------------- simulation

export type Street = 'preflop' | 'flop' | 'turn' | 'river'
export const STREETS: Street[] = ['preflop', 'flop', 'turn', 'river']

export interface Action {
  seat: number
  kind: 'fold' | 'check' | 'call' | 'bet' | 'raise'
  /** Chips put in by this action. */
  amount: number
  /** Total bet this player has in front of them for the round, after the action. */
  to: number
}

export interface Round {
  street: Street
  board: CardCode[]
  actions: Action[]
  potAfter: number
  stacksAfter: number[]
  foldedAfter: number[]
}

export interface Showdown {
  seat: number
  hand: HandValue
}

export interface HoldemHand {
  players: number
  dealer: number
  sb: number
  bb: number
  hole: CardCode[][]
  board: CardCode[]
  rounds: Round[]
  /** Players still in at the end, with their best hands (empty if everyone else folded). */
  showdown: Showdown[]
  winners: number[]
  pot: number
  stacks: number[]
}

function preflopStrength(h: CardCode[]): number {
  const [a, b] = h.map((c) => highValue(rankOf(c))).sort((x, y) => y - x)
  let s = (a / 14) * 0.5 + (b / 14) * 0.3
  if (a === b) s += 0.35
  if (suitOf(h[0]) === suitOf(h[1])) s += 0.05
  if (a - b === 1) s += 0.03
  return Math.min(1, s)
}

function postflopStrength(h: CardCode[], board: CardCode[]): number {
  const mine = best([...h, ...board])
  const table = board.length >= 5 ? best(board) : null
  // A hand that only uses the board is worth much less.
  if (table && compare(mine, table) === 0) return 0.2
  const base = [0.18, 0.45, 0.62, 0.74, 0.82, 0.86, 0.92, 0.97, 0.99, 1][mine.cat]
  return Math.min(1, base + (mine.kick[0] ?? 0) / 14 / 12)
}

export function simulate(players: number, seed: number): HoldemHand {
  const rand = rng(seed)
  const deck = shuffle(createDeck(), rand)
  const n = players
  // Heads-up the dealer posts the small blind; otherwise the blinds sit left of the dealer.
  const dealer = n === 2 ? 0 : n - 1
  const sb = n === 2 ? 0 : 0
  const bb = n === 2 ? 1 : 1
  const hole: CardCode[][] = Array.from({ length: n }, () => [])
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) hole[(sb + k) % n].push(deck.shift()!)
  const stacks = Array(n).fill(START)
  const folded: number[] = []
  let pot = 0
  const board: CardCode[] = []
  const rounds: Round[] = []
  const noise = () => (rand() - 0.5) * 0.12

  for (const street of STREETS) {
    if (street === 'flop') board.push(deck[1], deck[2], deck[3])
    if (street === 'turn') board.push(deck[5])
    if (street === 'river') board.push(deck[7])
    const bets = Array(n).fill(0)
    const actions: Action[] = []
    let toCall = 0
    let raises = 0
    if (street === 'preflop') {
      bets[sb] = SB
      bets[bb] = BB
      stacks[sb] -= SB
      stacks[bb] -= BB
      toCall = BB
    }
    const live = () => Array.from({ length: n }, (_, i) => i).filter((i) => !folded.includes(i))
    const first = street === 'preflop' ? (n === 2 ? sb : (bb + 1) % n) : n === 2 ? bb : sb
    const acted = new Set<number>()
    let seat = first
    let guard = 0
    while (live().length > 1 && guard++ < 60) {
      if (!folded.includes(seat)) {
        const done = acted.has(seat) && bets[seat] === toCall
        if (done) break
        const s = (street === 'preflop' ? preflopStrength(hole[seat]) : postflopStrength(hole[seat], board)) + noise()
        const owe = toCall - bets[seat]
        let a: Action
        const bump = BB * 2
        if (owe === 0) {
          if (s > 0.66 && raises === 0) {
            toCall += bump
            raises++
            a = { seat, kind: 'bet', amount: toCall - bets[seat], to: toCall }
          } else a = { seat, kind: 'check', amount: 0, to: bets[seat] }
        } else if (s < 0.36 + owe / 200) {
          a = { seat, kind: 'fold', amount: 0, to: bets[seat] }
          folded.push(seat)
        } else if (s > 0.8 && raises < 2) {
          toCall += bump
          raises++
          a = { seat, kind: 'raise', amount: toCall - bets[seat], to: toCall }
        } else a = { seat, kind: 'call', amount: owe, to: toCall }
        stacks[seat] -= a.amount
        bets[seat] = a.to
        actions.push(a)
        acted.add(seat)
        // Everyone has acted and matched: the round is over.
        if (live().every((i) => acted.has(i) && bets[i] === toCall)) break
      }
      seat = (seat + 1) % n
    }
    pot += bets.reduce((x, y) => x + y, 0)
    rounds.push({ street, board: [...board], actions, potAfter: pot, stacksAfter: [...stacks], foldedAfter: [...folded] })
    if (live().length === 1) break
  }

  const still = Array.from({ length: n }, (_, i) => i).filter((i) => !folded.includes(i))
  let showdown: Showdown[] = []
  let winners: number[]
  if (still.length === 1) winners = still
  else {
    while (board.length < 5) board.push(deck[board.length === 3 ? 5 : 7])
    showdown = still.map((seat) => ({ seat, hand: best([...hole[seat], ...board]) }))
    const top = showdown.reduce((m, s) => (compare(s.hand, m.hand) > 0 ? s : m))
    winners = showdown.filter((s) => compare(s.hand, top.hand) === 0).map((s) => s.seat)
  }
  const share = Math.floor(pot / winners.length)
  winners.forEach((w) => (stacks[w] += share))
  stacks[winners[0]] += pot - share * winners.length
  return { players: n, dealer, sb, bb, hole, board, rounds, showdown, winners, pot, stacks }
}
