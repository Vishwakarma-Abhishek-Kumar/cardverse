import type { L } from '../../i18n/types'
import type { Face } from './rules'

export const COLOR_NAME: Record<string, L> = {
  red: { en: 'Red', hi: 'लाल' },
  yellow: { en: 'Yellow', hi: 'पीला' },
  green: { en: 'Green', hi: 'हरा' },
  blue: { en: 'Blue', hi: 'नीला' },
  pink: { en: 'Pink', hi: 'गुलाबी' },
  teal: { en: 'Teal', hi: 'फ़िरोज़ी' },
  orange: { en: 'Orange', hi: 'नारंगी' },
  purple: { en: 'Purple', hi: 'बैंगनी' },
  wild: { en: 'Wild', hi: 'वाइल्ड' },
}

const VALUE_NAME: Record<string, L> = {
  skip: { en: 'Skip', hi: 'स्किप' },
  reverse: { en: 'Reverse', hi: 'रिवर्स' },
  draw1: { en: 'Draw One', hi: '+1' },
  draw2: { en: 'Draw Two', hi: '+2' },
  draw4: { en: 'Draw Four', hi: '+4' },
  draw5: { en: 'Draw Five', hi: '+5' },
  flip: { en: 'Flip', hi: 'फ़्लिप' },
  skipall: { en: 'Skip Everyone', hi: 'सबको स्किप' },
  discardall: { en: 'Discard All', hi: 'सब फेंको' },
  wild: { en: 'Wild', hi: 'वाइल्ड' },
  wild2: { en: 'Wild Draw Two', hi: 'वाइल्ड +2' },
  wild4: { en: 'Wild Draw Four', hi: 'वाइल्ड +4' },
  wild6: { en: 'Wild Draw Six', hi: 'वाइल्ड +6' },
  wild10: { en: 'Wild Draw Ten', hi: 'वाइल्ड +10' },
  wildrev4: { en: 'Wild Reverse Draw Four', hi: 'वाइल्ड रिवर्स +4' },
  wildcolor: { en: 'Wild Draw Colour', hi: 'वाइल्ड — रंग आने तक खींचो' },
  roulette: { en: 'Wild Colour Roulette', hi: 'वाइल्ड रंग रूलेट' },
}

export const valueName = (v: string): L => VALUE_NAME[v] ?? { en: v, hi: v }

/** "Red 7", "Blue Skip", "Wild Draw Four" / "लाल 7", "नीला स्किप", "वाइल्ड +4". */
export function faceName(f: Face): L {
  if (f.color === 'wild') return valueName(f.value)
  const c = COLOR_NAME[f.color]
  const v = /^\d$/.test(f.value) ? { en: f.value, hi: f.value } : valueName(f.value)
  return { en: `${c.en} ${v.en}`, hi: `${c.hi} ${v.hi}` }
}
