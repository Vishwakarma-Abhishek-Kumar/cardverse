import { AnimatePresence, motion } from 'framer-motion'
import type { TutorialDefinition, TutorialStep } from '../../engine/types'
import { useT } from '../../i18n/useT'
import type { UiKey } from '../../i18n/ui'
import { Quiz } from './Quiz'

const TONE: Record<string, string> = {
  gold: 'text-gold-bright',
  green: 'text-jade',
  red: 'text-ruby',
  neutral: 'text-ink',
}

/** Right-hand explanation panel: rule, why it happens, what happens next. */
export function InstructionPanel({ def, step, index, total }: { def: TutorialDefinition; step: TutorialStep; index: number; total: number }) {
  const { t } = useT()
  const isQuiz = step.chapter === 'quiz'
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-5 pt-5 text-xs">
        <span className="rounded-full bg-hot/15 px-3 py-1 font-semibold uppercase tracking-[0.14em] text-gold-bright">
          {t(`ch_${step.chapter}` as UiKey)}
        </span>
        <span className="tabular-nums text-muted">{t('stepOf', { i: index + 1, n: total })}</span>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-5 pb-5 pt-3" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            <h2 className="font-display text-2xl font-bold leading-snug text-ink">{t(step.title)}</h2>
            {isQuiz ? (
              <>
                <p className="text-sm text-muted">{t('quizIntro')}</p>
                <Quiz gameId={def.gameId} questions={def.quiz} />
              </>
            ) : (
              <>
                <p className="text-[15px] leading-relaxed text-ink">{t(step.body)}</p>

                {step.snapshot.facts && step.snapshot.facts.length > 0 && (
                  <dl className="grid grid-cols-1 gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-sm">
                    {step.snapshot.facts.map((f, i) => (
                      <div key={i} className="flex items-baseline justify-between gap-3">
                        <dt className="text-muted">{t(f.label)}</dt>
                        <dd className={`text-right font-semibold ${TONE[f.tone ?? 'neutral']}`}>{t(f.value)}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {step.snapshot.scoreboard && (
                  <div className="overflow-hidden rounded-2xl border border-white/20">
                    <div className="bg-ink px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-night">{t(step.snapshot.scoreboard.title)}</div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-muted">
                          <th className="px-3 py-1 text-left font-medium" />
                          {step.snapshot.scoreboard.columns.map((c, i) => (
                            <th key={i} className="px-2 py-1 text-right font-medium">
                              {t(c)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {step.snapshot.scoreboard.rows.map((r, i) => (
                          <tr key={i} className={`border-t border-line/60 ${r.highlight ? 'bg-hot/15 font-semibold text-gold-bright' : ''}`}>
                            <td className="px-3 py-1.5 font-semibold">{t(r.label)}</td>
                            {r.values.map((v, j) => (
                              <td key={j} className="px-2 py-1.5 text-right tabular-nums">
                                {typeof v === 'string' ? v : t(v)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {step.why && (
                  <section className="rounded-2xl border border-hot/30 bg-hot/10 p-3.5">
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-gold-bright">{t('why')}</h3>
                    <p className="text-sm leading-relaxed text-ink">{t(step.why)}</p>
                  </section>
                )}
                {step.tip && (
                  <section className="rounded-2xl border border-jade/30 bg-jade/10 p-3.5">
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-jade">{t('tip')}</h3>
                    <p className="text-sm leading-relaxed text-ink">{t(step.tip)}</p>
                  </section>
                )}
                {step.result && (
                  <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">{t('result')}</h3>
                    <p className="text-sm leading-relaxed text-ink">{t(step.result)}</p>
                  </section>
                )}
                {step.interaction && <p className="text-xs font-medium text-gold">☝ {t('cardHint')}</p>}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
