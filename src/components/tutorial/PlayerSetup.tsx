import { useMemo, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { GameMeta } from '../../data/games'
import { FIXED_SEATS, MAX_NAME, SEAT_COLORS, type TableConfig } from '../../engine/table'
import { useT } from '../../i18n/useT'
import { clampCount, suggestedName, tableConfig, useTable } from '../../store/table'
import { LanguageToggle } from '../ui/LanguageToggle'

/** "Who's playing?" — the learner picks the table size and names every seat before the lesson is built. */
export function PlayerSetup({ meta, onStart }: { meta: GameMeta; onStart: (table: TableConfig) => void }) {
  const { t, lang } = useT()
  const names = useTable((s) => s.names)
  const setName = useTable((s) => s.setName)
  const setCount = useTable((s) => s.setCount)
  const count = clampCount(meta, useTable((s) => s.counts[meta.id]))
  const { min, max, best } = meta.seats
  const fixed = min === max

  const suggestion = (i: number) => t(suggestedName(i))
  const shown = (i: number) => {
    if (FIXED_SEATS[i]) return t(FIXED_SEATS[i])
    const typed = names[i]
    if (typed === null || typed === undefined) return i === 0 ? '' : suggestion(i)
    return typed
  }
  // What each seat will actually be called, for the preview and the duplicate check.
  const display = Array.from({ length: count }, (_, i) => shown(i).trim() || (i === 0 ? t('setupYou') : suggestion(i)))
  const dupes = useMemo(() => {
    const seen = new Map<string, number>()
    display.forEach((d) => seen.set(d.toLowerCase(), (seen.get(d.toLowerCase()) ?? 0) + 1))
    return display.map((d) => (seen.get(d.toLowerCase()) ?? 0) > 1)
  }, [display.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  const invalid = dupes.some(Boolean)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (invalid) return
    onStart(tableConfig(names, count))
  }

  return (
    <div className="flex min-h-[100svh] flex-col bg-night">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.04] px-3 text-sm font-semibold transition hover:bg-white/[0.08]">
            <span aria-hidden>←</span>
            <span className="hidden sm:inline">{t('back')}</span>
          </Link>
          <p className="truncate font-display text-lg font-extrabold">
            {t(meta.name)}
            {meta.altName && <span className="ml-2 text-sm font-medium text-muted">· {t(meta.altName)}</span>}
          </p>
        </div>
        <LanguageToggle compact />
      </header>

      <form onSubmit={submit} className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16 lg:py-14">
        <div className="order-2 lg:order-1">
          <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase text-muted sm:text-sm" style={{ letterSpacing: lang === 'hi' ? '0.04em' : '0.28em' }}>
            <span className="h-px w-10 bg-hot" aria-hidden />
            {t('setupKicker')}
          </p>
          <h1 className="font-display font-extrabold leading-[0.95]" style={{ fontSize: 'clamp(2.4rem, 5vw, 4.4rem)', letterSpacing: lang === 'hi' ? 0 : '-0.035em', lineHeight: lang === 'hi' ? 1.15 : 0.95 }}>
            {t('setupTitle')}
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted sm:text-lg">{t('setupBody')}</p>

          {/* player count */}
          <fieldset className="mt-9">
            <legend className="mb-3 text-sm font-semibold">{t('setupCount')}</legend>
            {fixed ? (
              <p className="text-muted">{t('setupFixed', { n: min })}</p>
            ) : (
              <div role="radiogroup" aria-label={t('setupCount')} className="flex flex-wrap gap-2">
                {Array.from({ length: max - min + 1 }, (_, k) => min + k).map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={count === n}
                    onClick={() => setCount(meta.id, n)}
                    className={`relative grid h-12 min-w-12 place-items-center rounded-xl border px-3 text-lg font-bold tabular-nums transition ${
                      count === n ? 'border-hot bg-hot text-night' : 'border-white/15 bg-white/[0.03] hover:border-white/40'
                    }`}
                  >
                    {n}
                    {n === best && (
                      <span className={`absolute -top-2 left-1/2 -translate-x-1/2 rounded-full px-1.5 text-[10px] font-bold uppercase leading-4 ${count === n ? 'bg-ink text-night' : 'bg-white/15 text-ink'}`}>
                        {t('setupBest')}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </fieldset>

          {/* names */}
          <fieldset className="mt-8">
            <legend className="mb-3 text-sm font-semibold">{t('setupNames')}</legend>
            <ol className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: count }, (_, i) => (
                <li key={i} className="relative">
                  <span
                    className="pointer-events-none absolute left-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-xs font-bold text-night"
                    style={{ background: SEAT_COLORS[i % SEAT_COLORS.length] }}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <input
                    value={shown(i)}
                    readOnly={!!FIXED_SEATS[i]}
                    aria-readonly={!!FIXED_SEATS[i] || undefined}
                    onChange={(e) => setName(i, e.target.value)}
                    maxLength={MAX_NAME}
                    placeholder={i === 0 ? t('setupYourName') : suggestion(i)}
                    aria-label={t('setupSeatLabel', { n: i + 1 })}
                    aria-invalid={dupes[i] || undefined}
                    autoComplete="off"
                    spellCheck={false}
                    className={`h-12 w-full rounded-xl border pl-11 pr-24 font-semibold outline-none transition placeholder:font-normal placeholder:text-muted ${
                      FIXED_SEATS[i] ? 'cursor-default border-hot/30 bg-hot/[0.06]' : 'bg-white/[0.04] focus:border-hot focus:bg-white/[0.07]'
                    } ${dupes[i] ? 'border-ruby' : FIXED_SEATS[i] ? '' : 'border-white/12'}`}
                  />
                  {FIXED_SEATS[i] && (
                    <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold uppercase text-ink">
                      <svg aria-hidden viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                        <rect x="5" y="11" width="14" height="10" rx="2" />
                        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                      </svg>
                      {t('setupCreator')}
                    </span>
                  )}
                  {i === 0 && (
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-hot/15 px-2 py-0.5 text-[11px] font-bold uppercase text-gold-bright">
                      {t('setupYou')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
            <p className={`mt-3 min-h-5 text-sm ${invalid ? 'text-ruby' : 'text-muted'}`} role={invalid ? 'alert' : undefined}>
              {invalid ? t('setupDuplicate') : `${t('setupCreatorNote')} ${t('setupClockwise')}`}
            </p>
          </fieldset>

          <button type="submit" disabled={invalid} className="btn-gold mt-6 inline-flex min-h-12 items-center gap-3 rounded-full px-6 text-lg font-bold disabled:cursor-not-allowed disabled:opacity-40">
            {t('setupStart')}
            <span aria-hidden>→</span>
          </button>
        </div>

        <div className="order-1 lg:order-2">
          <TablePreview names={display} />
        </div>
      </form>
    </div>
  )
}

/** Top-down sketch of the table, using the same seat placement as the 3D scene (seat 0 nearest you). */
function TablePreview({ names }: { names: string[] }) {
  const n = names.length
  const W = 520
  const H = 380
  const rx = 190
  const rz = 128
  const pos = (i: number) => {
    const phi = (-i * 2 * Math.PI) / n
    return { x: W / 2 + Math.sin(phi) * rx, y: H / 2 + Math.cos(phi) * rz }
  }
  // Short clockwise arcs between neighbours.
  const arcs = Array.from({ length: n }, (_, i) => {
    const a = (-(i + 0.3) * 2 * Math.PI) / n
    const b = (-(i + 0.7) * 2 * Math.PI) / n
    const p = (t: number) => ({ x: W / 2 + Math.sin(t) * rx * 0.66, y: H / 2 + Math.cos(t) * rz * 0.6 })
    const s = p(a)
    const e = p(b)
    return `M${s.x.toFixed(1)} ${s.y.toFixed(1)} A ${rx * 0.66} ${rz * 0.6} 0 0 1 ${e.x.toFixed(1)} ${e.y.toFixed(1)}`
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[560px]" role="img" aria-label={names.join(', ')}>
      <defs>
        <radialGradient id="felt" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#235a49" />
          <stop offset="100%" stopColor="#123329" />
        </radialGradient>
        <marker id="arrowhead" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#ff4a1c" />
        </marker>
      </defs>
      <rect x={W / 2 - rx + 18} y={H / 2 - rz + 14} width={(rx - 18) * 2} height={(rz - 14) * 2} rx={70} fill="#24170f" />
      <rect x={W / 2 - rx + 30} y={H / 2 - rz + 26} width={(rx - 30) * 2} height={(rz - 26) * 2} rx={58} fill="url(#felt)" />
      <rect x={W / 2 - rx + 46} y={H / 2 - rz + 42} width={(rx - 46) * 2} height={(rz - 42) * 2} rx={44} fill="none" stroke="#ff4a1c" strokeOpacity={0.45} strokeWidth={1.2} />
      {arcs.map((d, i) => (
        <path key={`${n}-${i}`} d={d} fill="none" stroke="#ff4a1c" strokeOpacity={0.7} strokeWidth={1.6} markerEnd="url(#arrowhead)" />
      ))}
      {names.map((name, i) => {
        const p = pos(i)
        const color = SEAT_COLORS[i % SEAT_COLORS.length]
        const below = p.y > H / 2 + 1
        return (
          <motion.g key={i} initial={{ opacity: 0, x: W / 2, y: H / 2 }} animate={{ opacity: 1, x: p.x, y: p.y }} transition={{ type: 'spring', stiffness: 170, damping: 22 }}>
            <circle r={i === 0 ? 21 : 18} fill={color} stroke={i === 0 ? '#f2ede4' : '#0b0a0d'} strokeWidth={i === 0 ? 3 : 2} />
            <text textAnchor="middle" dy="0.36em" fontSize={15} fontWeight={800} fill="#0b0a0d">
              {(name.trim()[0] ?? '?').toUpperCase()}
            </text>
            <text textAnchor="middle" y={below ? 40 : -30} fontSize={15} fontWeight={700} fill="#f2ede4">
              {name.length > 12 ? `${name.slice(0, 11)}…` : name}
            </text>
          </motion.g>
        )
      })}
    </svg>
  )
}
