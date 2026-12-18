/** The standard 52-card French deck, shared by every game that uses playing cards. */
import type { L } from '../../i18n/types'

export type Suit = 'S' | 'H' | 'D' | 'C'
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K'
export type CardCode = `${Suit}-${Rank}`

export const SUITS: Suit[] = ['S', 'H', 'D', 'C']
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export const suitOf = (c: CardCode) => c.split('-')[0] as Suit
export const rankOf = (c: CardCode) => c.split('-')[1] as Rank
export const isRed = (c: CardCode) => suitOf(c) === 'H' || suitOf(c) === 'D'

/** Rank value with Ace high (2..14). */
export const highValue = (r: Rank) => (r === 'A' ? 14 : r === 'K' ? 13 : r === 'Q' ? 12 : r === 'J' ? 11 : Number(r))

export function createDeck(): CardCode[] {
  const deck: CardCode[] = []
  for (const s of SUITS) for (const r of RANKS) deck.push(`${s}-${r}`)
  return deck
}

export const SUIT_NAME: Record<Suit, L> = {
  S: { en: 'Spades', hi: 'हुकुम' },
  H: { en: 'Hearts', hi: 'पान' },
  D: { en: 'Diamonds', hi: 'ईंट' },
  C: { en: 'Clubs', hi: 'चिड़ी' },
}

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' }

const RANK_EN: Record<Rank, string> = {
  A: 'Ace', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', '10': '10',
  J: 'Jack', Q: 'Queen', K: 'King',
}
const RANK_EN_PLURAL: Record<Rank, string> = {
  A: 'Aces', '2': '2s', '3': '3s', '4': '4s', '5': '5s', '6': '6s', '7': '7s', '8': '8s', '9': '9s', '10': '10s',
  J: 'Jacks', Q: 'Queens', K: 'Kings',
}
/** Traditional Hindi card names. `f` marks grammatically feminine names (की instead of का). */
const RANK_HI: Record<Rank, { n: string; f?: boolean }> = {
  A: { n: 'इक्का' }, '2': { n: 'दुक्की', f: true }, '3': { n: 'तिक्की', f: true }, '4': { n: 'चौका' },
  '5': { n: 'पंजा' }, '6': { n: 'छक्का' }, '7': { n: 'सत्ता' }, '8': { n: 'अट्ठा' }, '9': { n: 'नहला' },
  '10': { n: 'दहला' }, J: { n: 'गुलाम' }, Q: { n: 'बेगम', f: true }, K: { n: 'बादशाह' },
}

export const rankName = (r: Rank): L => ({ en: RANK_EN[r], hi: RANK_HI[r].n })
export const rankPlural = (r: Rank): L => ({ en: RANK_EN_PLURAL[r], hi: RANK_HI[r].n })

/** "Queen of Hearts" / "पान की बेगम" */
export function cardName(c: CardCode): L {
  const s = suitOf(c)
  const r = rankOf(c)
  const hi = RANK_HI[r]
  return {
    en: `${RANK_EN[r]} of ${SUIT_NAME[s].en}`,
    hi: `${SUIT_NAME[s].hi} ${hi.f ? 'की' : 'का'} ${hi.n}`,
  }
}

/** Oblique Hindi form, used before से / ने / को: "ईंट के बादशाह", "चिड़ी के नहले", "पान की बेगम". */
export function cardObl(c: CardCode): L {
  const n = cardName(c)
  const r = rankOf(c)
  const hi = RANK_HI[r]
  const noun = hi.f ? hi.n : hi.n.replace(/ा$/, 'े')
  return { en: n.en, hi: `${SUIT_NAME[suitOf(c)].hi} ${hi.f ? 'की' : 'के'} ${noun}` }
}

/** Short label like "Q♥". */
export const shortName = (c: CardCode) => `${rankOf(c)}${SUIT_SYMBOL[suitOf(c)]}`

/** Seeded PRNG (mulberry32) so every demo game is identical on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
