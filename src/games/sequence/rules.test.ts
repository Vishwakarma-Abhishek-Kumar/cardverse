import { describe, expect, it } from 'vitest'
import { BOARD, FREE, LINES, simulate, sequencesToWin } from './rules'

describe('sequence', () => {
  it('board: four free corners and two of every non-Jack card', () => {
    expect(BOARD.filter((b) => b === FREE)).toHaveLength(4)
    const counts = new Map<string, number>()
    BOARD.filter((b) => b !== FREE).forEach((b) => counts.set(b, (counts.get(b) ?? 0) + 1))
    expect(counts.size).toBe(48)
    expect([...counts.values()].every((v) => v === 2)).toBe(true)
    expect(LINES.length).toBe(192)
  })
  it('games finish with a winner holding enough sequences', () => {
    let lengths: number[] = []
    let unfinished = 0
    for (const n of [2, 3, 4])
      for (let seed = 1; seed <= 25; seed++) {
        const g = simulate(n, seed)
        lengths.push(g.turns.length)
        if (g.winner < 0) {
          unfinished++
          continue
        }
        const last = g.turns.at(-1)!
        expect(last.sequencesAfter.filter((s) => s.team === g.winner).length).toBeGreaterThanOrEqual(sequencesToWin(n))
      }
    expect(unfinished).toBeLessThan(8)
    lengths = lengths.sort((a, b) => a - b)
    expect(lengths[0]).toBeGreaterThan(8)
  })
})
