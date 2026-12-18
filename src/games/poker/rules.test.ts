import { describe, expect, it } from 'vitest'
import { best, compare, eval5, simulate, START } from './rules'
import type { CardCode } from '../shared/standard'

const h = (s: string) => s.split(' ') as CardCode[]

describe('hold’em', () => {
  it('ranks hands', () => {
    expect(eval5(h('S-A S-K S-Q S-J S-10')).cat).toBe(9)
    expect(eval5(h('H-9 H-8 H-7 H-6 H-5')).cat).toBe(8)
    expect(eval5(h('C-4 D-4 H-4 S-4 D-K')).cat).toBe(7)
    expect(eval5(h('S-K H-K D-K C-9 S-9')).cat).toBe(6)
    expect(eval5(h('D-A D-J D-8 D-6 D-2')).cat).toBe(5)
    expect(eval5(h('C-10 H-9 S-8 D-7 C-6')).cat).toBe(4)
    expect(eval5(h('S-A H-2 D-3 C-4 S-5')).cat).toBe(4)
    expect(eval5(h('C-8 H-8 S-8 H-K C-3')).cat).toBe(3)
    expect(eval5(h('H-J C-J D-5 S-5 H-2')).cat).toBe(2)
    expect(eval5(h('S-A D-A C-Q H-7 S-4')).cat).toBe(1)
    expect(eval5(h('C-K D-10 S-6 H-3 D-2')).cat).toBe(0)
    expect(compare(eval5(h('S-A D-A C-Q H-7 S-4')), eval5(h('H-A C-A C-J H-9 S-8')))).toBeGreaterThan(0)
    expect(best(h('S-A S-K H-2 S-Q S-J C-3 S-10')).cat).toBe(9)
  })
  it('conserves chips and ends every hand', () => {
    for (let n = 2; n <= 10; n++)
      for (let seed = 1; seed <= 40; seed++) {
        const g = simulate(n, seed)
        expect(g.stacks.reduce((a, b) => a + b, 0)).toBe(START * n)
        expect(g.winners.length).toBeGreaterThan(0)
        expect(g.stacks.every((s) => s >= 0)).toBe(true)
        const all = [...g.hole.flat(), ...g.board]
        expect(new Set(all).size).toBe(all.length)
      }
  })
})
