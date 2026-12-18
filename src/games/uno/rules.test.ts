import { describe, expect, it } from 'vitest'
import { simulate, type Variant } from './rules'

describe('colour-card rules', () => {
  for (const variant of ['classic', 'flip', 'nomercy'] as Variant[]) {
    it(`${variant}: every game ends with one winner and conserves cards`, () => {
      for (let n = 2; n <= 8; n++) {
        for (let seed = 1; seed <= 15; seed++) {
          const g = simulate({ variant, players: n, seed })
          const total = Object.keys(g.cards).length
          expect(g.winner).toBeGreaterThanOrEqual(0)
          const last = g.turns.at(-1)!
          const held = last.handsAfter.flat().length + last.drawAfter.length + last.discardAfter.length
          expect(held).toBe(total)
          expect(new Set([...last.handsAfter.flat(), ...last.drawAfter, ...last.discardAfter]).size).toBe(total)
        }
      }
    })
  }
})
