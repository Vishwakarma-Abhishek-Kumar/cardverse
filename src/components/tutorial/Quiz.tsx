import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { QuizQuestion } from '../../engine/types'
import { useT } from '../../i18n/useT'
import { useProgress } from '../../store/progress'

/** Knowledge check with explanations for right and wrong answers. */
export function Quiz({ gameId, questions }: { gameId: string; questions: QuizQuestion[] }) {
  const { t } = useT()
  const record = useProgress((s) => s.recordQuiz)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [done, setDone] = useState(false)

  const q = questions[i]
  const answer = (k: number) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.correct) setScore((s) => s + 1)
  }
  const advance = () => {
    if (i + 1 >= questions.length) {
      setDone(true)
      record(gameId, score, questions.length)
    } else {
      setI(i + 1)
      setPicked(null)
    }
  }
  const retry = () => {
    setI(0)
    setPicked(null)
    setScore(0)
    setDone(false)
  }

  if (done) {
    const great = score / questions.length >= 0.8
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-4 text-center">
        <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-white/20 bg-hot/15">
          <span className="font-display text-3xl font-bold text-ink">
            {score}/{questions.length}
          </span>
        </div>
        <h3 className="font-display text-2xl font-semibold">{t('quizDone', { s: score, t: questions.length })}</h3>
        <p className="text-sm text-muted">{great ? t('quizGreat') : t('quizOk')}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button onClick={retry} className="min-h-11 rounded-xl border border-white/20 bg-white/[0.04] px-4 text-sm font-semibold hover:bg-white/[0.08]">
            {t('retryQuiz')}
          </button>
          <Link to="/" className="btn-gold inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold">
            {t('backHome')}
          </Link>
        </div>
      </motion.div>
    )
  }

  // Shuffle-free but rotated option order so the right answer is not always first.
  const order = q.options.map((_, k) => (k + i * 3) % q.options.length)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{t('question', { i: i + 1, n: questions.length })}</span>
        <span className="tabular-nums font-semibold text-gold">★ {score}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-hot transition-all" style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
          <h3 className="font-display text-xl font-semibold leading-snug">{t(q.question)}</h3>
          <div className="space-y-2" role="radiogroup">
            {order.map((k) => {
              const isPicked = picked === k
              const isRight = k === q.correct
              const reveal = picked !== null
              return (
                <button
                  key={k}
                  role="radio"
                  aria-checked={isPicked}
                  onClick={() => answer(k)}
                  disabled={reveal}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                    reveal && isRight
                      ? 'border-jade bg-jade/15 text-ink'
                      : reveal && isPicked
                        ? 'border-ruby bg-ruby/15 text-ink'
                        : reveal
                          ? 'border-line text-muted'
                          : 'border-white/25 bg-white/[0.04] hover:border-white/50 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[11px] ${reveal && isRight ? 'border-jade bg-jade text-night' : reveal && isPicked ? 'border-ruby bg-ruby text-night' : 'border-white/25'}`}>
                    {reveal && isRight ? '✓' : reveal && isPicked ? '✕' : ''}
                  </span>
                  {t(q.options[k])}
                </button>
              )
            })}
          </div>
          {picked !== null && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-xl border p-3 text-sm ${picked === q.correct ? 'border-jade bg-jade/15' : 'border-ruby bg-ruby/15'}`}
              role="status"
            >
              <p className="font-bold">{picked === q.correct ? t('correct') : t('incorrect')}</p>
              <p className="mt-1 text-ink">{t(q.explanation)}</p>
            </motion.div>
          )}
          {picked !== null && (
            <button onClick={advance} className="btn-gold min-h-11 w-full rounded-xl px-4 text-sm font-semibold">
              {i + 1 >= questions.length ? t('seeScore') : t('nextQuestion')}
            </button>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
