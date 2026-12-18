import { Component, Suspense, lazy, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { TutorialDefinition } from '../engine/types'
import { animationLength } from '../engine/layout'
import { gameById } from '../data/games'
import { TUTORIALS } from '../games/registry'
import { PlayerSetup } from '../components/tutorial/PlayerSetup'
import type { TableConfig } from '../engine/table'
import { useT } from '../i18n/useT'
import { usePlayer } from '../store/player'
import { useProgress } from '../store/progress'
import { useScene } from '../store/scene'
import { useSettings } from '../store/settings'
import { supportsWebGL } from '../lib/webgl'
import { LanguageToggle } from '../components/ui/LanguageToggle'
import { LoadingScreen } from '../components/ui/LoadingScreen'
import { InstructionPanel } from '../components/tutorial/InstructionPanel'
import { ChapterProgress, PlaybackControls, SceneControls } from '../components/tutorial/Controls'
import { Fallback2D } from '../components/tutorial/Fallback2D'

const TableScene = lazy(() => import('../three/TableScene'))

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export default function TutorialPage() {
  const { gameId = '' } = useParams()
  const meta = gameById(gameId)
  const [def, setDef] = useState<TutorialDefinition | null>(null)
  const [error, setError] = useState(false)
  // The lesson is built only once the learner has said who is at the table.
  const [table, setTable] = useState<TableConfig | null>(null)

  useEffect(() => {
    setTable(null)
  }, [gameId])

  useEffect(() => {
    setDef(null)
    setError(false)
    const load = TUTORIALS[gameId as keyof typeof TUTORIALS]
    if (!load) return setError(true)
    if (!table) return
    let alive = true
    load(table)
      .then((d) => alive && setDef(d))
      .catch((e) => {
        console.error(e)
        if (alive) setError(true)
      })
    return () => {
      alive = false
    }
  }, [gameId, table])

  if (error || !meta) return <NotFound />
  if (!table) return <PlayerSetup meta={meta} onStart={setTable} />
  if (!def) return <LoadingScreen />
  return <TutorialView def={def} onChangePlayers={() => setTable(null)} />
}

function NotFound() {
  const { t } = useT()
  return (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div className="space-y-4">
        <p className="font-display text-3xl">{t('notFound')}</p>
        <Link to="/" className="btn-gold inline-block rounded-xl px-5 py-2.5 font-bold">
          ← {t('back')}
        </Link>
      </div>
    </div>
  )
}

function TutorialView({ def, onChangePlayers }: { def: TutorialDefinition; onChangePlayers: () => void }) {
  const { t } = useT()
  const meta = gameById(def.gameId)!
  const { index, playing, speed, replayToken, init, next, prev, togglePlay, replay, setPlaying } = usePlayer()
  const visit = useProgress((s) => s.visit)
  const saved = useProgress((s) => s.games[def.gameId])
  const reduced = useSettings((s) => s.reducedMotion)
  const setReduced = useSettings((s) => s.setReducedMotion)
  const hovered = useScene((s) => s.hovered)
  const selected = useScene((s) => s.selected)
  const [panelOpen, setPanelOpen] = useState(true)
  const webgl = useMemo(() => supportsWebGL(), [])

  const steps = def.steps
  const step = steps[Math.min(index, steps.length - 1)]
  const isQuiz = step.chapter === 'quiz'

  useEffect(() => {
    // Resume only if the saved place belongs to a lesson of the same shape (same table size).
    const resumable = saved && saved.totalSteps === steps.length && saved.lastStep < steps.length - 1
    init(steps.length, resumable ? saved.lastStep : 0)
    return () => setPlaying(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def])

  useEffect(() => {
    visit(def.gameId, step.id, index, steps.length)
  }, [def.gameId, step.id, index, steps.length, visit])

  // Auto-play: wait for the step's animations plus reading time, then advance.
  useEffect(() => {
    if (!playing) return
    if (isQuiz || index >= steps.length - 1) {
      setPlaying(false)
      return
    }
    const words = t(step.body).split(/\s+/).length
    const read = Math.min(14, Math.max(3.5, words / 3.2)) + (step.holdSeconds ?? 0)
    const ms = ((reduced ? 0.3 : animationLength(step.snapshot)) / speed + read) * 1000
    const id = window.setTimeout(next, ms)
    return () => window.clearTimeout(id)
  }, [playing, index, speed, step, isQuiz, steps.length, next, setPlaying, reduced, t])

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input,textarea,select')) return
      if (e.key === 'ArrowRight') next()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === ' ' && !el.closest('button')) {
        e.preventDefault()
        togglePlay()
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) replay()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, togglePlay, replay])

  const inspectId = hovered ?? selected
  const inspect = inspectId ? def.cards.find((c) => c.id === inspectId) : null

  return (
    <div className="flex h-[100svh] flex-col overflow-hidden bg-night">
      {/* Top bar */}
      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-night px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.04] px-3 text-sm font-semibold text-ink transition hover:bg-white/[0.08]">
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">{t('back')}</span>
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-lg font-extrabold leading-tight">
              {t(meta.name)}
              {meta.altName && <span className="ml-2 text-sm font-medium text-muted">· {t(meta.altName)}</span>}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onChangePlayers}
            title={t('setupChangeTitle')}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.04] px-3 text-xs font-semibold text-ink transition hover:bg-white/[0.08]"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="9" cy="8" r="3.2" />
              <path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" />
              <circle cx="17" cy="9" r="2.4" />
              <path d="M15.8 14.2c2.4-.3 4.2 1.2 4.9 4" />
            </svg>
            <span className="hidden sm:inline">{t('setupChange')}</span>
            <span className="tabular-nums text-muted">{def.seatCount ?? ''}</span>
          </button>
          <button
            onClick={() => setReduced(!reduced)}
            aria-pressed={reduced}
            title={t('reducedMotion')}
            className={`hidden h-10 rounded-xl border border-white/20 px-3 text-xs font-semibold transition md:inline-flex md:items-center ${reduced ? 'bg-hot text-night' : 'bg-white/[0.04] text-ink hover:bg-white/[0.08]'}`}
          >
            {t('reducedMotion')}
          </button>
          <LanguageToggle compact />
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 3D scene */}
        <div className="relative min-h-[46svh] flex-1 bg-night lg:min-h-0">
          {webgl ? (
            <SceneBoundary fallback={<Fallback2D def={def} step={step} />}>
              <Suspense fallback={<div className="grid h-full place-items-center text-sm text-muted">{t('loadingTable')}</div>}>
                <TableScene def={def} step={step} previous={index > 0 ? steps[index - 1] : null} replayToken={replayToken} />
              </Suspense>
            </SceneBoundary>
          ) : (
            <Fallback2D def={def} step={step} />
          )}

          {webgl && (
            <div className="absolute right-3 top-3 z-10">
              <SceneControls />
            </div>
          )}

          <AnimatePresence>
            {inspect && inspect.name && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute left-3 top-3 z-10 max-w-[18rem] rounded-2xl border border-white/15 bg-night/80 p-3 backdrop-blur"
              >
                <p className="text-[10px] font-bold uppercase tracking-wider text-gold">{t('selectedCard')}</p>
                <p className="font-display text-lg font-semibold">{t(inspect.name)}</p>
                {inspect.role && <p className="mt-1 text-xs leading-relaxed text-muted">{t(inspect.role)}</p>}
              </motion.div>
            )}
          </AnimatePresence>

          {webgl && (
            <p className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-full bg-night/75 backdrop-blur px-3 py-1 text-xs font-medium text-ink sm:block">
              {step.interaction ? t('cardHint') : t('interactHint')}
            </p>
          )}

          {/* Mobile: toggle instructions */}
          <button
            onClick={() => setPanelOpen((o) => !o)}
            className="absolute bottom-2 left-2 z-10 min-h-10 rounded-full border border-white/20 bg-night/80 px-4 text-xs backdrop-blur font-semibold text-ink lg:hidden"
            aria-expanded={panelOpen}
          >
            {panelOpen ? t('hideInstructions') : t('showInstructions')}
          </button>
        </div>

        {/* Instructions panel */}
        <aside
          className={`relative z-10 border-white/10 bg-panel lg:block lg:w-[400px] lg:shrink-0 lg:border-l xl:w-[440px] ${
            panelOpen ? 'block max-h-[42svh] border-t lg:max-h-none' : 'hidden'
          }`}
        >
          <InstructionPanel def={def} step={step} index={index} total={steps.length} />
        </aside>
      </div>

      {/* Bottom: progress + controls */}
      <footer className="z-20 shrink-0 border-t border-white/10 bg-night px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2.5 sm:px-5">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 lg:flex-row lg:items-center lg:gap-6">
          <div className="min-w-0 flex-1">
            <ChapterProgress steps={steps} />
          </div>
          <PlaybackControls isQuiz={isQuiz} />
        </div>
        <p className="mt-1 hidden text-center text-[11px] text-muted lg:block">{t('keyboardHelp')}</p>
      </footer>
    </div>
  )
}
