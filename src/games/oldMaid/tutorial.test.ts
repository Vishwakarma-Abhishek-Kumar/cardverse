import { describe, expect, it } from 'vitest'
import { FIXED_SEATS, SUGGESTED_NAMES, type TableConfig } from '../../engine/table'
import { tableConfig } from '../../store/table'
import { buildOldMaid } from './tutorial'

const table = (n: number, learner = ''): TableConfig => tableConfig([learner], n)
const named = (n: number) => [FIXED_SEATS[1], ...SUGGESTED_NAMES.slice(0, n - 2)]

const texts = (def: ReturnType<typeof buildOldMaid>) =>
  def.steps.flatMap((s) => [s.title, s.body, s.why, s.tip, s.result].filter(Boolean)).flatMap((l) => [l!.en, l!.hi])

describe('Old Maid tutorial for any table', () => {
  for (let n = 3; n <= 8; n++) {
    it(`builds a complete, consistent lesson for ${n} players`, () => {
      const def = buildOldMaid(table(n))
      expect(def.seatCount).toBe(n)
      expect(def.steps.length).toBeGreaterThan(30)

      for (const text of texts(def)) {
        expect(text.trim().length).toBeGreaterThan(0)
        expect(text).not.toMatch(/\{\w+\}|undefined|NaN|\[object/)
      }

      for (const step of def.steps) {
        if (step.snapshot.seats) expect(step.snapshot.seats).toHaveLength(n)
        for (const c of Object.values(step.snapshot.cards)) {
          expect(c.pos.every(Number.isFinite)).toBe(true)
        }
      }

      // Every seat is named somewhere in the demo game, and the learner is addressed as "you".
      const all = texts(def).join('\n')
      named(n).forEach((name) => {
        expect(all).toContain(name.en)
        expect(all).toContain(name.hi)
      })
      expect(all).toMatch(/Turn 1 · You draw from Abhishek/)
      expect(all).toMatch(/चाल 1 · आपने अभिषेक से पत्ता खींचा/)
      expect(all).not.toMatch(/\bYou draws\b|\bYou has\b|\bYou is\b|\bYou reaches\b/)
    })
  }

  it('uses the learner’s typed name only on their seat, never as the subject of the narration', () => {
    const def = buildOldMaid(table(4, 'Sam'))
    const seat0 = def.steps.find((s) => s.snapshot.seats)?.snapshot.seats?.[0]
    expect(seat0?.name.en).toBe('Sam (you)')
    expect(texts(def).join('\n')).not.toMatch(/\bSam\b/)
  })

  it('always seats Abhishek on the learner’s left, whatever was typed there', () => {
    const cfg = tableConfig(['', 'Someone else', 'Zed'], 3)
    expect(cfg.names).toEqual(['', FIXED_SEATS[1], 'Zed'])
  })

  it('explains the deal for an uneven split', () => {
    const deal = buildOldMaid(table(5)).steps.find((s) => s.id === 'setup-deal')!
    expect(deal.body.en).toContain('one player gets 11 cards and 4 get 10')
  })
})
