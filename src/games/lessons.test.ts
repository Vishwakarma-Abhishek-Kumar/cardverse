import { describe, expect, it } from 'vitest'
import { GAMES } from '../data/games'
import { CHAPTERS } from '../engine/types'
import { FIXED_SEATS } from '../engine/table'
import { tableConfig } from '../store/table'
import { TUTORIALS } from './registry'

/** Every registered lesson, at every table size it allows, must be complete and well-formed. */
describe('every lesson', () => {
  for (const meta of GAMES) {
    const load = TUTORIALS[meta.id]
    if (!load) continue
    it(`${meta.id}: builds for ${meta.seats.min}–${meta.seats.max} players`, async () => {
      for (let n = meta.seats.min; n <= meta.seats.max; n++) {
        const def = await load(tableConfig([''], n))
        const where = `${meta.id} n=${n}`
        expect(def.gameId, where).toBe(meta.id)
        expect(def.seatCount, where).toBe(n)

        // All eight chapters, in order.
        const chapters = [...new Set(def.steps.map((s) => s.chapter))]
        expect(chapters, where).toEqual(CHAPTERS)
        expect(new Set(def.steps.map((s) => s.id)).size, `${where}: unique step ids`).toBe(def.steps.length)
        expect(def.quiz.length, where).toBeGreaterThanOrEqual(4)

        const castIds = new Set(def.cards.map((c) => c.id))
        const objIds = new Set((def.objects ?? []).map((o) => o.id))
        for (const s of def.steps) {
          for (const l of [s.title, s.body, s.why, s.tip, s.result]) {
            if (!l) continue
            for (const text of [l.en, l.hi]) {
              expect(text.trim().length, `${where} ${s.id}`).toBeGreaterThan(0)
              expect(text, `${where} ${s.id}`).not.toMatch(/\{\w+\}|undefined|NaN|\[object|\bYou (draws|has|is|plays|wins|reaches)\b/)
            }
          }
          if (s.snapshot.seats) expect(s.snapshot.seats, `${where} ${s.id}`).toHaveLength(n)
          for (const [id, c] of Object.entries(s.snapshot.cards)) {
            expect(castIds.has(id), `${where} ${s.id}: card ${id} in cast`).toBe(true)
            expect(c.pos.every(Number.isFinite), `${where} ${s.id}: ${id} position`).toBe(true)
          }
          for (const id of Object.keys(s.snapshot.objects ?? {})) expect(objIds.has(id), `${where} ${s.id}: object ${id}`).toBe(true)
        }
        for (const q of def.quiz) expect(q.correct).toBeLessThan(q.options.length)

        // Abhishek is at the table, and named in both languages.
        const all = def.steps.flatMap((s) => [s.title, s.body, s.result].filter(Boolean)).map((l) => `${l!.en}\n${l!.hi}`).join('\n')
        if (n > 1) {
          expect(all, where).toContain(FIXED_SEATS[1].en)
          expect(all, where).toContain(FIXED_SEATS[1].hi)
        }
      }
    })
  }
})
