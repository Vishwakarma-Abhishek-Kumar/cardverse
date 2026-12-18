/**
 * Lazy registry of tutorials. Each game's rules, scenes and translations live in their own
 * chunk and are only downloaded when a learner opens that game.
 */
import type { TutorialDefinition } from '../engine/types'
import type { GameId } from '../data/games'
import type { TableConfig } from '../engine/table'

/** Builds a tutorial for exactly the table the learner set up. */
type Loader = (table: TableConfig) => Promise<TutorialDefinition>

export const TUTORIALS: Partial<Record<GameId, Loader>> = {
  'old-maid': (table) => import('./oldMaid/tutorial').then((m) => m.buildOldMaid(table)),
  judgement: (table) => import('./judgement/tutorial').then((m) => m.buildJudgement(table)),
  mendi: (table) => import('./mendi/tutorial').then((m) => m.buildMendi(table)),
  poker: (table) => import('./poker/tutorial').then((m) => m.buildPoker(table)),
  sequence: (table) => import('./sequence/tutorial').then((m) => m.buildSequence(table)),
  uno: (table) => import('./uno/tutorial').then((m) => m.buildUno('classic', table)),
  'uno-flip': (table) => import('./uno/tutorial').then((m) => m.buildUno('flip', table)),
  'uno-no-mercy': (table) => import('./uno/tutorial').then((m) => m.buildUno('nomercy', table)),
}

export const hasTutorial = (id: string): id is GameId => id in TUTORIALS
