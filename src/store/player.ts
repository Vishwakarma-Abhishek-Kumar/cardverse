import { create } from 'zustand'
import gsap from 'gsap'

export const SPEEDS = [1, 0.5, 0.25] as const

/** Tutorial playback: current step, auto-play, slow motion, replay. */
interface PlayerState {
  index: number
  total: number
  playing: boolean
  paused: boolean
  speed: number
  replayToken: number
  init: (total: number, start?: number) => void
  go: (i: number) => void
  next: () => void
  prev: () => void
  setPlaying: (p: boolean) => void
  togglePlay: () => void
  cycleSpeed: () => void
  replay: () => void
  restart: () => void
}

const resumeAnimations = () => gsap.globalTimeline.resume()

export const usePlayer = create<PlayerState>((set, get) => ({
  index: 0,
  total: 0,
  playing: false,
  paused: false,
  speed: 1,
  replayToken: 0,
  init: (total, start = 0) => {
    gsap.globalTimeline.timeScale(1).resume()
    set({ total, index: Math.min(start, total - 1), playing: false, paused: false, speed: 1, replayToken: 0 })
  },
  go: (i) => {
    const { total } = get()
    resumeAnimations()
    set({ index: Math.max(0, Math.min(total - 1, i)), paused: false })
  },
  next: () => get().go(get().index + 1),
  prev: () => {
    set({ playing: false })
    get().go(get().index - 1)
  },
  setPlaying: (playing) => {
    if (playing) resumeAnimations()
    set({ playing, paused: false })
  },
  togglePlay: () => {
    const { playing } = get()
    if (playing) {
      // Pause freezes every animation mid-move as well as auto-advance.
      gsap.globalTimeline.pause()
      set({ playing: false, paused: true })
    } else {
      resumeAnimations()
      set({ playing: true, paused: false })
    }
  },
  cycleSpeed: () => {
    const i = SPEEDS.indexOf(get().speed as (typeof SPEEDS)[number])
    const speed = SPEEDS[(i + 1) % SPEEDS.length]
    gsap.globalTimeline.timeScale(speed)
    set({ speed })
  },
  replay: () => {
    resumeAnimations()
    set({ replayToken: get().replayToken + 1, paused: false })
  },
  restart: () => {
    resumeAnimations()
    set({ index: 0, playing: false, paused: false })
  },
}))
