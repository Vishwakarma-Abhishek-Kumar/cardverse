import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import gsap from 'gsap'
import { useSettings } from '../../store/settings'

/**
 * The "dive": a card springs from where you clicked, flips and grows until it covers the
 * screen, the route changes underneath it, then it melts away to reveal the table while the
 * tutorial camera swoops down. One overlay serves every link that uses it.
 */
interface DiveState {
  run: { x: number; y: number; to: string; n: number } | null
  start: (x: number, y: number, to: string) => void
  clear: () => void
}

export const useDiveStore = create<DiveState>((set) => ({
  run: null,
  start: (x, y, to) => set((s) => ({ run: { x, y, to, n: (s.run?.n ?? 0) + 1 } })),
  clear: () => set({ run: null }),
}))

/** Returns a click handler that dives into `to` instead of navigating plainly. */
export function useDive() {
  const start = useDiveStore((s) => s.start)
  const reduced = useSettings((s) => s.reducedMotion)
  const navigate = useNavigate()
  return (e: React.MouseEvent | React.KeyboardEvent, to: string, delay = 0) => {
    if ('button' in e && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey)) return
    e.preventDefault()
    if (reduced) {
      navigate(to)
      return
    }
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const x = 'clientX' in e && e.clientX ? e.clientX : r.left + r.width / 2
    const y = 'clientY' in e && e.clientY ? e.clientY : r.top + r.height / 2
    window.setTimeout(() => start(x, y, to), delay)
  }
}

const W = 120
const H = 168

export function DiveOverlay() {
  const run = useDiveStore((s) => s.run)
  const clear = useDiveStore((s) => s.clear)
  const navigate = useNavigate()
  // The router hands out a new navigate() on every location change; keep the latest in a ref
  // so the cover animation is not restarted by the navigation it triggers.
  const nav = useRef(navigate)
  nav.current = navigate
  const location = useLocation()
  const card = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const arrived = useRef<string | null>(null)

  // Phase 1: the card grows from the click and covers the screen, then we navigate.
  useEffect(() => {
    if (!run || !card.current || !veil.current) return
    arrived.current = null
    const cover = Math.max(innerWidth / W, innerHeight / H) * 1.35
    const tl = gsap.timeline()
    gsap.set(veil.current, { opacity: 0, display: 'block' })
    gsap.set(card.current, { x: run.x - W / 2, y: run.y - H / 2, scale: 0.25, rotateY: 0, rotateZ: -8, opacity: 1, display: 'block' })
    tl.to(card.current, { scale: 1.1, rotateZ: 0, duration: 0.28, ease: 'back.out(2)' })
      .to(card.current, { rotateY: 180, duration: 0.42, ease: 'power2.inOut' }, '-=0.02')
      .to(card.current, { x: innerWidth / 2 - W / 2, y: innerHeight / 2 - H / 2, scale: cover, duration: 0.55, ease: 'power3.in' }, '-=0.2')
      .to(veil.current, { opacity: 1, duration: 0.2 }, '-=0.12')
      .add(() => {
        arrived.current = run.to
        nav.current(run.to)
        window.scrollTo(0, 0)
      })
    return () => {
      tl.kill()
    }
  }, [run])

  // Phase 2: once the new page is mounted, lift the veil.
  useEffect(() => {
    if (!run || arrived.current !== location.pathname || !veil.current || !card.current) return
    const tl = gsap.timeline({ delay: 0.35, onComplete: clear })
    tl.set(card.current, { display: 'none' }).to(veil.current, { opacity: 0, duration: 0.7, ease: 'power2.out' }).set(veil.current, { display: 'none' })
    return () => {
      tl.kill()
    }
  }, [location.pathname, run, clear])

  return (
    <div className="pointer-events-none fixed inset-0 z-[200]" aria-hidden style={{ perspective: 900 }}>
      <div ref={veil} className="absolute inset-0 hidden" style={{ background: '#0b0a0d' }} />
      <div
        ref={card}
        className="absolute left-0 top-0 hidden"
        style={{ width: W, height: H, transformStyle: 'preserve-3d', transformOrigin: '50% 50%' }}
      >
        {/* front: paper face with a vermilion pip */}
        <div
          className="absolute inset-0 grid place-items-center rounded-[10px]"
          style={{ background: '#f2ede4', backfaceVisibility: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.6)' }}
        >
          <span style={{ width: 34, height: 48, background: '#ff4a1c', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' }} />
        </div>
        {/* back: the ink deck back */}
        <div
          className="absolute inset-0 grid place-items-center rounded-[10px]"
          style={{ background: '#121015', border: '1.5px solid #ff4a1c', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
        >
          <span style={{ width: 22, height: 32, background: '#ff4a1c', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)' }} />
        </div>
      </div>
    </div>
  )
}
