import { describe, expect, it } from 'vitest'
import { rankOf } from '../shared/standard'
import { discardPairs, isPair, simulate, suspectsAfter, DEFAULT_CONFIG } from './rules'

describe('Old Maid rules', () => {
  it('pairs by rank, ignoring suit', () => {
    expect(isPair('S-7', 'H-7')).toBe(true)
    expect(isPair('S-7', 'S-8')).toBe(false)
    expect(isPair('S-7', 'S-7')).toBe(false)
  })

  it('respects the colour pairing variant', () => {
    expect(isPair('S-7', 'C-7', 'rank-color')).toBe(true)
    expect(isPair('S-7', 'H-7', 'rank-color')).toBe(false)
  })

  it('keeps one card from three of a kind and discards both pairs of four', () => {
    expect(discardPairs(['S-5', 'H-5', 'D-5']).hand).toHaveLength(1)
    const four = discardPairs(['S-9', 'H-9', 'D-9', 'C-9', 'S-2'])
    expect(four.pairs).toHaveLength(2)
    expect(four.hand).toEqual(['S-2'])
  })

  it('deals every card except the removed one', () => {
    const g = simulate()
    expect(g.dealDeck).toHaveLength(51)
    expect(g.dealDeck).not.toContain(g.removed)
    expect(g.dealt.map((h) => h.length)).toEqual([13, 13, 13, 12])
  })

  it('leaves no pairs in any hand after the initial discard', () => {
    const g = simulate()
    for (const h of g.afterDiscard) expect(discardPairs(h).pairs).toHaveLength(0)
  })

  it('ends with exactly one player holding one card of the removed rank', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = simulate({ ...DEFAULT_CONFIG, seed })
      const last = g.turns.at(-1)
      const hands = last ? last.handsAfter : g.afterDiscard
      const holders = hands.filter((h) => h.length > 0)
      expect(holders).toHaveLength(1)
      expect(holders[0]).toHaveLength(1)
      expect(rankOf(g.gadhaCard)).toBe(rankOf(g.removed))
      expect(g.safeOrder).toHaveLength(g.config.players - 1)
    }
  })

  it('conserves cards on every turn', () => {
    const g = simulate()
    for (const t of g.turns) {
      expect(t.handsAfter.flat().length + t.discardAfter.length).toBe(51)
      expect(t.handsBefore[t.from][t.index]).toBe(t.card)
    }
  })

  it('always draws from the next active player to the left', () => {
    const g = simulate()
    for (const t of g.turns) {
      let p = (t.player + 1) % 4
      while (t.handsBefore[p].length === 0) p = (p + 1) % 4
      expect(t.from).toBe(p)
    }
  })

  it('tracks gadha suspects down to the single unpairable card', () => {
    const g = simulate()
    expect(suspectsAfter(g, g.turns.length - 1)).toEqual([g.gadhaCard])
  })
})
