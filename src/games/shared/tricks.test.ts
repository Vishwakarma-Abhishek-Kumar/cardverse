import { describe, expect, it } from 'vitest'
import { simulateRound } from '../judgement/rules'
import { simulate as mendi } from '../mendi/rules'
import { suitOf, type CardCode } from './standard'
import type { Play } from './tricks'

/** Every play follows suit when the player could. */
function followsSuit(before: CardCode[][], plays: Play[]) {
  const led = suitOf(plays[0].card)
  for (const p of plays.slice(1)) {
    if (suitOf(p.card) !== led) expect(before[p.seat].some((c) => suitOf(c) === led)).toBe(false)
  }
}

describe('trick games', () => {
  it('judgement: legal plays, dealer hook, scoring', () => {
    for (let n = 3; n <= 7; n++)
      for (let seed = 1; seed <= 40; seed++) {
        const r = simulateRound({ players: n, seed, cards: 5, trump: 'S' })
        expect(r.bids.reduce((a, b) => a + b, 0)).not.toBe(5)
        expect(r.won.reduce((a, b) => a + b, 0)).toBe(5)
        let before = r.dealt
        for (const t of r.tricks) {
          followsSuit(before, t.plays)
          expect(t.plays.map((p) => p.seat)[0]).toBe(t.leader)
          before = t.handsAfter
        }
        r.points.forEach((p, i) => expect(p).toBe(r.bids[i] === r.won[i] ? 10 + r.bids[i] : 0))
      }
  })
  it('mendi: legal plays, trump named by the first void, all tens counted', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = mendi(seed)
      expect(g.tens[0] + g.tens[1]).toBe(4)
      expect(g.won[0] + g.won[1]).toBe(13)
      let before = g.dealt
      for (const t of g.tricks) {
        followsSuit(before, t.plays)
        before = t.handsAfter
      }
      const first = g.tricks.find((t) => t.setTrump)
      if (first) expect(g.trump).toBe(suitOf(first.setTrump!.card))
    }
  })
})
