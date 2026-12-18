/**
 * Old Maid / Gadha Chor — pure game rules. No rendering, no text.
 *
 * Gadha Chor house rules (the default):
 *  - One card is removed from a 52-card deck, face down, without anyone seeing it.
 *    Its rank now has three cards, so exactly one card in the game can never be paired.
 *  - All remaining cards are dealt clockwise, starting with the player on the dealer's left.
 *  - Each player throws away every pair (two cards of the same rank) in hand.
 *  - On a turn, a player draws one card blind from the next active player to their left.
 *    A drawn card that makes a pair is discarded with its partner.
 *  - A player whose hand empties is safe. The turn passes to the player who was drawn from.
 *  - The last player holding a card — the unpairable one — is the gadha (donkey).
 */
import { createDeck, rankOf, rng, shuffle, type CardCode, type Rank } from '../shared/standard'

export interface OldMaidConfig {
  players: number
  seed: number
  /** 'rank' — any two of a rank pair (default). 'rank-color' — they must also share a colour. */
  pairRule: 'rank' | 'rank-color'
}

export const DEFAULT_CONFIG: OldMaidConfig = { players: 4, seed: 7, pairRule: 'rank' }

export type Pair = [CardCode, CardCode]

export interface Turn {
  number: number
  player: number
  from: number
  /** Position in the victim's hand the card was taken from. */
  index: number
  card: CardCode
  /** The pair made, if any (drawn card first). */
  pair: Pair | null
  /** Where the drawn card was inserted in the drawer's hand when it did not pair. */
  insertAt: number
  handsBefore: CardCode[][]
  handsAfter: CardCode[][]
  discardAfter: CardCode[]
  /** Players who became safe on this turn. */
  newlySafe: number[]
  next: number | null
}

export interface OldMaidGame {
  config: OldMaidConfig
  ordered: CardCode[]
  shuffled: CardCode[]
  removed: CardCode
  /** Deck after the removal, in dealing order. */
  dealDeck: CardCode[]
  /** Hands right after the deal, in the order dealt. */
  dealt: CardCode[][]
  /** Hands after each player sorts their cards. */
  sorted: CardCode[][]
  /** Pairs each player throws away before play begins. */
  initialPairs: Pair[][]
  /** Hands after the initial discard. */
  afterDiscard: CardCode[][]
  discardAfterInitial: CardCode[]
  firstPlayer: number
  turns: Turn[]
  loser: number
  gadhaCard: CardCode
  /** Order in which players became safe. */
  safeOrder: number[]
}

const RANK_ORDER: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const SUIT_ORDER = ['S', 'H', 'C', 'D']

export function sortHand(hand: CardCode[]): CardCode[] {
  return [...hand].sort((a, b) => {
    const r = RANK_ORDER.indexOf(rankOf(a)) - RANK_ORDER.indexOf(rankOf(b))
    return r !== 0 ? r : SUIT_ORDER.indexOf(a[0]) - SUIT_ORDER.indexOf(b[0])
  })
}

const colorOf = (c: CardCode) => (c[0] === 'H' || c[0] === 'D' ? 'red' : 'black')

export function isPair(a: CardCode, b: CardCode, rule: OldMaidConfig['pairRule'] = 'rank'): boolean {
  if (a === b || rankOf(a) !== rankOf(b)) return false
  return rule === 'rank' || colorOf(a) === colorOf(b)
}

/** Remove every pair from a hand. Pairs are made greedily in hand order. */
export function discardPairs(hand: CardCode[], rule: OldMaidConfig['pairRule'] = 'rank'): { hand: CardCode[]; pairs: Pair[] } {
  const rest = [...hand]
  const pairs: Pair[] = []
  for (let i = 0; i < rest.length; i++) {
    for (let j = i + 1; j < rest.length; j++) {
      if (isPair(rest[i], rest[j], rule)) {
        pairs.push([rest[i], rest[j]])
        rest.splice(j, 1)
        rest.splice(i, 1)
        i--
        break
      }
    }
  }
  return { hand: rest, pairs }
}

