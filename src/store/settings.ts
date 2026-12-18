import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Lang } from '../i18n/types'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

interface SettingsState {
  lang: Lang
  reducedMotion: boolean
  setLang: (lang: Lang) => void
  toggleLang: () => void
  setReducedMotion: (v: boolean) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set, get) => ({
      lang: 'en',
      reducedMotion: prefersReducedMotion(),
      setLang: (lang) => set({ lang }),
      toggleLang: () => set({ lang: get().lang === 'en' ? 'hi' : 'en' }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
    }),
    { name: 'cardverse-settings' },
  ),
)
