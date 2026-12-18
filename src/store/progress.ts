import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface GameProgress {
  visited: string[]
  lastStep: number
  totalSteps: number
  quizBest: number | null
  quizTotal: number
  completed: boolean
}

interface ProgressState {
  games: Record<string, GameProgress>
  visit: (gameId: string, stepId: string, index: number, total: number) => void
  recordQuiz: (gameId: string, score: number, total: number) => void
  reset: (gameId: string) => void
}

const empty = (): GameProgress => ({
  visited: [],
  lastStep: 0,
  totalSteps: 0,
  quizBest: null,
  quizTotal: 0,
  completed: false,
})

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      games: {},
      visit: (gameId, stepId, index, total) =>
        set((s) => {
          const g = s.games[gameId] ?? empty()
          const visited = g.visited.includes(stepId) ? g.visited : [...g.visited, stepId]
          return {
            games: {
              ...s.games,
              [gameId]: { ...g, visited, lastStep: index, totalSteps: total },
            },
          }
        }),
      recordQuiz: (gameId, score, total) =>
        set((s) => {
          const g = s.games[gameId] ?? empty()
          return {
            games: {
              ...s.games,
              [gameId]: {
                ...g,
                quizBest: Math.max(g.quizBest ?? 0, score),
                quizTotal: total,
                completed: g.completed || score / total >= 0.6,
              },
            },
          }
        }),
      reset: (gameId) =>
        set((s) => {
          const games = { ...s.games }
          delete games[gameId]
          return { games }
        }),
    }),
    { name: 'cardverse-progress' },
  ),
)

export function progressPercent(g: GameProgress | undefined): number {
  if (!g || !g.totalSteps) return 0
  return Math.min(100, Math.round((g.visited.length / g.totalSteps) * 100))
}
