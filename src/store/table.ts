import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { GameMeta } from '../data/games'
import { FIXED_SEATS, MAX_NAME, MAX_SEATS, SUGGESTED_NAMES, type TableConfig } from '../engine/table'

/**
 * The learner's table, remembered between visits. Names are shared by every game; each game
 * remembers its own player count. A null name means "not edited", which shows the suggested
 * name in the current language.
 */
interface TableState {
  names: (string | null)[]
  counts: Record<string, number>
  setName: (seat: number, name: string) => void
  setCount: (gameId: string, n: number) => void
}

export const useTable = create<TableState>()(
  persist(
    (set) => ({
      names: Array.from({ length: MAX_SEATS }, () => null),
      counts: {},
      setName: (seat, name) =>
        set((s) => {
          const names = [...s.names]
          names[seat] = name.slice(0, MAX_NAME)
          return { names }
        }),
      setCount: (gameId, n) => set((s) => ({ counts: { ...s.counts, [gameId]: n } })),
    }),
    { name: 'cardverse-table', version: 1 },
  ),
)

export const clampCount = (meta: GameMeta, n: number | undefined) =>
  Math.min(meta.seats.max, Math.max(meta.seats.min, n ?? meta.seats.best))

/** The suggested name for a free seat (seat 0 and fixed seats have none). */
export function suggestedName(seat: number) {
  const free = Array.from({ length: seat }, (_, i) => i).filter((i) => i > 0 && !FIXED_SEATS[i]).length
  return SUGGESTED_NAMES[free % SUGGESTED_NAMES.length]
}

/** Seat i's name as the tutorial should use it: fixed, typed, or the bilingual suggestion. */
export function seatName(names: (string | null)[], seat: number): TableConfig['names'][number] {
  if (FIXED_SEATS[seat]) return FIXED_SEATS[seat]
  const typed = names[seat]?.trim()
  if (typed) return typed
  return seat === 0 ? '' : suggestedName(seat)
}

export function tableConfig(names: (string | null)[], count: number): TableConfig {
  return { names: Array.from({ length: count }, (_, i) => seatName(names, i)) }
}