/** Next player clockwise (to the left) who still holds cards. */
export function nextActive(hands: CardCode[][], from: number): number | null {
  const n = hands.length
  for (let k = 1; k <= n; k++) {
    const p = (from + k) % n
    if (hands[p].length > 0 && p !== from) return p
  }
  return null
}

export function simulate(config: OldMaidConfig = DEFAULT_CONFIG): OldMaidGame {
  const rand = rng(config.seed)
  const ordered = createDeck()
  const shuffled = shuffle(ordered, rand)
  const removeIndex = Math.floor(rand() * shuffled.length)
  const removed = shuffled[removeIndex]
  const dealDeck = shuffled.filter((_, i) => i !== removeIndex)

  const n = config.players
  const dealt: CardCode[][] = Array.from({ length: n }, () => [])
  dealDeck.forEach((c, i) => dealt[i % n].push(c))
  const sorted = dealt.map(sortHand)

  const initialPairs: Pair[][] = []
  const discard: CardCode[] = []
  const afterDiscard = sorted.map((h) => {
    const r = discardPairs(h, config.pairRule)
    initialPairs.push(r.pairs)
    r.pairs.forEach((p) => discard.push(...p))
    return r.hand
  })
  const discardAfterInitial = [...discard]

  const safeOrder: number[] = []
  afterDiscard.forEach((h, i) => h.length === 0 && safeOrder.push(i))

  let hands = afterDiscard.map((h) => [...h])
  const turns: Turn[] = []
  // The player on the dealer's left starts; the last seat deals.
  let current: number | null = hands[0].length ? 0 : nextActive(hands, 0)
  const firstPlayer = current ?? 0

  while (current !== null) {
    const activeCount = hands.filter((h) => h.length > 0).length
    if (activeCount <= 1) break
    if (hands[current].length === 0) {
      current = nextActive(hands, current)
      continue
    }
    const from = nextActive(hands, current)
    if (from === null) break
    const before = hands.map((h) => [...h])
    const index = Math.floor(rand() * hands[from].length)
    const card = hands[from][index]
    const victim = hands[from].filter((_, i) => i !== index)
    let mine = [...hands[current]]
    const partnerIdx = mine.findIndex((c) => isPair(c, card, config.pairRule))
    let pair: Pair | null = null
    let insertAt = -1
    if (partnerIdx >= 0) {
      pair = [card, mine[partnerIdx]]
      mine.splice(partnerIdx, 1)
      discard.push(card, pair[1])
    } else {
      insertAt = Math.floor(rand() * (mine.length + 1))
      mine = [...mine.slice(0, insertAt), card, ...mine.slice(insertAt)]
    }
    hands = hands.map((h, i) => (i === from ? victim : i === current ? mine : h))
    const newlySafe: number[] = []
    for (const p of [from, current]) {
      if (hands[p].length === 0 && before[p].length > 0) {
        newlySafe.push(p)
        safeOrder.push(p)
      }
    }
    const remaining = hands.filter((h) => h.length > 0).length
    // The turn passes to the player who was just drawn from (or the next one with cards).
    const next = remaining <= 1 ? null : hands[from].length ? from : nextActive(hands, from)
    turns.push({
      number: turns.length + 1,
      player: current,
      from,
      index,
      card,
      pair,
      insertAt,
      handsBefore: before,
      handsAfter: hands.map((h) => [...h]),
      discardAfter: [...discard],
      newlySafe,
      next,
    })
    current = next
    if (turns.length > 500) throw new Error('Old Maid simulation did not terminate')
  }

  const loser = hands.findIndex((h) => h.length > 0)
  return {
    config,
    ordered,
    shuffled,
    removed,
    dealDeck,
    dealt,
    sorted,
    initialPairs,
    afterDiscard,
    discardAfterInitial,
    firstPlayer,
    turns,
    loser,
    gadhaCard: hands[loser][0],
    safeOrder,
  }
}

/** Cards of the removed rank that are still in someone's hand after a given turn (-1 = before play). */
export function suspectsAfter(game: OldMaidGame, turnIndex: number): CardCode[] {
  const hands = turnIndex < 0 ? game.afterDiscard : game.turns[turnIndex].handsAfter
  const r = rankOf(game.removed)
  return hands.flat().filter((c) => rankOf(c) === r)
}
