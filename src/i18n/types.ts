export type Lang = 'en' | 'hi'

/** A piece of text available in every supported language. */
export interface L {
  en: string
  hi: string
}

export type TemplateVar = string | number | L

/** Same text in both languages (numbers, symbols, proper nouns that never change). */
export const same = (s: string): L => ({ en: s, hi: s })

export function resolve(text: L | string, lang: Lang): string {
  return typeof text === 'string' ? text : text[lang]
}

/** Fill `{name}` placeholders. Variables may themselves be bilingual. */
export function fmt(template: L, lang: Lang, vars: Record<string, TemplateVar> = {}): string {
  return template[lang].replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = vars[key]
    if (v === undefined) return `{${key}}`
    return typeof v === 'object' ? v[lang] : String(v)
  })
}

/** Build a bilingual string from a bilingual template, resolving vars in each language. */
export function fmtL(template: L, vars: Record<string, TemplateVar> = {}): L {
  return { en: fmt(template, 'en', vars), hi: fmt(template, 'hi', vars) }
}

/** Join bilingual fragments with a separator. */
export function joinL(parts: (L | null | undefined | false)[], sep = ' '): L {
  const xs = parts.filter(Boolean) as L[]
  return { en: xs.map((p) => p.en).join(sep), hi: xs.map((p) => p.hi).join(sep) }
}

const HI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९']
/** Hindi UIs commonly use Western digits; keep them for readability but expose Devanagari if wanted. */
export const devanagariDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => HI_DIGITS[Number(d)])
