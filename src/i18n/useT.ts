import { useCallback } from 'react'
import { useSettings } from '../store/settings'
import { fmt, type L, type TemplateVar } from './types'
import { ui, type UiKey } from './ui'

/** Returns a translator bound to the current language. Accepts a UI key or any bilingual text. */
export function useT() {
  const lang = useSettings((s) => s.lang)
  const t = useCallback(
    (text: UiKey | L, vars?: Record<string, TemplateVar>) =>
      fmt(typeof text === 'string' ? ui[text] : text, lang, vars),
    [lang],
  )
  return { t, lang }
}
