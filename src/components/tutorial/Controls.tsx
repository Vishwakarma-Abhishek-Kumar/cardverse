import type { ReactNode } from 'react'
import { useT } from '../../i18n/useT'
import { usePlayer } from '../../store/player'
import { useScene } from '../../store/scene'
import { CHAPTERS, type ChapterId, type TutorialStep } from '../../engine/types'
import type { UiKey } from '../../i18n/ui'

function Icon({ d, className = '' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${className}`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  )
}

const ICONS = {
  prev: 'M15 18l-6-6 6-6',
  next: 'M9 18l6-6-6-6',
  play: 'M7 4.5v15l12-7.5z',
  pause: 'M8 5v14M16 5v14',
  replay: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  restart: 'M4 4v6h6M20 20v-6h-6M5.5 15a7 7 0 0 0 12.3 2M18.5 9A7 7 0 0 0 6.2 7',
  zoomIn: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM21 21l-4.3-4.3M11 8v6M8 11h6',
  zoomOut: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM21 21l-4.3-4.3M8 11h6',
  reset: 'M12 3v3M12 18v3M3 12h3M18 12h3M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
}

export function IconButton({
  label,
  icon,
  onClick,
  active,
  disabled,
  primary,
  children,
}: {
  label: string
  icon?: keyof typeof ICONS
  onClick: () => void
  active?: boolean
  disabled?: boolean
  primary?: boolean
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${
        primary
          ? 'btn-gold h-12 min-w-14 rounded-2xl'
          : active
            ? 'border border-white/20 bg-hot text-night'
            : 'border border-white/20 bg-white/[0.04] text-ink hover:bg-white/[0.08]'
      }`}
    >
      {icon && <Icon d={ICONS[icon]} className={primary && icon === 'play' ? 'translate-x-[1px] fill-current' : ''} />}
      {children}
    </button>
  )
}

/** Previous / Play-Pause / Next / Replay / Slow motion / Restart. */
export function PlaybackControls({ isQuiz }: { isQuiz: boolean }) {
  const { t } = useT()
  const { index, total, playing, speed, next, prev, togglePlay, replay, cycleSpeed, restart } = usePlayer()
  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-2">
      <IconButton label={t('restart')} icon="restart" onClick={restart} />
      <IconButton label={t('replay')} icon="replay" onClick={replay} disabled={isQuiz} />
      <IconButton label={t('prev')} icon="prev" onClick={prev} disabled={index === 0} />
      <IconButton label={playing ? t('pause') : t('play')} icon={playing ? 'pause' : 'play'} onClick={togglePlay} primary disabled={isQuiz} />
      <IconButton label={t('next')} icon="next" onClick={next} disabled={index >= total - 1} />
      <IconButton label={`${t('slowMo')}: ${speed}×`} onClick={cycleSpeed} active={speed !== 1}>
        <span className="tabular-nums">{speed === 1 ? '1×' : speed === 0.5 ? '½×' : '¼×'}</span>
      </IconButton>
    </div>
  )
}

/** Introduction → Cards → Setup → … → Quiz, clickable. */
export function ChapterProgress({ steps }: { steps: TutorialStep[] }) {
  const { t } = useT()
  const { index, go } = usePlayer()
  const current = steps[index]?.chapter
  const present = CHAPTERS.filter((c) => steps.some((s) => s.chapter === c))
  const firstOf = (c: ChapterId) => steps.findIndex((s) => s.chapter === c)
  const currentIdx = present.indexOf(current)

  const inChapter = steps.map((s, i) => ({ s, i })).filter((x) => x.s.chapter === current)
  const posInChapter = inChapter.findIndex((x) => x.i === index)

  return (
    <nav aria-label="Tutorial chapters" className="w-full">
      <ol className="scrollbar-thin flex items-center gap-1 overflow-x-auto pb-1">
        {present.map((c, ci) => {
          const done = ci < currentIdx
          const active = c === current
          return (
            <li key={c} className="flex shrink-0 items-center gap-1">
              {ci > 0 && <span className={`h-px w-3 sm:w-5 ${done || active ? 'bg-hot' : 'bg-white/20'}`} aria-hidden />}
              <button
                onClick={() => go(firstOf(c))}
                aria-current={active ? 'step' : undefined}
                className={`min-h-8 rounded-full px-2.5 py-1 text-xs font-semibold transition sm:px-3 ${
                  active
                    ? 'border border-white/20 bg-hot text-night'
                    : done
                      ? 'border border-transparent bg-white/[0.07] text-ink hover:border-white/25'
                      : 'border border-white/10 bg-white/[0.04] text-muted hover:text-ink'
                }`}
              >
                <span className="mr-1 opacity-60">{ci + 1}</span>
                {t(`ch_${c}` as UiKey)}
              </button>
            </li>
          )
        })}
      </ol>
      {inChapter.length > 1 && (
        <div className="mt-2 flex gap-1" aria-hidden>
          {inChapter.map((x, k) => (
            <button
              key={x.i}
              tabIndex={-1}
              onClick={() => go(x.i)}
              className={`h-1.5 flex-1 rounded-full transition ${k < posInChapter ? 'bg-hot' : k === posInChapter ? 'bg-hot' : 'bg-white/10 hover:bg-white/25'}`}
            />
          ))}
        </div>
      )}
    </nav>
  )
}

export function SceneControls() {
  const { t } = useT()
  const zoomBy = useScene((s) => s.zoomBy)
  const resetCamera = useScene((s) => s.resetCamera)
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-white/20 bg-night/75 backdrop-blur p-1.5">
      <IconButton label={t('zoomIn')} icon="zoomIn" onClick={() => zoomBy(0.78)} />
      <IconButton label={t('zoomOut')} icon="zoomOut" onClick={() => zoomBy(1.28)} />
      <IconButton label={t('resetCamera')} icon="reset" onClick={resetCamera} />
    </div>
  )
}
