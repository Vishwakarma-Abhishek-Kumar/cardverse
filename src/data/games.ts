import type { L } from '../i18n/types'

export type GameId =
  | 'judgement'
  | 'mendi'
  | 'old-maid'
  | 'poker'
  | 'sequence'
  | 'uno'
  | 'uno-flip'
  | 'uno-no-mercy'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

export type PreviewSpec =
  | { kind: 'fan'; faces: string[]; back?: string }
  | { kind: 'chips'; faces: string[] }
  | { kind: 'board' }
  | { kind: 'flip'; faces: string[]; backs: string[] }

export interface GameMeta {
  id: GameId
  category: 'indian' | 'international'
  name: L
  altName?: L
  description: L
  difficulty: Difficulty
  players: L
  /** Table sizes the tutorial can teach, and the one it suggests. */
  seats: { min: number; max: number; best: number }
  minutes: number
  accent: string
  preview: PreviewSpec
}

export const GAMES: GameMeta[] = [
  {
    id: 'judgement',
    category: 'indian',
    name: { en: 'Judgement', hi: 'जजमेंट' },
    altName: { en: 'Kachhu Phool', hi: 'कच्चू फूल' },
    description: {
      en: 'Predict exactly how many tricks you will win — not one more, not one less — as the trump suit rotates every round.',
      hi: 'अंदाज़ा लगाइए कि आप ठीक कितने हाथ जीतेंगे — न एक ज़्यादा, न एक कम — जबकि हर दौर में तुरुप का रंग बदलता है।',
    },
    difficulty: 'intermediate',
    players: { en: '3–7 (best with 4)', hi: '3–7 (4 सबसे अच्छे)' },
    seats: { min: 3, max: 7, best: 4 },
    minutes: 18,
    accent: '#d4af6a',
    preview: { kind: 'fan', faces: ['S-A', 'D-K', 'C-Q', 'H-J'] },
  },
  {
    id: 'mendi',
    category: 'indian',
    name: { en: 'Mendi', hi: 'मेंडी' },
    altName: { en: 'Mendikot', hi: 'मेंडीकोट' },
    description: {
      en: 'A partnership trick-taking game where every ten is precious. Capture the tens with your partner to win the round.',
      hi: 'साझेदारी वाला खेल जिसमें हर दहला कीमती है। अपने साथी के साथ दहले जीतिए और दौर अपने नाम कीजिए।',
    },
    difficulty: 'intermediate',
    players: { en: '4 (two teams)', hi: '4 (दो टीमें)' },
    seats: { min: 4, max: 4, best: 4 },
    minutes: 16,
    accent: '#c8553d',
    preview: { kind: 'fan', faces: ['S-10', 'H-10', 'D-10', 'C-10'] },
  },
  {
    id: 'old-maid',
    category: 'indian',
    name: { en: 'Old Maid', hi: 'ओल्ड मेड' },
    altName: { en: 'Gadha Chor', hi: 'गधा चोर' },
    description: {
      en: 'Pair up your cards and pass the rest around — just don’t be the one left holding the card nobody can match.',
      hi: 'अपने पत्तों की जोड़ियाँ बनाइए और बाकी आगे बढ़ाइए — बस वह पत्ता आखिर में आपके पास न रह जाए जिसकी कोई जोड़ी नहीं बनती।',
    },
    difficulty: 'beginner',
    players: { en: '3–8 (best with 4)', hi: '3–8 (4 सबसे अच्छे)' },
    seats: { min: 3, max: 8, best: 4 },
    minutes: 15,
    accent: '#e0b354',
    preview: { kind: 'fan', faces: ['H-Q', 'S-Q', 'C-7', 'D-7'] },
  },
  {
    id: 'poker',
    category: 'international',
    name: { en: 'Poker', hi: 'पोकर' },
    altName: { en: "Texas Hold'em", hi: 'टेक्सस होल्डेम' },
    description: {
      en: 'Two private cards, five shared cards and four rounds of betting. Learn every betting round and every hand ranking.',
      hi: 'दो निजी पत्ते, पाँच साझा पत्ते और बोली के चार दौर। हर दौर और हर हाथ की रैंकिंग सीखिए।',
    },
    difficulty: 'advanced',
    players: { en: '2–10', hi: '2–10' },
    seats: { min: 2, max: 10, best: 6 },
    minutes: 20,
    accent: '#3f8f6b',
    preview: { kind: 'chips', faces: ['S-A', 'H-A'] },
  },
  {
    id: 'sequence',
    category: 'international',
    name: { en: 'Sequence', hi: 'सीक्वेंस' },
    description: {
      en: 'Play a card, place a chip on the board and race to build a line of five — while blocking your rivals.',
      hi: 'पत्ता चलिए, बोर्ड पर चिप रखिए और पाँच की कतार बनाने की होड़ में आगे निकलिए — विरोधियों को रोकते हुए।',
    },
    difficulty: 'beginner',
    players: { en: '2–12 (2 or 3 teams)', hi: '2–12 (2 या 3 टीमें)' },
    seats: { min: 2, max: 4, best: 4 },
    minutes: 14,
    accent: '#3b6fd8',
    preview: { kind: 'board' },
  },
  {
    id: 'uno',
    category: 'international',
    name: { en: 'UNO', hi: 'ऊनो' },
    description: {
      en: 'Match by colour or number, unleash action cards and shout “UNO” when you are down to your last card.',
      hi: 'रंग या अंक मिलाइए, एक्शन पत्ते चलिए और आखिरी पत्ता बचने पर “ऊनो” बोलना न भूलिए।',
    },
    difficulty: 'beginner',
    players: { en: '2–10', hi: '2–10' },
    seats: { min: 2, max: 10, best: 4 },
    minutes: 14,
    accent: '#e5383b',
    preview: { kind: 'fan', faces: ['C:red:7', 'C:blue:skip', 'C:green:draw2', 'C:wild:wild4'], back: 'CBACK' },
  },
  {
    id: 'uno-flip',
    category: 'international',
    name: { en: 'UNO Flip', hi: 'ऊनो फ़्लिप' },
    description: {
      en: 'Every card has a Light side and a Dark side. One Flip card turns the whole game — and the penalties get harsher.',
      hi: 'हर पत्ते के दो पहलू हैं — लाइट और डार्क। एक फ़्लिप पत्ता पूरा खेल पलट देता है — और सज़ाएँ कड़ी हो जाती हैं।',
    },
    difficulty: 'intermediate',
    players: { en: '2–10', hi: '2–10' },
    seats: { min: 2, max: 10, best: 4 },
    minutes: 16,
    accent: '#a23bd8',
    preview: {
      kind: 'flip',
      faces: ['F:L:yellow:flip', 'F:L:blue:3', 'F:L:red:draw1'],
      backs: ['F:D:pink:flip', 'F:D:teal:8', 'F:D:orange:draw5'],
    },
  },
  {
    id: 'uno-no-mercy',
    category: 'international',
    name: { en: 'UNO No Mercy', hi: 'ऊनो नो मर्सी' },
    description: {
      en: 'Stack draw penalties, discard whole colours, swap hands on 7 and 0 — and get knocked out at 25 cards.',
      hi: 'सज़ा वाले पत्ते एक के ऊपर एक जोड़िए, पूरा रंग फेंकिए, 7 और 0 पर हाथ बदलिए — और 25 पत्ते होते ही खेल से बाहर।',
    },
    difficulty: 'advanced',
    players: { en: '2–10', hi: '2–10' },
    seats: { min: 2, max: 10, best: 4 },
    minutes: 18,
    accent: '#ff5d1f',
    preview: {
      kind: 'fan',
      faces: ['N:red:draw4', 'N:blue:discardall', 'N:wild:wild10', 'N:green:skipall'],
      back: 'NBACK',
    },
  },
]

export const gameById = (id: string) => GAMES.find((g) => g.id === id)
