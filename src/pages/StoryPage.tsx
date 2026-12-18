import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Lenis from 'lenis'
import { GAMES } from '../data/games'
import { useT } from '../i18n/useT'
import type { UiKey } from '../i18n/ui'
import { useSettings } from '../store/settings'
import { progressPercent, useProgress } from '../store/progress'
import { supportsWebGL } from '../lib/webgl'
import { signatureFace, story } from '../components/story/storyState'
import { FestiveBackdrop } from '../components/story/Festive'
import { useDive } from '../components/story/Dive'

const DeckScene = lazy(() => import('../components/story/DeckScene'))

const INK = '#0b0a0d'
const PAPER = '#f2ede4'
const HOT = '#ff4a1c'
const MARIGOLD = '#ffb02e'
const STRETCH_FONT = "'Bricolage Grotesque Variable', sans-serif"

function useViewport() {
  const read = () => ({
    portrait: window.innerWidth < window.innerHeight,
    lowPower: window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 8) <= 4,
    finePointer: window.matchMedia('(pointer: fine)').matches,
  })
  const [vp, setVp] = useState(read)
  useEffect(() => {
    const on = () => setVp(read())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return vp
}

const HOW: { n: string; title: UiKey; body: UiKey }[] = [
  { n: '01', title: 'how1Title', body: 'how1Body' },
  { n: '02', title: 'how2Title', body: 'how2Body' },
  { n: '03', title: 'how3Title', body: 'how3Body' },
]

export default function StoryPage() {
  const { t, lang } = useT()
  const setLang = useSettings((s) => s.setLang)
  const reduced = useSettings((s) => s.reducedMotion)
  const progress = useProgress((s) => s.games)
  const { portrait, lowPower, finePointer } = useViewport()
  const webgl = supportsWebGL()
  const customCursor = finePointer && !reduced
  const dive = useDive()

  const hero = useRef<HTMLElement>(null)
  const copy = useRef<HTMLDivElement>(null)
  const spiralCopy = useRef<HTMLDivElement>(null)
  const scrollHint = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const preview = useRef<HTMLImageElement>(null)
  const labels = useRef<(HTMLElement | null)[]>([])
  const lenis = useRef<Lenis | null>(null)
  const mouse = useRef({ x: innerWidth / 2, y: innerHeight / 2, rx: innerWidth / 2, ry: innerHeight / 2, hot: 0, hotT: 0, pv: 0, pvT: 0 })
  const [faces, setFaces] = useState<Record<string, string>>({})

  story.reduced = reduced
  useEffect(() => {
    story.dive = -1
  }, [])

  // Card faces for the index hover previews, drawn once the page is idle.
  useEffect(() => {
    const id = window.setTimeout(() => {
      import('../three/cardTextures').then((m) => setFaces(Object.fromEntries(GAMES.map((g) => [g.id, m.getFaceDataUrl(signatureFace(g))]))))
    }, 600)
    return () => window.clearTimeout(id)
  }, [])

  // Smooth scrolling (skipped when the learner prefers reduced motion).
  useEffect(() => {
    if (reduced) return
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 })
    lenis.current = l
    let id = requestAnimationFrame(function raf(time) {
      l.raf(time)
      id = requestAnimationFrame(raf)
    })
    return () => {
      cancelAnimationFrame(id)
      l.destroy()
      lenis.current = null
    }
  }, [reduced])

  // One loop drives every DOM effect: scroll progress, headline width, beat copy, cursor, preview.
  useEffect(() => {
    const m = mouse.current
    const onMove = (e: PointerEvent) => {
      m.x = e.clientX
      m.y = e.clientY
      story.px = (e.clientX / innerWidth) * 2 - 1
      story.py = -((e.clientY / innerHeight) * 2 - 1)
      m.hotT = (e.target as HTMLElement).closest('a,button') ? 1 : 0
    }
    window.addEventListener('pointermove', onMove)
    let id = 0
    const tick = () => {
      // Opening screen: the fan first; scrolling peels the cards into the spiral.
      const el = hero.current
      if (el && el.offsetHeight > innerHeight) {
        const r = el.getBoundingClientRect()
        const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))
        story.target = p
        const out = Math.min(1, Math.max(0, p / 0.12))
        if (copy.current) {
          copy.current.style.opacity = String(1 - out)
          copy.current.style.transform = `translateY(${(-out * 70).toFixed(1)}px)`
          copy.current.style.visibility = out >= 1 ? 'hidden' : 'visible'
        }
        if (scrollHint.current) scrollHint.current.style.opacity = String(1 - Math.min(1, p / 0.04))
        if (spiralCopy.current) {
          const o = Math.min(1, Math.max(0, (p - 0.4) / 0.12)) * (1 - Math.min(1, Math.max(0, (p - 0.86) / 0.1)))
          spiralCopy.current.style.opacity = String(o)
          spiralCopy.current.style.transform = `translateY(${((1 - o) * 30).toFixed(1)}px)`
        }
      }
      if (ring.current && dot.current) {
        m.rx += (m.x - m.rx) * 0.16
        m.ry += (m.y - m.ry) * 0.16
        m.hot += (m.hotT - m.hot) * 0.18
        const tilt = Math.max(-18, Math.min(18, (m.x - m.rx) * 0.4))
        ring.current.style.transform = `translate(${m.rx}px, ${m.ry}px) translate(-50%, -50%) rotate(${tilt.toFixed(1)}deg) scale(${(1 + m.hot * 0.7).toFixed(3)})`
        ring.current.style.backgroundColor = `rgba(255, 74, 28, ${(m.hot * 0.9).toFixed(3)})`
        dot.current.style.transform = `translate(${m.x}px, ${m.y}px) translate(-50%, -50%)`
        dot.current.style.opacity = String(1 - m.hot)
      }
      if (preview.current) {
        m.pv += (m.pvT - m.pv) * 0.2
        const tilt = Math.max(-14, Math.min(14, (m.x - m.rx) * 0.6))
        preview.current.style.opacity = m.pv.toFixed(3)
        preview.current.style.transform = `translate(${m.rx + 36}px, ${m.ry - 110}px) rotate(${(6 + tilt).toFixed(1)}deg) scale(${(0.85 + m.pv * 0.15).toFixed(3)})`
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(id)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  const hi = lang === 'hi'
  const display = hi ? "'Mukta', sans-serif" : STRETCH_FONT
  const scrollToId = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6 })
    else el.scrollIntoView()
  }
  const showPreview = (gameId: string | null) => {
    if (!finePointer || !preview.current) return
    if (gameId && faces[gameId]) {
      preview.current.src = faces[gameId]
      mouse.current.pvT = 1
    } else mouse.current.pvT = 0
  }

  return (
    <div
      className={customCursor ? 'cursor-none [&_a]:cursor-none [&_button]:cursor-none' : ''}
      style={{ background: INK, color: PAPER }}
    >
      {/* ================= OPENING: eight decks fanned above the headline ================= */}
      <section ref={hero} className="relative" style={{ height: webgl ? '280vh' : 'auto' }} aria-label="CARDVERSE">
        <div className={`${webgl ? 'sticky top-0 h-[100svh]' : 'relative h-[100svh]'} min-h-[620px] overflow-hidden`}>
        <FestiveBackdrop />
        {webgl ? (
          <div className="absolute inset-0">
            <Suspense fallback={null}>
              <DeckScene labels={labels} portrait={portrait} lowPower={lowPower} />
            </Suspense>
          </div>
        ) : (
          <FlatFan faces={faces} portrait={portrait} />
        )}

        <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-5 py-5 sm:px-10">
          <Link to="/" className="text-lg font-extrabold tracking-[0.02em] sm:text-xl" style={{ fontFamily: STRETCH_FONT, fontStretch: '100%' }} lang="en">
            CARDVERSE<span style={{ color: MARIGOLD }}>.</span>
          </Link>
          <LangSwitch lang={lang} onPick={setLang} label={t('language')} />
        </header>

        {/* game names under each deck: every table at a glance */}
        {webgl && (
          <div className="pointer-events-none absolute inset-0 z-20">
            {GAMES.map((g, k) => (
              <Link
                key={g.id}
                ref={(el) => void (labels.current[k] = el)}
                to={`/learn/${g.id}`}
                onClick={(e) => {
                  story.dive = k
                  dive(e, `/learn/${g.id}`, 280)
                }}
                onMouseEnter={() => (story.hover = k)}
                onMouseLeave={() => (story.hover = -1)}
                onFocus={() => (story.hover = k)}
                onBlur={() => (story.hover = -1)}
                className={`pointer-events-auto absolute left-0 top-0 flex flex-col items-center rounded-lg pb-1 pt-2 text-center opacity-0 outline-offset-2 ${portrait ? 'w-[5.2rem]' : 'w-[7.5rem]'}`}
                style={{ textShadow: '0 1px 12px rgba(30,7,13,0.9)' }}
              >
                <span className={`font-bold leading-tight ${portrait ? 'text-[12px]' : 'text-[15px]'}`}>{t(g.name)}</span>
                <span className={`mt-0.5 opacity-65 ${portrait ? 'text-[10px]' : 'text-xs'}`}>{t(g.players)}</span>
              </Link>
            ))}
          </div>
        )}

        {/* headline + the one obvious button */}
        <div ref={copy} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-5 pb-[7svh] text-center will-change-transform">
          <div className="cv-hero-in flex flex-col items-center">
            <p className="mb-4 text-xs font-semibold uppercase sm:text-sm" style={{ letterSpacing: hi ? '0.04em' : '0.28em', color: MARIGOLD }}>
              ✦ {t('storyKicker')} ✦
            </p>
            <h1
              className="font-extrabold uppercase"
              style={{
                fontFamily: display,
                fontSize: hi ? 'clamp(2.2rem, 6vw, 5.4rem)' : 'clamp(2.4rem, 6.4vw, 6.2rem)',
                lineHeight: hi ? 1.1 : 0.88,
                letterSpacing: hi ? 0 : '-0.035em',
                fontStretch: '82%',
                textShadow: '0 4px 40px rgba(30,7,13,0.8)',
              }}
            >
              <span className="block">{t('heroLine1')}</span>
              <span className="block" style={{ color: MARIGOLD }}>
                {t('heroLine2')}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base opacity-80 sm:text-lg">{t('storyDealt')}</p>
            <button
              onClick={() => scrollToId('games')}
              className="pointer-events-auto group mt-7 inline-flex min-h-14 items-center gap-3 rounded-full py-2 pl-7 pr-2 text-lg font-bold shadow-[0_12px_40px_rgba(255,122,26,0.35)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ffb02e]"
              style={{ background: `linear-gradient(135deg, ${MARIGOLD}, ${HOT})`, color: '#1e070d' }}
            >
              {t('heroCta')}
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1e070d] text-[#ffb02e] transition-transform group-hover:translate-y-0.5" aria-hidden>
                ↓
              </span>
            </button>
          </div>
        </div>

        {/* while the cards spiral */}
        {webgl && (
          <div ref={spiralCopy} className="pointer-events-none absolute inset-x-5 bottom-24 z-10 max-w-xl opacity-0 sm:inset-x-10 sm:bottom-28">
            <div className="absolute -inset-x-24 -inset-y-20 -z-10" style={{ background: 'radial-gradient(closest-side, rgba(30,7,13,0.9), transparent)' }} aria-hidden />
            <div style={{ textShadow: '0 2px 30px rgba(30,7,13,0.95)' }}>
              <p className="text-3xl font-bold leading-[1.1] sm:text-5xl" style={{ fontFamily: display, letterSpacing: hi ? 0 : '-0.02em' }}>
                {t('storyLanguages')}
              </p>
            </div>
          </div>
        )}

        {webgl && (
          <div ref={scrollHint} className="pointer-events-none absolute bottom-6 right-5 z-10 hidden items-center gap-3 text-sm font-semibold opacity-80 sm:right-10 sm:flex">
            <span className="relative block h-9 w-[22px] rounded-full border-2 border-current" aria-hidden>
              <span className="absolute left-1/2 top-1.5 h-2 w-[3px] -translate-x-1/2 rounded-full bg-current motion-safe:animate-bounce" />
            </span>
            {t('storyScroll')}
          </div>
        )}
        </div>
      </section>

      {/* ================= INDEX: every table, editorial list ================= */}
      <section id="games" className="relative mx-auto max-w-[1400px] scroll-mt-6 px-5 pb-28 pt-28 sm:px-10 sm:pt-40">
        <SectionHead kicker={t('storyIndexKicker')} title={t('storyIndexTitle')} count="08" display={display} hi={hi} />
        <ol className="mt-14 border-t border-white/12" onMouseLeave={() => showPreview(null)}>
          {GAMES.map((g, i) => {
            const pct = progressPercent(progress[g.id])
            return (
              <li key={g.id} className="border-b border-white/12">
                <Link
                  to={`/learn/${g.id}`}
                  onClick={(e) => dive(e, `/learn/${g.id}`)}
                  onMouseEnter={() => showPreview(g.id)}
                  onFocus={() => showPreview(null)}
                  className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 gap-y-1 py-6 sm:grid-cols-[4rem_1fr_10rem_9rem_3rem] sm:py-8"
                >
                  <span className="self-start pt-2 text-sm font-semibold tabular-nums opacity-40 transition-colors group-hover:text-[#ff4a1c] group-hover:opacity-100 sm:self-center sm:pt-0" lang="en">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0">
                    <span
                      className="block font-extrabold uppercase leading-[0.95] transition-[font-stretch,color,letter-spacing] duration-500 group-hover:text-[#ff4a1c]"
                      style={{ fontFamily: display, fontSize: hi ? 'clamp(1.9rem, 4.6vw, 4rem)' : 'clamp(2rem, 5.2vw, 4.8rem)', letterSpacing: hi ? 0 : '-0.03em', fontStretch: '78%' }}
                      data-stretch
                    >
                      {t(g.name)}
                    </span>
                    {g.altName && <span className="mt-1.5 block text-sm opacity-60 sm:text-base">{t(g.altName)}</span>}
                  </span>
                  <span className="col-start-2 text-sm opacity-70 sm:col-start-auto sm:text-base">{t(g.players)}</span>
                  <span className="col-start-2 flex items-center gap-2 text-sm opacity-70 sm:col-start-auto sm:text-base">
                    <Dots level={g.difficulty} />
                    {t(g.difficulty)}
                    {pct > 0 && (
                      <span className="ml-1 rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: HOT, color: INK }}>
                        {pct}%
                      </span>
                    )}
                  </span>
                  <span
                    className="col-start-3 row-start-1 grid h-11 w-11 place-items-center justify-self-end rounded-full border border-white/20 transition-all duration-300 group-hover:rotate-[-45deg] group-hover:border-[#ff4a1c] group-hover:bg-[#ff4a1c] group-hover:text-[#0b0a0d] sm:col-start-auto sm:row-start-auto"
                    aria-hidden
                  >
                    →
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      {/* ================= TICKER ================= */}
      <div className="overflow-hidden border-y border-white/12 py-6" aria-hidden>
        <div className="marquee">
          {[0, 1].map((rep) => (
            <div key={rep} className="flex shrink-0 items-center">
              {GAMES.flatMap((g) => [g.name, g.altName ?? g.name]).map((n, i) => (
                <span key={i} className="flex items-center whitespace-nowrap font-extrabold uppercase" style={{ fontSize: 'clamp(2rem, 5vw, 4rem)' }}>
                  <span className="px-6" style={{ fontFamily: i % 2 ? "'Mukta', sans-serif" : STRETCH_FONT, opacity: i % 2 ? 0.35 : 1 }}>
                    {i % 2 ? n.hi : n.en}
                  </span>
                  <span style={{ color: HOT }}>◆</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ================= HOW IT TEACHES ================= */}
      <section id="how" className="mx-auto grid max-w-[1400px] gap-14 px-5 py-28 sm:px-10 sm:py-40 lg:grid-cols-[1fr_1.1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHead kicker={t('storyHowKicker')} title={t('storyHowTitle')} display={display} hi={hi} />
        </div>
        <ol className="space-y-16 sm:space-y-24">
          {HOW.map((h) => (
            <motion.li
              key={h.n}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-15%' }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-[auto_1fr] gap-6 sm:gap-10"
            >
              <span className="font-extrabold leading-none tabular-nums" style={{ fontFamily: STRETCH_FONT, fontSize: 'clamp(3.5rem, 8vw, 7rem)', color: HOT, fontStretch: '75%' }} lang="en">
                {h.n}
              </span>
              <div className="pt-2">
                <h3 className="text-2xl font-bold sm:text-3xl" style={{ fontFamily: display, letterSpacing: hi ? 0 : '-0.02em' }}>
                  {t(h.title)}
                </h3>
                <p className="mt-3 max-w-lg text-lg leading-relaxed opacity-70">{t(h.body)}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="relative overflow-hidden border-t border-white/12 px-5 pb-10 pt-24 sm:px-10 sm:pt-32">
        <div className="mx-auto max-w-[1400px]">
          <button onClick={() => scrollToId('games')} className="group block text-left">
            <span
              className="block font-extrabold uppercase leading-[0.85] transition-colors duration-300 group-hover:text-[#ff4a1c]"
              style={{ fontFamily: display, fontSize: hi ? 'clamp(3.5rem, 13vw, 12rem)' : 'clamp(4rem, 15vw, 15rem)', letterSpacing: hi ? 0 : '-0.045em', fontStretch: '80%' }}
            >
              {t('storyDealMeIn')}
            </span>
            <span className="mt-6 inline-flex items-center gap-3 text-lg font-semibold">
              <span className="grid h-11 w-11 place-items-center rounded-full transition-transform group-hover:-rotate-45" style={{ background: HOT, color: INK }} aria-hidden>
                →
              </span>
              {t('storyFooterCta')}
            </span>
          </button>

          <div className="mt-24 grid gap-8 border-t border-white/12 pt-8 text-sm sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-4">
              <p className="max-w-2xl leading-relaxed opacity-55">{t('footerNote')}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 opacity-85">
                <span>{t('madeBy')}</span>
                <span className="opacity-40" aria-hidden>
                  ·
                </span>
                <a href="https://www.instagram.com/console.log_starlord/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold transition-colors hover:text-[#ff4a1c]">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4.2" />
                    <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none" />
                  </svg>
                  console.log_starlord
                  <span className="sr-only"> (Instagram, opens in a new tab)</span>
                </a>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <LangSwitch lang={lang} onPick={setLang} label={t('language')} />
              <button
                onClick={() => (lenis.current ? lenis.current.scrollTo(0, { duration: 2 }) : window.scrollTo(0, 0))}
                className="min-h-11 rounded-full border border-white/20 px-4 font-semibold transition-colors hover:border-[#ff4a1c] hover:text-[#ff4a1c]"
              >
                ↑ {t('storyBackTop')}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* floating card preview for the index */}
      {finePointer && (
        <img ref={preview} alt="" aria-hidden className="pointer-events-none fixed left-0 top-0 z-[90] w-[150px] rounded-[10px] opacity-0 shadow-[0_30px_80px_rgba(0,0,0,0.7)]" />
      )}

      {/* card-shaped cursor */}
      {customCursor && (
        <>
          <div ref={ring} className="pointer-events-none fixed left-0 top-0 z-[100] h-9 w-[26px] rounded-[5px] border-[1.5px]" style={{ borderColor: HOT, mixBlendMode: 'difference' }} aria-hidden />
          <div ref={dot} className="pointer-events-none fixed left-0 top-0 z-[100] h-1.5 w-1.5 rounded-full" style={{ background: PAPER }} aria-hidden />
        </>
      )}
    </div>
  )
}

/** No-WebGL fallback: the same eight signature cards, fanned in plain CSS. */
function FlatFan({ faces, portrait }: { faces: Record<string, string>; portrait: boolean }) {
  const w = portrait ? 64 : 104
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[22%] z-10 flex justify-center" aria-hidden>
      <div className="relative" style={{ width: w * 6, height: w * 1.6 }}>
        {GAMES.map((g, k) => {
          const c = k - 3.5
          return faces[g.id] ? (
            <img
              key={g.id}
              src={faces[g.id]}
              alt=""
              className="absolute left-1/2 top-0 rounded-[8px] shadow-[0_18px_40px_rgba(0,0,0,0.5)]"
              style={{ width: w, transformOrigin: '50% 300%', transform: `translateX(-50%) rotate(${c * 8}deg)` }}
            />
          ) : null
        })}
      </div>
    </div>
  )
}

function SectionHead({ kicker, title, count, display, hi }: { kicker: string; title: string; count?: string; display: string; hi: boolean }) {
  return (
    <div className="flex items-end justify-between gap-6">
      <div>
        <p className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase opacity-70 sm:text-sm" style={{ letterSpacing: hi ? '0.04em' : '0.28em' }}>
          <span className="h-px w-10" style={{ background: HOT }} aria-hidden />
          {kicker}
        </p>
        <h2 className="max-w-3xl font-extrabold leading-[0.95]" style={{ fontFamily: display, fontSize: 'clamp(2.4rem, 5.5vw, 5.2rem)', letterSpacing: hi ? 0 : '-0.035em', lineHeight: hi ? 1.15 : 0.95 }}>
          {title}
        </h2>
      </div>
      {count && (
        <span className="hidden font-extrabold leading-none tabular-nums opacity-15 sm:block" style={{ fontFamily: STRETCH_FONT, fontSize: 'clamp(4rem, 10vw, 9rem)', fontStretch: '75%' }} lang="en" aria-hidden>
          {count}
        </span>
      )}
    </div>
  )
}

function Dots({ level }: { level: 'beginner' | 'intermediate' | 'advanced' }) {
  const n = level === 'beginner' ? 1 : level === 'intermediate' ? 2 : 3
  return (
    <span className="flex gap-1" aria-hidden>
      {[1, 2, 3].map((d) => (
        <span key={d} className="h-1.5 w-1.5 rounded-full" style={{ background: d <= n ? HOT : 'rgba(242,237,228,0.2)' }} />
      ))}
    </span>
  )
}

function LangSwitch({ lang, onPick, label }: { lang: 'en' | 'hi'; onPick: (l: 'en' | 'hi') => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full border border-white/25 p-1">
      {(['en', 'hi'] as const).map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={lang === l}
          lang={l}
          onClick={() => onPick(l)}
          className="min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors"
          style={lang === l ? { background: PAPER, color: INK } : { color: PAPER }}
        >
          {l === 'en' ? 'EN' : 'हिन्दी'}
        </button>
      ))}
    </div>
  )
}
