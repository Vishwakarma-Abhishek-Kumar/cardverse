/**
 * Mendi (Mendikot), cut-hukum style: four players in two teams of partners sitting opposite.
 * Trump is not chosen in advance; the first time someone cannot follow suit, the suit of the
 * card they play becomes trump. The team that captures more tens wins.
 */
import { choose, sortHand, trickWinner, type Play } from '../shared/tricks'
import { createDeck, rankOf, rng, shuffle, suitOf, type CardCode, type Suit } from '../shared/standard'

export const team = (seat: number) => seat % 2
export const isTen = (c: CardCode) => rankOf(c) === '10'

export interface MTrick {
  number: number
  leader: number
  plays: Play[]
  winner: number
  /** The play that named trump during this trick. */
  setTrump?: Play
  trump: Suit | null
  tens: CardCode[]
  tensAfter: [number, number]
  tricksAfter: [number, number]
  handsAfter: CardCode[][]
}

export type MResult = 'whitewash' | 'mendikot' | 'tens' | 'tricks'

export interface MGame {
  dealt: CardCode[][]
  tricks: MTrick[]
  trump: Suit | null
  tens: [number, number]
  won: [number, number]
  winner: 0 | 1
  result: MResult
}

export function simulate(seed: number): MGame {
  const rand = rng(seed)
  const deck = shuffle(createDeck(), rand)
  const hands: CardCode[][] = [0, 1, 2, 3].map((p) => sortHand(deck.filter((_, i) => i % 4 === p)))
  const dealt = hands.map((h) => [...h])
  let trump: Suit | null = null
  const tens: [number, number] = [0, 0]
  const won: [number, number] = [0, 0]
  const tricks: MTrick[] = []
  let leader = 0
  for (let t = 0; t < 13; t++) {
    const plays: Play[] = []
    let setTrump: Play | undefined
    for (let k = 0; k < 4; k++) {
      const seat = (leader + k) % 4
      const card = choose(hands[seat], plays, seat, {
        want: true,
        trump,
        cutHukum: true,
        partner: (s) => team(s) === team(seat),
        precious: isTen,
      })
      hands[seat] = hands[seat].filter((c) => c !== card)
      const play = { seat, card }
      if (!trump && plays.length && suitOf(card) !== suitOf(plays[0].card)) {
        trump = suitOf(card)
        setTrump = play
      }
      plays.push(play)
    }
    const winner = plays[trickWinner(plays, trump)].seat
    const tt = plays.map((p) => p.card).filter(isTen)
    tens[team(winner)] += tt.length
    won[team(winner)]++
    tricks.push({
      number: t + 1,
      leader,
      plays,
      winner,
      setTrump,
      trump,
      tens: tt,
      tensAfter: [...tens],
      tricksAfter: [...won],
      handsAfter: hands.map((h) => [...h]),
    })
    leader = winner
  }
  const winner: 0 | 1 = tens[0] > tens[1] ? 0 : tens[1] > tens[0] ? 1 : won[0] >= 7 ? 0 : 1
  const result: MResult = won[winner] === 13 ? 'whitewash' : tens[winner] === 4 ? 'mendikot' : tens[winner] >= 3 ? 'tens' : 'tricks'
  return { dealt, tricks, trump, tens, won, winner, result }
}
