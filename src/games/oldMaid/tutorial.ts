/**
 * Old Maid / Gadha Chor tutorial. Turns the pure rules simulation into tutorial steps:
 * snapshots of the table plus bilingual narration for every step.
 */
import { fmtL, joinL, type L } from '../../i18n/types'
import {
  SEAT_COLORS,
  listNames,
  people,
  scaleCamera,
  tableGeometry,
  type Person,
  type TableConfig,
  type TableGeometry,
} from '../../engine/table'
import type {
  CardCast,
  CameraSpec,
  CardState,
  Highlight,
  SeatState,
  Snapshot,
  TutorialDefinition,
  TutorialStep,
  Vec3,
} from '../../engine/types'
import {
  CAMERA,
  TABLE_Y,
  avatarPos,
  fan,
  local,
  merge,
  patch,
  pile,
  row,
  stack,
  stagger,
  type SeatFrame,
} from '../../engine/layout'
import {
  cardName,
  createDeck,
  rankName,
  rankOf,
  rankPlural,
  type CardCode,
  type Rank,
} from '../shared/standard'
import { nextActive, simulate, sortHand, DEFAULT_CONFIG, type OldMaidGame } from './rules'
import { quiz } from './quiz'

// ------------------------------------------------------------------ cast & table

/**
 * The table this lesson is being built for. Set once at the start of buildOldMaid(); every
 * helper below reads it, so the same scenes work for any table from 3 to 8 players.
 * Seat 0 is always the learner; the last seat deals; play passes to the left (seat i draws from i+1).
 */
interface Table {
  n: number
  ps: Person[]
  frames: SeatFrame[]
  geo: TableGeometry
  dealer: number
  /** Where the hidden card waits: between the learner and the dealer, clear of every hand. */
  aside: Vec3
  cam: { overview: CameraSpec; close: CameraSpec; low: CameraSpec }
}
let T: Table

const P = (i: number) => T.ps[i].name
const who = (i: number) => T.ps[i]
const FR = (i: number) => T.frames[i]
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const others = (...not: number[]) => range(T.n).filter((i) => !not.includes(i))
/** One hand per seat, empty except the seats given. */
const H = (m: Record<number, CardCode[]>): CardCode[][] => range(T.n).map((i) => m[i] ?? [])
/** Face-up everywhere except the given seats (whose cards are shown from behind). */
const upExcept = (...down: number[]) => range(T.n).map((i) => !down.includes(i))

type Lg = 'en' | 'hi'
/** Build bilingual text from one function per language. */
const bi = (f: (l: Lg) => string): L => ({ en: f('en'), hi: f('hi') })
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

const CENTER: Vec3 = [0, 0, 0]
const EXPLORER_CAM = { pos: [0, 8.4, 3.6] as Vec3, target: [0, 0, 0.15] as Vec3 }

/** Camera leaning over the given seats' side of the table. */
function focus(seatIdx: number[], k = 1): CameraSpec {
  const pts = seatIdx.map((i) => local(FR(i), 0, 0.9))
  const x = pts.reduce((a, p) => a + p[0], 0) / pts.length
  const z = pts.reduce((a, p) => a + p[2], 0) / pts.length
  const zoom = T.geo.zoom * k
  return { target: [x * 0.85, 0, z * 0.85], pos: [x * 0.6, 4.7 * zoom, z * 0.5 + 4.6 * zoom] }
}

function setTable(cfg: TableConfig) {
  const n = cfg.names.length
  const geo = tableGeometry(n)
  const [w, d] = geo.theme.size
  const mid = Math.PI / n
  T = {
    n,
    ps: people(cfg),
    frames: geo.frames,
    geo,
    dealer: n - 1,
    aside: [Math.sin(mid) * (w / 2 - 1.3) * 0.62, 0, Math.cos(mid) * (d / 2 - 1.05) * 0.62],
    cam: { overview: geo.overview, close: scaleCamera(CAMERA.close, geo.zoom), low: scaleCamera(CAMERA.low, geo.zoom) },
  }
}

/**
 * A fixed seed per table size, chosen so the demo reads well: the learner (seat 0) has cards
 * after the first discard and takes the first turn from the player on their left, and the
 * game is not absurdly long.
 */
function demoGame(n: number): OldMaidGame {
  let fallback: OldMaidGame | null = null
  for (let seed = 24; seed < 400; seed++) {
    const g = simulate({ ...DEFAULT_CONFIG, players: n, seed })
    const t0 = g.turns[0]
    if (!t0 || t0.player !== 0 || t0.from !== 1) continue
    fallback ??= g
    if (g.turns.length <= 34 + n * 2 && g.loser !== 0) return g
  }
  return fallback ?? simulate({ ...DEFAULT_CONFIG, players: n, seed: 24 })
}

// ------------------------------------------------------------------ text helpers

const cardsCount = (n: number): L =>
  n === 1 ? { en: '1 card', hi: '1 पत्ता' } : { en: `${n} cards`, hi: `${n} पत्ते` }

const ord = (i: number): L =>
  ({
    en: `${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'} safe`,
    hi: `${['पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ'][i] ?? `${i + 1}वाँ`} सुरक्षित`,
  })

const SAFE: L = { en: 'Safe', hi: 'सुरक्षित' }
const GADHA: L = { en: 'Gadha!', hi: 'गधा!' }
const TURN: L = { en: 'Drawing', hi: 'बारी' }

// ------------------------------------------------------------------ snapshot helpers

interface SeatOpts {
  turn?: number
  safe?: number[]
  loser?: number
  badges?: Record<number, L>
  counts?: boolean
}

function seats(hands: CardCode[][] | null, o: SeatOpts = {}): SeatState[] {
  return T.ps.map((p, i) => {
    const isSafe = o.safe?.includes(i)
    const status: SeatState['status'] =
      o.loser === i ? 'loser' : o.turn === i ? 'turn' : isSafe ? 'safe' : 'idle'
    return {
      name: p.you && p.name.en !== 'You' ? { en: `${p.name.en} (you)`, hi: `${p.name.hi} (आप)` } : p.name,
      color: SEAT_COLORS[i % SEAT_COLORS.length],
      pos: avatarPos(FR(i), 1.6),
      status,
      badge: o.badges?.[i] ?? (o.loser === i ? GADHA : o.turn === i ? TURN : isSafe ? SAFE : undefined),
      info: hands && o.counts !== false ? cardsCount(hands[i].length) : undefined,
    }
  })
}

/** Highlights for cards of the removed rank still in play: faint while three remain, red when one does. */
function suspectHighlights(hands: CardCode[][], removedRank: Rank): Record<string, Highlight> {
  const live = hands.flat().filter((c) => rankOf(c) === removedRank)
  const h: Record<string, Highlight> = {}
  live.forEach((c) => (h[c] = live.length === 1 ? 'danger' : 'suspect'))
  return h
}

function handsCards(
  hands: CardCode[][],
  opts: { faceUp?: boolean | boolean[]; highlight?: Record<string, Highlight>; raised?: string[] } = {},
): Record<string, CardState> {
  return merge(
    ...hands.map((h, i) =>
      fan(h, FR(i), {
        ...T.geo.fan,
        faceUp: Array.isArray(opts.faceUp) ? opts.faceUp[i] : (opts.faceUp ?? true),
        highlight: opts.highlight,
        raised: opts.raised,
      }),
    ),
  )
}

const discardPile = (ids: CardCode[]) => pile(ids, CENTER, { spread: 0.55 })

function snap(cards: Record<string, CardState>, extra: Partial<Snapshot> = {}): Snapshot {
  return { camera: T.cam.overview, ...extra, cards }
}

/** Position of a card inside a seat's fan, slightly lifted (used as a path waypoint). */
function slotPos(hand: CardCode[], seat: number, card: CardCode, lift = 0.35): Vec3 {
  const f = fan(hand, FR(seat), { ...T.geo.fan, faceUp: false })
  const p = f[card]?.pos ?? FR(seat).pos
  return [p[0], p[1] + lift, p[2]]
}

// ------------------------------------------------------------------ the builder

const DEFAULT_TABLE: TableConfig = {
  names: ['', { en: 'Abhishek', hi: 'अभिषेक' }, { en: 'Meera', hi: 'मीरा' }, { en: 'Kabir', hi: 'कबीर' }],
}

export function buildOldMaid(table: TableConfig = DEFAULT_TABLE): TutorialDefinition {
  setTable(table)
  const game = demoGame(T.n)
  const removedRank = rankOf(game.removed)

  const cast: CardCast[] = [
    ...createDeck().map((c) => ({
      id: c,
      face: c,
      name: cardName(c),
      role: fmtL(
        {
          en: 'Pairs with any other {rank}. Its suit does not matter in Gadha Chor.',
          hi: 'किसी भी दूसरे {rank} के साथ इसकी जोड़ी बनती है। गधा चोर में रंग (सूट) मायने नहीं रखता।',
        },
        { rank: rankName(rankOf(c)) },
      ),
    })),
    {
      id: 'JOKER',
      face: 'JOKER',
      name: { en: 'Joker', hi: 'जोकर' },
      role: {
        en: 'Not used in Gadha Chor. Some families add one Joker instead of removing a card.',
        hi: 'गधा चोर में इस्तेमाल नहीं होता। कुछ परिवार एक पत्ता हटाने की जगह एक जोकर जोड़ते हैं।',
      },
    },
  ]

  const steps: TutorialStep[] = [
    ...introSteps(),
    ...cardSteps(game),
    ...setupSteps(game, removedRank),
    ...ruleSteps(game, removedRank),
    ...gameplaySteps(game, removedRank),
    ...winningSteps(game, removedRank),
    ...strategySteps(game, removedRank),
    {
      id: 'quiz',
      chapter: 'quiz',
      title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
      body: {
        en: 'Seven quick questions about everything you have just seen. Pick an answer to see why it is right or wrong.',
        hi: 'अभी आपने जो कुछ देखा, उस पर सात छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
      },
      snapshot: snap(
        merge(row(['S-7', 'H-7'], [-0.9, 0, 0.2], { spacing: 0.7 }), row(['D-Q'], [0.9, 0, 0.2])),
        {
          camera: T.cam.close,
          seats: seats(null),
        },
      ),
    },
  ]

  // "आप से" (from you) reads more naturally joined.
  const tidy = (l?: L) => l && { en: l.en, hi: l.hi.replace(/आप से/g, 'आपसे') }
  steps.forEach((st) => {
    st.title = tidy(st.title)!
    st.body = tidy(st.body)!
    st.result = tidy(st.result)
  })

  return {
    gameId: 'old-maid',
    seatCount: T.n,
    table: { surface: 'wood', felt: '#1a4a3c', rim: '#3a2418', ...T.geo.theme },
    cards: cast,
    steps,
    quiz,
  }
}

// ------------------------------------------------------------------ 1. introduction

function introSteps(): TutorialStep[] {
  const deck = createDeck()
  const stacked = stack(deck, CENTER, { faceUp: false })
  return [
    {
      id: 'intro-welcome',
      chapter: 'intro',
      title: { en: 'Welcome to Gadha Chor', hi: 'गधा चोर में आपका स्वागत है' },
      body: {
        en: 'Gadha Chor — literally “donkey thief” — is the Indian version of the family card game known around the world as Old Maid. It is played at weddings, on train journeys and during holidays, and children learn it in minutes. All you need is a deck of cards and a few friends around a table.',
        hi: 'गधा चोर — दुनिया भर में “ओल्ड मेड” के नाम से मशहूर पारिवारिक ताश के खेल का भारतीय रूप है। इसे शादियों में, रेल के सफ़र में और छुट्टियों में खूब खेला जाता है, और बच्चे इसे कुछ ही मिनटों में सीख जाते हैं। ज़रूरत है तो बस एक ताश की गड्डी और मेज़ के चारों ओर बैठे कुछ दोस्तों की।',
      },
      result: {
        en: 'Next: what you are trying to do in this game.',
        hi: 'आगे: इस खेल में आपको करना क्या है।',
      },
      snapshot: snap(stacked, { camera: T.cam.low, seats: seats(null) }),
    },
    {
      id: 'intro-objective',
      chapter: 'intro',
      title: { en: 'The objective', hi: 'खेल का लक्ष्य' },
      body: {
        en: 'Get rid of all your cards by making pairs — two cards of the same rank, like two 7s or two Kings. Pairs are thrown away. But one card in the game has no partner at all. Whoever is stuck holding it at the end becomes the “gadha” (donkey).',
        hi: 'जोड़ियाँ बनाकर अपने सारे पत्ते खत्म कीजिए — एक ही अंक या चित्र वाले दो पत्ते, जैसे दो सत्ते या दो बादशाह। जोड़ियाँ फेंक दी जाती हैं। लेकिन खेल में एक पत्ता ऐसा है जिसकी कोई जोड़ी है ही नहीं। आखिर में जिसके हाथ में वह पत्ता रह जाता है, वह “गधा” बन जाता है।',
      },
      why: {
        en: 'There is no skill needed to start — the fun comes from passing cards around and hoping the unlucky card does not land with you.',
        hi: 'शुरू करने के लिए किसी हुनर की ज़रूरत नहीं — मज़ा पत्तों को आगे-पीछे करने में है, और इस उम्मीद में कि बदकिस्मत पत्ता आपके पास न आए।',
      },
      snapshot: snap(
        merge(
          stack(deck.filter((c) => !['S-7', 'H-7', 'D-K', 'C-K', 'H-Q'].includes(c)), [-2.4, 0, -0.6]),
          patch(row(['S-7', 'H-7'], [-1.2, 0, 0.4], { spacing: 0.7 }), ['S-7', 'H-7'], { highlight: 'green', duration: 0.8, arc: 0.4 }),
          patch(row(['D-K', 'C-K'], [0.4, 0, 0.4], { spacing: 0.7 }), ['D-K', 'C-K'], { highlight: 'green', duration: 0.8, arc: 0.4, delay: 0.25 }),
          { 'H-Q': { pos: [1.9, TABLE_Y, 0.4], yaw: 0, faceUp: true, highlight: 'danger', delay: 0.5, arc: 0.4, duration: 0.8 } },
        ),
        {
          camera: T.cam.close,
          seats: seats(null),
        },
      ),
      holdSeconds: 2,
    },
    {
      id: 'intro-players',
      chapter: 'intro',
      title: { en: 'Players and equipment', hi: 'खिलाड़ी और सामान' },
      body: {
        en: `Gadha Chor works with 3 to 8 players; four is ideal. Your table has ${T.n}, sitting in a circle. You need one standard 52-card deck — no Jokers — and a flat surface. Play moves clockwise, to the left.`,
        hi: `गधा चोर 3 से 8 खिलाड़ियों के साथ खेला जा सकता है; चार सबसे अच्छे रहते हैं। आपकी मेज़ पर ${T.n} खिलाड़ी गोल घेरे में बैठे हैं। ज़रूरत है 52 पत्तों की एक सामान्य गड्डी की — बिना जोकर के — और एक समतल जगह की। खेल घड़ी की दिशा में, यानी बाईं ओर, आगे बढ़ता है।`,
      },
      tip: fmtL(
        {
          en: 'Meet the table: {all}. Together you will play the full demo game later.',
          hi: 'मिलिए अपनी मेज़ से: {all}। आगे आप सब मिलकर पूरा खेल खेलेंगे।',
        },
        { all: listNames(T.ps.map((p) => p.subLower)) },
      ),
      snapshot: snap(stacked, {
        seats: seats(null, {
          badges: Object.fromEntries(
            range(T.n).map((i) => [
              i,
              i === T.dealer
                ? { en: `Player ${i + 1} · dealer`, hi: `खिलाड़ी ${i + 1} · डीलर` }
                : { en: `Player ${i + 1}`, hi: `खिलाड़ी ${i + 1}` },
            ]),
          ),
        }),
        arrows: range(T.n).map((i) => ({
          from: local(FR(i), -0.75, 0.35, 0.1),
          to: local(FR((i + 1) % T.n), 0.75, 0.35, 0.1),
          color: '#ff7a52',
          height: 0.5,
        })),
      }),
    },
    {
      id: 'intro-winning',
      chapter: 'intro',
      title: { en: 'How you win — and lose', hi: 'जीत और हार कैसे होती है' },
      body: {
        en: 'Gadha Chor has one loser rather than one winner. As soon as your hand is empty you are safe. Play continues until everyone except one player is safe. That last player is holding the unpaired card — and is the gadha for this round.',
        hi: 'गधा चोर में एक विजेता की बजाय एक हारने वाला होता है। जैसे ही आपका हाथ खाली होता है, आप सुरक्षित हो जाते हैं। खेल तब तक चलता है जब तक एक खिलाड़ी को छोड़कर सब सुरक्षित न हो जाएँ। वह आखिरी खिलाड़ी बेजोड़ पत्ता पकड़े रहता है — और इस दौर का गधा कहलाता है।',
      },
      snapshot: snap(
        merge(pile(createDeck().filter((c) => c !== 'H-Q' && c !== 'S-Q'), CENTER, { spread: 0.7 }), {
          'H-Q': { ...fan(['H-Q'], FR(T.dealer), T.geo.fan)['H-Q'], highlight: 'danger' },
        }),
        { seats: seats(null, { safe: others(T.dealer), loser: T.dealer }) },
      ),
    },
  ]
}

// ------------------------------------------------------------------ 2. the cards

function explorerLayout(): Record<string, CardState> {
  const out: Record<string, CardState> = {}
  const suits = ['S', 'H', 'D', 'C']
  createDeck().forEach((c) => {
    const s = suits.indexOf(c[0])
    const r = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(rankOf(c))
    out[c] = {
      pos: [-2.7 + r * 0.45, TABLE_Y + r * 0.003, -1.4 + s * 0.95],
      yaw: 0,
      faceUp: true,
      delay: (s * 13 + r) * 0.012,
      arc: 0.25,
    }
  })
  return out
}

function cardSteps(_game: OldMaidGame): TutorialStep[] {
  const grid = explorerLayout()
  const kings = ['S-K', 'H-K', 'D-K', 'C-K']
  const rest = createDeck().filter((c) => !['H-7', 'C-7', 'S-8', 'S-9', 'S-Q', 'H-Q', 'D-Q', 'C-Q'].includes(c))
  return [
    {
      id: 'cards-deck',
      chapter: 'cards',
      title: { en: 'Meet the deck', hi: 'ताश की गड्डी से मिलिए' },
      body: {
        en: 'A standard deck has 52 cards in four suits — Spades (Hukum ♠), Hearts (Paan ♥), Diamonds (Eent ♦) and Clubs (Chidi ♣). Each suit runs Ace (Ikka), 2 to 10, Jack (Ghulam), Queen (Begum) and King (Badshah). Tap any card to flip it, or drag it around the table.',
        hi: 'एक सामान्य गड्डी में चार रंगों (सूट) के 52 पत्ते होते हैं — हुकुम ♠, पान ♥, ईंट ♦ और चिड़ी ♣। हर रंग में इक्का, 2 से 10 तक (दुक्की, तिक्की, चौका, पंजा, छक्का, सत्ता, अट्ठा, नहला, दहला), गुलाम, बेगम और बादशाह होते हैं। किसी भी पत्ते को पलटने के लिए उस पर टैप कीजिए, या उसे मेज़ पर खींचकर इधर-उधर कीजिए।',
      },
      tip: {
        en: 'Hover over or select a card to see its English and Hindi name.',
        hi: 'किसी पत्ते का हिन्दी और अंग्रेज़ी नाम देखने के लिए उस पर माउस ले जाइए या उसे चुनिए।',
      },
      interaction: { flip: true, drag: true },
      snapshot: snap(grid, { camera: EXPLORER_CAM }),
      holdSeconds: 4,
    },
    {
      id: 'cards-ranks',
      chapter: 'cards',
      title: { en: 'Only the rank matters', hi: 'सिर्फ़ अंक या चित्र मायने रखता है' },
      body: {
        en: 'Every rank appears four times, once in each suit. In Gadha Chor the suit and colour are ignored: any two cards of the same rank make a pair. These four Kings, for example, can make two pairs in any combination.',
        hi: 'हर अंक या चित्र चार बार आता है, हर रंग में एक बार। गधा चोर में रंग (सूट) को अनदेखा किया जाता है: एक जैसे अंक या चित्र वाले कोई भी दो पत्ते जोड़ी बना लेते हैं। जैसे, ये चार बादशाह किसी भी तरह मिलकर दो जोड़ियाँ बना सकते हैं।',
      },
      interaction: { flip: true, drag: true },
      snapshot: snap(
        merge(
          patch(grid, Object.keys(grid), { delay: 0 }),
          patch(grid, kings, (c) => ({ highlight: 'gold', pos: [c.pos[0], c.pos[1] + 0.02, c.pos[2]] })),
        ),
        { camera: EXPLORER_CAM },
      ),
    },
    {
      id: 'cards-pairs',
      chapter: 'cards',
      title: { en: 'What is — and is not — a pair', hi: 'जोड़ी क्या है — और क्या नहीं' },
      body: {
        en: 'The 7 of Hearts and the 7 of Clubs are a pair: same rank, even though one is red and one is black. The 8 and 9 of Spades are not a pair — same suit, but different ranks. Try dragging cards together yourself.',
        hi: 'पान का सत्ता और चिड़ी का सत्ता जोड़ी हैं: अंक एक ही है, भले ही एक लाल और एक काला हो। हुकुम का अट्ठा और हुकुम का नहला जोड़ी नहीं हैं — रंग एक है, लेकिन अंक अलग। खुद भी पत्तों को खींचकर पास लाइए।',
      },
      interaction: { flip: true, drag: true },
      snapshot: snap(
        merge(
          stack(rest, [-2.9, 0, -1.2]),
          stack(['S-Q', 'H-Q', 'D-Q', 'C-Q'], [-2.9, 0.4, -1.2]),
          patch(row(['H-7', 'C-7'], [-0.9, 0, 0.3], { spacing: 0.7 }), ['H-7', 'C-7'], { highlight: 'green', arc: 0.5 }),
          patch(row(['S-8', 'S-9'], [1.3, 0, 0.3], { spacing: 0.7 }), ['S-8', 'S-9'], { highlight: 'red', arc: 0.5 }),
          {},
        ),
        {
          camera: T.cam.close,
        },
      ),
    },
    {
      id: 'cards-removed',
      chapter: 'cards',
      title: { en: 'The card that can never be paired', hi: 'वह पत्ता जिसकी कभी जोड़ी नहीं बनती' },
      body: {
        en: 'Here is the clever part. Before dealing, one card is secretly taken out of the deck — say a Queen. Now only three Queens are in play. Two of them can pair, but the third has no partner left. That lonely card is the “gadha card”, and nobody knows which rank it is.',
        hi: 'अब असली चाल समझिए। बाँटने से पहले गड्डी में से एक पत्ता चुपचाप निकाल दिया जाता है — मान लीजिए एक बेगम। अब खेल में सिर्फ़ तीन बेगम बचीं। उनमें से दो की जोड़ी बन सकती है, लेकिन तीसरी के लिए कोई साथी नहीं बचा। यही अकेला पत्ता “गधा पत्ता” है — और किसी को पता नहीं होता कि वह कौन-सा है।',
      },
      why: {
        en: 'Removing one unseen card guarantees exactly one unpaired card, without anyone knowing which one — so the game stays a mystery until the very end.',
        hi: 'एक बिना देखा पत्ता हटाने से खेल में ठीक एक बेजोड़ पत्ता बचता है, और किसी को पता नहीं होता कि कौन-सा — इसलिए आखिर तक रहस्य बना रहता है।',
      },
      snapshot: snap(
        merge(
          stack(rest, [-2.9, 0, -1.2]),
          stack(['H-7', 'C-7', 'S-8', 'S-9'], [-2.9, 0.33, -1.2]),
          { 'S-Q': { pos: T.aside, yaw: 0.5, faceUp: false, highlight: 'suspect', arc: 0.6, duration: 0.9, label: { en: 'Removed secretly', hi: 'चुपचाप हटाया गया' }, labelTone: 'neutral' } },
          patch(row(['H-Q', 'D-Q'], [-0.8, 0, 0.2], { spacing: 0.7 }), ['H-Q', 'D-Q'], { highlight: 'green', delay: 0.8, arc: 0.3 }),
          {
            'C-Q': {
              pos: [1.1, TABLE_Y, 0.2],
              yaw: 0,
              faceUp: true,
              highlight: 'danger',
              delay: 1.1,
              arc: 0.3,
              label: { en: 'No partner left!', hi: 'कोई साथी नहीं बचा!' },
              labelTone: 'red',
            },
          },
        ),
        { camera: T.cam.close },
      ),
      holdSeconds: 3,
    },
  ]
}

// ------------------------------------------------------------------ 3. setup

function setupSteps(game: OldMaidGame, removedRank: Rank): TutorialStep[] {
  const ordered = stack(game.ordered, CENTER)
  const shuffledStack = stack(game.shuffled, CENTER)
  const riffle: Record<string, CardState> = {}
  game.shuffled.forEach((c, j) => {
    const i = game.ordered.indexOf(c)
    const left = i < 26
    riffle[c] = {
      ...shuffledStack[c],
      via: [
        {
          pos: [left ? -0.6 : 0.6, TABLE_Y + (i % 26) * 0.0055, 0],
          yaw: left ? 0.12 : -0.12,
          duration: 0.45,
          wait: 0.15 + j * 0.022,
        },
      ],
      duration: 0.22,
      arc: 0.12,
    }
  })

  const afterRemoval = merge(stack(game.dealDeck, CENTER), {
    [game.removed]: {
      pos: T.aside,
      yaw: 0.5,
      faceUp: false,
      via: [{ pos: [0, 0.45, 0.9], duration: 0.5, wait: 0.2 }],
      duration: 0.6,
      arc: 0.2,
      label: { en: 'Hidden card', hi: 'छिपा हुआ पत्ता' },
      labelTone: 'neutral',
    },
  })

  const peeked: CardState = {
    pos: T.aside,
    yaw: 0.5,
    faceUp: true,
    highlight: 'suspect',
    label: fmtL({ en: 'Only you can see: {c}', hi: 'सिर्फ़ आप देख सकते हैं: {c}' }, { c: cardName(game.removed) }),
    labelTone: 'gold',
  }
  const asideDown: CardState = {
    pos: T.aside,
    yaw: 0.5,
    faceUp: false,
    highlight: 'suspect',
    label: { en: 'Hidden card', hi: 'छिपा हुआ पत्ता' },
    labelTone: 'neutral',
  }

  // Deal: one card at a time, clockwise from the learner, into a pile in front of each player.
  const D = P(T.dealer)
  const dealerBadge = { [T.dealer]: { en: 'Dealer', hi: 'डीलर' } }
  const piles: Record<string, CardState> = {}
  game.dealt.forEach((hand, p) => {
    Object.assign(piles, stack(hand, local(FR(p), 0, 0.15), { yaw: FR(p).yaw, gap: 0.006 }))
  })
  const dealOrder = game.dealDeck
  const dealt = stagger(piles, dealOrder, 0.055, { arc: 0.55, duration: 0.42 })

  const sortedFans = handsCards(game.sorted, { highlight: suspectHighlights(game.sorted, removedRank) })
  const r = rankPlural(removedRank)
  const big = game.dealt[0].length
  const bigCount = game.dealt.filter((h) => h.length === big).length
  const dealSplit: L =
    bigCount === T.n
      ? { en: `everyone gets ${big} cards.`, hi: `सबको ${big}-${big} पत्ते मिलते हैं।` }
      : {
          en: `${bigCount === 1 ? 'one player gets' : `${bigCount} players get`} ${big} cards and ${T.n - bigCount === 1 ? 'one gets' : `${T.n - bigCount} get`} ${big - 1}.`,
          hi: `${bigCount === 1 ? 'एक खिलाड़ी' : `${bigCount} खिलाड़ियों`} को ${big} और ${T.n - bigCount === 1 ? 'एक' : `${T.n - bigCount}`} को ${big - 1} पत्ते मिलते हैं।`,
        }

  return [
    {
      id: 'setup-gather',
      chapter: 'setup',
      title: { en: 'Gather the deck', hi: 'गड्डी इकट्ठा कीजिए' },
      body: {
        en: `${D.en} is the dealer for this round. All 52 cards are collected into one face-down deck. Before anything else, it has to be shuffled well so that nobody can predict where any card is.`,
        hi: `इस दौर में पत्ते बाँटने की बारी ${D.hi} की है। सभी 52 पत्ते उल्टे करके एक गड्डी में इकट्ठे किए जाते हैं। सबसे पहले इन्हें अच्छी तरह फेंटना ज़रूरी है ताकि कोई अंदाज़ा न लगा सके कि कौन-सा पत्ता कहाँ है।`,
      },
      snapshot: snap(stagger(ordered, game.ordered, 0.012, { arc: 0.4 }), {
        camera: T.cam.close,
        seats: seats(null, { badges: dealerBadge }),
      }),
    },
    {
      id: 'setup-shuffle',
      chapter: 'setup',
      title: { en: 'Shuffle', hi: 'पत्ते फेंटिए' },
      body: {
        en: 'The deck is split into two halves and riffled together so the cards interleave. Watch the halves merge — after a good shuffle the order is completely random.',
        hi: 'गड्डी को दो हिस्सों में बाँटकर उन्हें आपस में फेंटा जाता है, ताकि पत्ते एक-दूसरे में मिल जाएँ। दोनों हिस्सों को मिलते हुए देखिए — अच्छी तरह फेंटने के बाद पत्तों का क्रम पूरी तरह बेतरतीब हो जाता है।',
      },
      why: {
        en: 'A fair shuffle means every player has the same chance of getting good — or unlucky — cards.',
        hi: 'ईमानदारी से फेंटने का मतलब है कि हर खिलाड़ी को अच्छे — या बदकिस्मत — पत्ते मिलने का बराबर मौका मिले।',
      },
      tip: { en: 'Press Replay to watch the riffle again, or switch on slow motion.', hi: 'फेंटना दोबारा देखने के लिए “दोबारा” दबाइए, या धीमी गति चालू कीजिए।' },
      snapshot: snap(riffle, {
        camera: T.cam.close,
        seats: seats(null, { badges: dealerBadge }),
      }),
    },
    {
      id: 'setup-remove',
      chapter: 'setup',
      title: { en: 'Remove one card — without looking', hi: 'एक पत्ता निकालिए — बिना देखे' },
      body: {
        en: 'The dealer pulls one card out of the deck and puts it aside face down. Nobody looks at it — not even the dealer. It stays hidden until the very end of the game.',
        hi: 'गड्डी में से एक पत्ता निकालकर उल्टा एक तरफ़ रख दिया जाता है। उसे कोई नहीं देखता — डीलर भी नहीं। यह पत्ता खेल खत्म होने तक छिपा रहता है।',
      },
      why: {
        en: 'This single hidden card is what creates the gadha card. Its rank now has three cards in play instead of four.',
        hi: 'यही एक छिपा हुआ पत्ता गधा पत्ता पैदा करता है। अब उसके अंक वाले चार नहीं, सिर्फ़ तीन पत्ते खेल में हैं।',
      },
      snapshot: snap(afterRemoval, {
        camera: T.cam.close,
        seats: seats(null, { badges: dealerBadge }),
      }),
    },
    {
      id: 'setup-peek',
      chapter: 'setup',
      title: { en: 'A secret peek, just for you', hi: 'एक राज़ — सिर्फ़ आपके लिए' },
      body: fmtL(
        {
          en: 'In a real game nobody sees this card. But so that you can follow the whole game, we will let you peek: it is the {c}. That means the three other {r} are in play — and one of them will end up as the gadha card.',
          hi: 'असली खेल में यह पत्ता कोई नहीं देखता। लेकिन आप पूरा खेल समझ सकें, इसलिए हम आपको झाँकने देते हैं: यह {c} है। यानी बाकी तीन {r} खेल में हैं — और उनमें से एक आखिर में गधा पत्ता बनेगा।',
        },
        { c: cardName(game.removed), r },
      ),
      tip: {
        en: 'Throughout the tutorial, the remaining cards of this rank glow orange so you can track them.',
        hi: 'पूरे ट्यूटोरियल में इस अंक के बाकी पत्ते नारंगी चमकेंगे, ताकि आप उन पर नज़र रख सकें।',
      },
      snapshot: snap(merge(stack(game.dealDeck, CENTER), { [game.removed]: peeked }), {
        camera: { pos: [T.aside[0] + 0.2, 3.8 * T.geo.zoom, T.aside[2] + 3.5 * T.geo.zoom], target: T.aside },
        seats: seats(null),
      }),
    },
    {
      id: 'setup-deal',
      chapter: 'setup',
      title: { en: 'Deal every card', hi: 'सारे पत्ते बाँटिए' },
      body: {
        en: `Starting with you, on the dealer’s left, and going clockwise, ${D.en} deals the cards face down one at a time until the deck runs out. With 51 cards and ${T.n} players, ${dealSplit.en}${bigCount === T.n ? '' : ' Uneven hands are perfectly normal.'}`,
        hi: `डीलर की बाईं ओर बैठे आपसे शुरू करके, ${D.hi} घड़ी की दिशा में एक-एक करके उल्टे पत्ते बाँटते हैं, जब तक गड्डी खत्म न हो जाए। 51 पत्ते और ${T.n} खिलाड़ी हैं, इसलिए ${dealSplit.hi}${bigCount === T.n ? '' : ' हाथों में पत्ते कम-ज़्यादा होना बिल्कुल सामान्य है।'}`,
      },
      result: { en: 'Next: everyone picks up their cards.', hi: 'आगे: सब अपने पत्ते उठाते हैं।' },
      snapshot: snap(merge(dealt, { [game.removed]: asideDown }), {
        seats: seats(game.dealt, { badges: dealerBadge }),
      }),
    },
    {
      id: 'setup-pickup',
      chapter: 'setup',
      title: { en: 'Pick up and arrange', hi: 'पत्ते उठाइए और सजाइए' },
      body: {
        en: 'Everyone picks up their cards and sorts them by rank, which makes pairs easy to spot. In a real game you only ever see your own hand. Here we show every hand face up — like an instructor standing behind every player — so you can follow every move.',
        hi: 'हर कोई अपने पत्ते उठाकर उन्हें अंक के हिसाब से सजाता है, जिससे जोड़ियाँ आसानी से दिख जाती हैं। असली खेल में आप सिर्फ़ अपने पत्ते देखते हैं। यहाँ हम हर हाथ सीधा करके दिखा रहे हैं — मानो कोई शिक्षक हर खिलाड़ी के पीछे खड़ा हो — ताकि आप हर चाल समझ सकें।',
      },
      snapshot: snap(merge(stagger(sortedFans, game.sorted.flat(), 0.012, { arc: 0.35 }), { [game.removed]: asideDown }), {
        seats: seats(game.sorted),
      }),
    },
    {
      id: 'setup-start',
      chapter: 'setup',
      title: { en: 'Starting conditions', hi: 'शुरुआत की स्थिति' },
      body: {
        en: `Everyone now holds their cards. The hidden card stays aside. Because ${D.en} dealt, you — on the dealer’s left — take the first turn once the pairs are cleared. Before that, there is one important job for everybody.`,
        hi: `अब सबके हाथ में पत्ते हैं। छिपा हुआ पत्ता एक तरफ़ ही रहता है। ${D.hi} ने पत्ते बाँटे, और आप डीलर की बाईं ओर बैठे हैं — इसलिए जोड़ियाँ फेंकने के बाद पहली चाल आपकी होगी। लेकिन उससे पहले सबको एक ज़रूरी काम करना है।`,
      },
      result: { en: 'Next: the rules, starting with the first discard.', hi: 'आगे: नियम, पहली बार जोड़ियाँ फेंकने से शुरू।' },
      snapshot: snap(merge(sortedFans, { [game.removed]: asideDown }), {
        seats: seats(game.sorted, { badges: { 0: { en: 'Starts', hi: 'पहली चाल' }, ...dealerBadge } }),
      }),
    },
  ]
}

// ------------------------------------------------------------------ 4. rules

function ruleSteps(game: OldMaidGame, removedRank: Rank): TutorialStep[] {
  const asideDown: CardState = { pos: T.aside, yaw: 0.5, faceUp: false, highlight: 'suspect' }
  const pairCards = game.initialPairs.flat(2)
  const pairHl: Record<string, Highlight> = {}
  pairCards.forEach((c) => (pairHl[c] = 'gold'))
  const counts = game.initialPairs.map((p) => p.length)
  const after = game.afterDiscard
  const suspects = suspectHighlights(after, removedRank)

  // The pairs fly to the middle player by player.
  const discardMove = discardPile(game.discardAfterInitial)
  let k = 0
  const flying: Record<string, CardState> = {}
  game.initialPairs.forEach((pairs) =>
    pairs.forEach((pair) =>
      pair.forEach((c) => {
        flying[c] = { ...discardMove[c], delay: k * 0.09, arc: 0.6, duration: 0.6 }
        k++
      }),
    ),
  )

  const firstTurn = game.turns[0]
  const victimFaceDown = upExcept(1)
  const left = P(1)
  // Rule 8 is acted out by the two seats furthest round from the learner.
  const X = T.n - 1
  const Y = T.n - 2

  // Mini examples use a handful of cards; everything else is hidden.
  const exA = H({ 0: ['S-7', 'D-K', 'C-3'], 1: ['H-7', 'S-5'] })
  const exAAfter = H({ 0: ['D-K', 'C-3'], 1: ['S-5'] })
  const exBAfter = H({ 0: ['D-K', 'S-5', 'C-3'] })
  const exC = H({ [X]: ['C-9'], [Y]: ['D-9', 'H-4'] })
  const exCAfter = H({ [Y]: ['H-4'] })
  const exD = H({ 0: ['S-6', 'C-J'], 1: ['D-6'] })
  const exDAfter = H({ 0: ['C-J'] })
  const restSafe = others(0, 1)
  const orderChain: L = bi((l) => {
    const name = (i: number) => (i === 0 ? (l === 'en' ? 'you' : 'आप') : P(i)[l])
    const links = range(T.n - 1).map((k) => {
      const i = k + 1
      const j = (i + 1) % T.n
      return l === 'en' ? `${name(i)} from ${name(j)}` : `${name(i)} ${name(j)} से`
    })
    const last = links.pop()!
    return l === 'en'
      ? `you draw from ${P(1).en}, then ${links.length ? `${links.join(', ')}, and ` : ''}${last}`
      : `आप ${P(1).hi} से खींचते हैं, फिर ${links.length ? `${links.join(', ')}, और ` : ''}${last}`
  })

  return [
    {
      id: 'rule-find-pairs',
      chapter: 'rules',
      title: { en: 'Rule 1 · Find your pairs', hi: 'नियम 1 · अपनी जोड़ियाँ पहचानिए' },
      body: fmtL(
        {
          en: 'Before anyone draws, every player looks for pairs in their own hand. The highlighted cards are the pairs each player found: {list}.',
          hi: 'किसी के पत्ता खींचने से पहले, हर खिलाड़ी अपने हाथ में जोड़ियाँ ढूँढता है। चमकते पत्ते वे जोड़ियाँ हैं जो हर खिलाड़ी को मिलीं: {list}।',
        },
        { list: listNames(T.ps.map((p, i) => bi((l) => `${p.subLower[l]} (${pairsWord(counts[i])[l]})`))) },
      ),
      why: {
        en: 'Sorting by rank puts matching cards next to each other, so pairs jump out at you.',
        hi: 'अंक के हिसाब से सजाने पर मिलते-जुलते पत्ते पास-पास आ जाते हैं, इसलिए जोड़ियाँ तुरंत दिख जाती हैं।',
      },
      snapshot: snap(merge(handsCards(game.sorted, { highlight: { ...suspectHighlights(game.sorted, removedRank), ...pairHl } }), { [game.removed]: asideDown }), {
        seats: seats(game.sorted),
      }),
    },
    {
      id: 'rule-discard-pairs',
      chapter: 'rules',
      title: { en: 'Rule 2 · Throw away all pairs', hi: 'नियम 2 · सारी जोड़ियाँ फेंक दीजिए' },
      body: fmtL(
        {
          en: 'Everyone places their pairs face up in the middle of the table so others can check them. If you hold three of a kind, you throw away two and keep one. Now the hands are much smaller: {list}.',
          hi: 'सब अपनी जोड़ियाँ सीधी करके मेज़ के बीच में रखते हैं, ताकि बाकी लोग उन्हें जाँच सकें। अगर आपके पास एक ही अंक के तीन पत्ते हैं, तो दो फेंकिए और एक रखिए। अब हाथ काफ़ी छोटे हो गए हैं: {list}।',
        },
        { list: listNames(T.ps.map((p, i) => bi((l) => `${p.subLower[l]} (${cardsCount(after[i].length)[l]})`))) },
      ),
      why: {
        en: 'Discarding face up keeps everyone honest — anyone can see that each discarded pair really matches.',
        hi: 'सीधे पत्ते फेंकने से सब ईमानदार रहते हैं — कोई भी देख सकता है कि हर जोड़ी सच में मेल खाती है।',
      },
      snapshot: snap(merge(handsCards(after, { highlight: suspects }), flying, { [game.removed]: asideDown }), {
        seats: seats(after),
      }),
      holdSeconds: 1,
    },
    {
      id: 'rule-hidden',
      chapter: 'rules',
      title: { en: 'Rule 3 · Keep your cards secret', hi: 'नियम 3 · अपने पत्ते छिपाकर रखिए' },
      body: {
        en: 'This is what the table really looks like: every hand is held so that only its owner can see the faces. Nobody may show their cards or say what they hold. When you play for real, hold your cards in a fan facing you.',
        hi: 'असल में मेज़ ऐसी दिखती है: हर हाथ इस तरह पकड़ा जाता है कि उसके पत्ते सिर्फ़ उसका मालिक देख सके। कोई भी अपने पत्ते दिखा नहीं सकता, न ही बता सकता है कि उसके पास क्या है। असली खेल में अपने पत्ते पंखे की तरह अपनी ओर करके पकड़िए।',
      },
      why: {
        en: 'If players could see each other’s hands, everyone would avoid the gadha card and the game would lose its suspense.',
        hi: 'अगर खिलाड़ी एक-दूसरे के पत्ते देख पाते, तो हर कोई गधा पत्ते से बच जाता और खेल का रोमांच खत्म हो जाता।',
      },
      snapshot: snap(merge(handsCards(after, { faceUp: false }), discardPile(game.discardAfterInitial), { [game.removed]: asideDown }), {
        seats: seats(after),
      }),
    },
    {
      id: 'rule-draw-left',
      chapter: 'rules',
      title: { en: 'Rule 4 · Draw one card from your left', hi: 'नियम 4 · बाईं ओर वाले से एक पत्ता खींचिए' },
      body: {
        en: `On your turn, the player on your left fans their cards face down toward you, and you pull out any one card — without seeing it. You go first, so ${left.en} fans out a hand of face-down cards toward you.`,
        hi: `आपकी बारी आने पर, आपकी बाईं ओर वाला खिलाड़ी अपने पत्ते उल्टे पंखे की तरह आपकी ओर करता है, और आप बिना देखे उनमें से कोई एक पत्ता खींचते हैं। पहली चाल आपकी है, इसलिए ${left.hi} के उल्टे पत्ते आपकी ओर बढ़ाए जाते हैं।`,
      },
      why: {
        en: 'Because the card is chosen blind, luck decides what you get — anyone can win, whatever their age or experience.',
        hi: 'क्योंकि पत्ता बिना देखे चुना जाता है, इसलिए किस्मत तय करती है कि आपको क्या मिलेगा — उम्र या अनुभव चाहे जो हो, कोई भी जीत सकता है।',
      },
      snapshot: snap(
        merge(
          handsCards(after, { faceUp: victimFaceDown, highlight: suspects, raised: [firstTurn.card] }),
          discardPile(game.discardAfterInitial),
          { [game.removed]: asideDown },
        ),
        {
          seats: seats(after, { turn: 0 }),
          arrows: [{ from: local(FR(1), 0, 0.6, 0.15), to: local(FR(0), -0.4, 0.5, 0.15) }],
        },
      ),
    },
    {
      id: 'rule-example-setup',
      chapter: 'rules',
      title: { en: 'Rule 5 · A small example', hi: 'नियम 5 · एक छोटा उदाहरण' },
      body: {
        en: `Let’s zoom in on a simple situation. You hold the 7 of Spades, the King of Diamonds and the 3 of Clubs. ${left.en} holds two cards face down. You are about to draw the raised card from ${left.en}.`,
        hi: `एक आसान स्थिति को पास से देखते हैं। आपके पास हुकुम का सत्ता, ईंट का बादशाह और चिड़ी की तिक्की है। ${left.hi} के पास दो उल्टे पत्ते हैं। अब आपकी बारी है — ${left.hi} का उठा हुआ पत्ता आप खींचेंगे।`,
      },
      snapshot: snap(
        merge(handsCards(exA, { faceUp: upExcept(1), raised: ['H-7'] })),
        {
          camera: focus([0, 1]),
          seats: seats(exA, { turn: 0 }),
          arrows: [{ from: local(FR(1), 0, 0.5, 0.15), to: local(FR(0), -0.5, 0.5, 0.15) }],
        },
      ),
    },
    {
      id: 'rule-match',
      chapter: 'rules',
      title: { en: 'Rule 6 · A match is thrown away', hi: 'नियम 6 · मेल खाए तो फेंक दीजिए' },
      body: {
        en: 'You draw the 7 of Hearts. It matches the 7 of Spades already in your hand, so both 7s go face up onto the discard pile straight away. You now have one card fewer.',
        hi: 'आपने पान का सत्ता खींचा। यह आपके हाथ में पहले से मौजूद हुकुम के सत्ते से मेल खाता है, इसलिए दोनों सत्ते तुरंत सीधे करके बीच के ढेर पर रख दिए जाते हैं। अब आपके पास एक पत्ता कम है।',
      },
      why: {
        en: 'Making a pair is the only way to shrink your hand. Every pair brings you closer to being safe.',
        hi: 'जोड़ी बनाना ही हाथ छोटा करने का एकमात्र तरीका है। हर जोड़ी आपको सुरक्षित होने के करीब ले जाती है।',
      },
      snapshot: snap(
        merge(
          handsCards(exAAfter, { faceUp: upExcept(1) }),
          {
            'H-7': {
              pos: [-0.12, TABLE_Y + 0.01, 0.02],
              yaw: 0.2,
              faceUp: true,
              highlight: 'green',
              via: [{ pos: local(FR(0), 0, 0.55, 0.35), faceUp: true, duration: 0.6, wait: 0.5, arc: 0.4 }],
              duration: 0.55,
              arc: 0.3,
              label: { en: 'Pair!', hi: 'जोड़ी!' },
              labelTone: 'green',
            },
            'S-7': {
              pos: [0.14, TABLE_Y, -0.05],
              yaw: -0.15,
              faceUp: true,
              highlight: 'green',
              delay: 1.0,
              duration: 0.6,
              arc: 0.3,
            },
          },
        ),
        {
          camera: focus([0, 1]),
          seats: seats(exAAfter, { turn: 0 }),
        },
      ),
      holdSeconds: 1,
    },
    {
      id: 'rule-no-match',
      chapter: 'rules',
      title: { en: 'Rule 7 · No match? Keep it', hi: 'नियम 7 · मेल नहीं खाया? रख लीजिए' },
      body: {
        en: 'On a later turn you draw the 5 of Spades. You have no other 5, so the card simply joins your hand. Tuck it in among your other cards — not at the end — so nobody can track it.',
        hi: 'अगली बार आपने हुकुम का पंजा खींचा। आपके पास कोई दूसरा पंजा नहीं है, इसलिए यह पत्ता बस आपके हाथ में जुड़ जाता है। इसे आखिर में नहीं, बल्कि बाकी पत्तों के बीच रखिए — ताकि कोई इस पर नज़र न रख सके।',
      },
      why: {
        en: 'A single card can only leave your hand as part of a pair, so it waits until its partner turns up.',
        hi: 'अकेला पत्ता सिर्फ़ जोड़ी बनकर ही हाथ से निकल सकता है, इसलिए उसे अपने साथी के आने तक इंतज़ार करना पड़ता है।',
      },
      snapshot: snap(
        merge(handsCards(exBAfter), {
          'S-5': {
            ...handsCards(exBAfter)['S-5'],
            highlight: 'gold',
            via: [{ pos: local(FR(0), 0, 0.7, 0.4), faceUp: true, duration: 0.6, wait: 0.4, arc: 0.4 }],
            label: { en: 'No match — keep it', hi: 'मेल नहीं — रख लो' },
            labelTone: 'neutral',
          },
        }),
        {
          camera: focus([0]),
          seats: seats(exBAfter, { turn: 0, safe: [1] }),
        },
      ),
    },
    {
      id: 'rule-safe',
      chapter: 'rules',
      title: { en: 'Rule 8 · An empty hand is safe', hi: 'नियम 8 · खाली हाथ यानी सुरक्षित' },
      body: {
        en: `Here ${P(X).en} has only the 9 of Clubs left. ${P(Y).en} draws it — and pairs it with ${P(Y).en}’s 9 of Diamonds. ${P(X).en}’s hand is now empty, so ${P(X).en} is safe and takes no further part in the round. You can become safe on your own turn or when someone takes your last card.`,
        hi: `यहाँ ${P(X).hi} के पास सिर्फ़ चिड़ी का नहला बचा है। ${P(Y).hi} ने उसे खींचा — और ${P(Y).hi} के ईंट के नहले के साथ जोड़ी बन गई। अब ${P(X).hi} का हाथ खाली है, इसलिए ${P(X).hi} सुरक्षित है और इस दौर में आगे नहीं खेलेगा। आप अपनी बारी में भी सुरक्षित हो सकते हैं, या तब भी जब कोई आपका आखिरी पत्ता खींच ले।`,
      },
      snapshot: snap(
        merge(handsCards(exCAfter), {
          'C-9': {
            pos: [-0.1, TABLE_Y + 0.01, 0],
            yaw: 0.3,
            faceUp: true,
            highlight: 'green',
            via: [
              { pos: slotPos(exC[X], X, 'C-9', 0.3), faceUp: false, duration: 0.3, wait: 0.2 },
              { pos: local(FR(Y), 0, 0.6, 0.35), faceUp: true, duration: 0.6, wait: 0.4, arc: 0.4 },
            ],
            duration: 0.55,
            arc: 0.3,
          },
          'D-9': { pos: [0.15, TABLE_Y, 0.05], yaw: -0.2, faceUp: true, highlight: 'green', delay: 1.5, duration: 0.6, arc: 0.3 },
        }),
        {
          camera: focus([X, Y]),
          seats: seats(exCAfter, { safe: [X], turn: Y, badges: { [X]: { en: 'Safe!', hi: 'सुरक्षित!' } } }).map((s, i) =>
            i === X || i === Y ? s : { ...s, info: undefined },
          ),
        },
      ),
      holdSeconds: 1,
    },
    {
      id: 'rule-gadha',
      chapter: 'rules',
      title: { en: 'Rule 9 · The last one holding a card is the gadha', hi: 'नियम 9 · आखिर में जिसके पास पत्ता बचे, वही गधा' },
      body: {
        en: `Imagine ${listNames(restSafe.map(P)).en} ${restSafe.length === 1 ? 'is' : 'are'} already safe. You draw ${left.en}’s last card, the 6 of Diamonds, and pair it with your 6 of Spades. ${left.en} is safe — and you are left alone with the Jack of Clubs, a card that has no partner. You are the gadha!`,
        hi: `मान लीजिए ${listNames(restSafe.map(P)).hi} पहले ही सुरक्षित ${restSafe.length === 1 ? 'है' : 'हैं'}। आपने ${left.hi} का आखिरी पत्ता, ईंट का छक्का, खींचा और अपने हुकुम के छक्के के साथ जोड़ी बना ली। ${left.hi} अब सुरक्षित है — और आपके पास अकेला चिड़ी का गुलाम बचा, जिसका कोई साथी नहीं। आप गधा हैं!`,
      },
      why: {
        en: 'Since every other card can be paired, the game always ends with exactly one player holding the single unpaired card.',
        hi: 'क्योंकि बाकी हर पत्ते की जोड़ी बन सकती है, इसलिए खेल हमेशा इसी तरह खत्म होता है कि ठीक एक खिलाड़ी के पास बेजोड़ पत्ता बचता है।',
      },
      snapshot: snap(
        merge(handsCards(exDAfter, { highlight: { 'C-J': 'danger' } }), {
          'D-6': {
            pos: [-0.1, TABLE_Y + 0.01, 0.1],
            yaw: 0.2,
            faceUp: true,
            via: [
              { pos: slotPos(exD[1], 1, 'D-6', 0.3), faceUp: false, duration: 0.3, wait: 0.2 },
              { pos: local(FR(0), 0, 0.6, 0.35), faceUp: true, duration: 0.6, wait: 0.4, arc: 0.4 },
            ],
            duration: 0.55,
            arc: 0.3,
          },
          'S-6': { pos: [0.15, TABLE_Y, 0], yaw: -0.25, faceUp: true, delay: 1.5, duration: 0.6, arc: 0.3 },
          'C-J': {
            ...handsCards(exDAfter)['C-J'],
            highlight: 'danger',
            delay: 2.2,
            label: { en: 'No partner — gadha card', hi: 'कोई साथी नहीं — गधा पत्ता' },
            labelTone: 'red',
          },
        }),
        {
          camera: focus([0, 1]),
          seats: seats(exDAfter, { safe: others(0), loser: 0 }),
        },
      ),
      holdSeconds: 1,
    },
    {
      id: 'rule-order',
      chapter: 'rules',
      title: { en: 'Rule 10 · Turns go around the table', hi: 'नियम 10 · बारी मेज़ के चारों ओर घूमती है' },
      body: {
        en: `After you draw, it is the turn of the player you just drew from: ${orderChain.en}. Safe players are skipped — you always draw from the next player on your left who still has cards.`,
        hi: `आपके पत्ता खींचने के बाद उसी खिलाड़ी की बारी आती है जिससे आपने पत्ता खींचा: ${orderChain.hi}। सुरक्षित खिलाड़ियों को छोड़ दिया जाता है — आप हमेशा अपनी बाईं ओर के उस अगले खिलाड़ी से पत्ता खींचते हैं जिसके पास अभी पत्ते हों।`,
      },
      result: { en: 'You know every rule. Time to watch a complete game!', hi: 'अब आप सारे नियम जानते हैं। चलिए, एक पूरा खेल देखते हैं!' },
      snapshot: snap(merge(handsCards(after, { highlight: suspects }), discardPile(game.discardAfterInitial), { [game.removed]: asideDown }), {
        seats: seats(after),
        arrows: range(T.n).map((i) => ({
          from: local(FR((i + 1) % T.n), 0, 0.7, 0.12),
          to: local(FR(i), 0, 0.7, 0.12),
          color: i === 0 ? '#ff4a1c' : '#ff7a52',
          height: 0.6,
        })),
      }),
    },
  ]
}

function pairsWord(n: number): L {
  if (n === 0) return { en: 'no pairs', hi: 'कोई जोड़ी नहीं' }
  return n === 1 ? { en: '1 pair', hi: '1 जोड़ी' } : { en: `${n} pairs`, hi: `${n} जोड़ियाँ` }
}

// ------------------------------------------------------------------ 5. gameplay

function gameplaySteps(game: OldMaidGame, removedRank: Rank): TutorialStep[] {
  const asideDown: CardState = { pos: T.aside, yaw: 0.5, faceUp: false, highlight: 'suspect' }
  const safeAt = (hands: CardCode[][]) => hands.map((h, i) => (h.length === 0 ? i : -1)).filter((i) => i >= 0)
  const rPl = rankPlural(removedRank)
  const rName = rankName(removedRank)

  const gadhaFact = (hands: CardCode[][]): L => {
    const live = hands.flat().filter((c) => rankOf(c) === removedRank)
    if (live.length === 1) {
      const holder = hands.findIndex((h) => h.includes(live[0]))
      const h = who(holder)
      return { en: `With ${h.obj.en}`, hi: `${h.pos.hi} पास` }
    }
    return fmtL({ en: 'One of {n} {r}', hi: '{n} {r} में से एक' }, { n: live.length, r: rPl })
  }

  const steps: TutorialStep[] = [
    {
      id: 'play-start',
      chapter: 'gameplay',
      title: { en: 'The demo game begins', hi: 'पूरा खेल शुरू होता है' },
      body: {
        en: 'Pairs have been cleared and every hand is shown face up for you. The orange glow marks the three cards of the removed rank — one of them will become the gadha card. You take the first turn. Use Next to go one move at a time, or Play to watch on.',
        hi: 'जोड़ियाँ फेंकी जा चुकी हैं और आपके लिए हर हाथ सीधा दिखाया गया है। नारंगी चमक हटाए गए अंक के तीन पत्तों को दिखाती है — इनमें से एक गधा पत्ता बनेगा। पहली चाल आपकी है। एक-एक चाल देखने के लिए “अगला” दबाइए, या लगातार देखने के लिए “चलाएँ”।',
      },
      snapshot: snap(
        merge(handsCards(game.afterDiscard, { highlight: suspectHighlights(game.afterDiscard, removedRank) }), discardPile(game.discardAfterInitial), {
          [game.removed]: asideDown,
        }),
        {
          seats: seats(game.afterDiscard, { turn: game.firstPlayer, safe: safeAt(game.afterDiscard) }),
          facts: [{ label: { en: 'Gadha card', hi: 'गधा पत्ता' }, value: gadhaFact(game.afterDiscard), tone: 'red' }],
        },
      ),
    },
  ]

  game.turns.forEach((t, ti) => {
    const before = t.handsBefore
    const after = t.handsAfter
    const hl = suspectHighlights(after, removedRank)
    const cards = merge(handsCards(after, { highlight: hl }), discardPile(t.discardAfter), { [game.removed]: asideDown })

    const lift = slotPos(before[t.from], t.from, t.card, 0.35)
    const drawerSpot = local(FR(t.player), 0, 0.65, 0.4)
    const isSuspect = rankOf(t.card) === removedRank
    const liveBefore = before.flat().filter((c) => rankOf(c) === removedRank).length
    const liveAfter = after.flat().filter((c) => rankOf(c) === removedRank).length

    if (t.pair) {
      cards[t.card] = {
        ...cards[t.card],
        highlight: 'green',
        via: [
          { pos: lift, faceUp: false, duration: 0.35, wait: 0.25 },
          { pos: drawerSpot, faceUp: true, duration: 0.55, wait: 0.45, arc: 0.45 },
        ],
        duration: 0.5,
        arc: 0.3,
        label: { en: 'Pair!', hi: 'जोड़ी!' },
        labelTone: 'green',
      }
      cards[t.pair[1]] = { ...cards[t.pair[1]], highlight: 'green', delay: 1.25, duration: 0.55, arc: 0.35 }
    } else {
      cards[t.card] = {
        ...cards[t.card],
        highlight: hl[t.card] ?? 'gold',
        via: [
          { pos: lift, faceUp: false, duration: 0.35, wait: 0.25 },
          { pos: drawerSpot, faceUp: true, duration: 0.55, wait: 0.4, arc: 0.45 },
        ],
        duration: 0.45,
        arc: 0.15,
        label: isSuspect && liveAfter === 1 ? { en: 'Gadha card!', hi: 'गधा पत्ता!' } : undefined,
        labelTone: 'red',
      }
    }

    const p = who(t.player)
    const f = who(t.from)
    const card = cardName(t.card)
    const vars = {
      p: p.name,
      f: f.name,
      card,
      rank: rankName(rankOf(t.card)),
      ranks: rankPlural(rankOf(t.card)),
      partner: t.pair ? cardName(t.pair[1]) : '',
    }
    const partner = t.pair ? cardName(t.pair[1]) : null

    const main: L = bi((l) =>
      l === 'en'
        ? `${p.sub.en} ${p.v('reaches', 'reach')} into ${f.pos.en} hand without looking and ${p.v('pulls', 'pull')} out the ${card.en}. ` +
          (partner
            ? `It matches the ${partner.en} already in ${p.pos.en} hand! The two ${vars.ranks.en} form a pair and go straight to the discard pile.`
            : `${p.sub.en} ${p.v('has', 'have')} no other ${vars.rank.en}, so there is no pair — the card stays in ${p.pos.en} hand, mixed in with the others.`)
        : `${p.ne.hi} बिना देखे ${f.pos.hi} हाथ से एक पत्ता खींचा — ${card.hi}। ` +
          (partner
            ? `यह ${p.pos.hi} पास पहले से मौजूद ${partner.hi} से मेल खाता है! ${vars.ranks.hi} की यह जोड़ी सीधे बीच के ढेर पर फेंक दी गई।`
            : `${p.pos.hi} पास ${vars.rank.hi} वाला कोई और पत्ता नहीं है, इसलिए जोड़ी नहीं बनी — यह पत्ता बाकी पत्तों में मिलकर ${p.pos.hi} हाथ में ही रहेगा।`),
    )

    let gadhaNote: L | null = null
    if (isSuspect && t.pair && liveBefore === 3 && liveAfter === 1) {
      const last = after.flat().find((c) => rankOf(c) === removedRank)!
      const holder = after.findIndex((h) => h.includes(last))
      const h = who(holder)
      gadhaNote = bi((l) =>
        l === 'en'
          ? `Two of the three ${rPl.en} have just paired up. That means the last one — the ${cardName(last).en} in ${h.pos.en} hand — can never be paired. It is now the gadha card!`
          : `तीन ${rPl.hi} में से दो की जोड़ी अभी बन गई। यानी आखिरी बचा ${cardName(last).hi}, जो ${h.pos.hi} हाथ में है, कभी जोड़ी नहीं बना सकता। अब यही गधा पत्ता है!`,
      )
    } else if (isSuspect && !t.pair && liveBefore === 1) {
      gadhaNote = {
        en: `Watch out — that was the gadha card! It has just moved from ${f.obj.en} to ${p.obj.en}.`,
        hi: `सावधान — यही गधा पत्ता था! यह अभी ${f.obj.hi} से ${p.pos.hi} पास पहुँच गया है।`,
      }
    } else if (isSuspect && !t.pair) {
      gadhaNote = fmtL(
        {
          en: 'That was one of the three {r} — the rank with a missing partner. One of them will end up as the gadha card.',
          hi: 'यह उन तीन {r} में से एक था — जिस अंक का एक साथी गायब है। इन्हीं में से एक आखिर में गधा पत्ता बनेगा।',
        },
        { r: rPl },
      )
    }

    const safeNotes = t.newlySafe.map((s) => {
      const x = who(s)
      return { en: `${cap(x.pos.en)} hand is now empty — ${x.subLower.en} ${x.is.en} safe!`, hi: `${x.ka.hi} हाथ खाली हो गया — ${x.sub.hi} अब सुरक्षित ${x.is.hi}!` }
    })

    const result: L =
      t.next === null
        ? (() => {
            const lz = who(game.loser)
            return { en: `Only ${lz.subLower.en} still ${lz.v('has', 'have')} a card. The game is over!`, hi: `अब सिर्फ़ ${lz.pos.hi} पास पत्ता बचा है। खेल खत्म!` }
          })()
        : (() => {
            const nx = who(t.next)
            const m = who(nextActive(after, t.next) ?? 0)
            return { en: `Next: ${nx.sub.en} ${nx.v('draws', 'draw')} from ${m.obj.en}.`, hi: `आगे: ${nx.ki.hi} बारी — पत्ता ${m.obj.hi} से खींचा जाएगा।` }
          })()

    const why: L = t.pair
      ? {
          en: 'Every pair thrown away brings a player one step closer to an empty hand — and safety.',
          hi: 'हर फेंकी गई जोड़ी खिलाड़ी को खाली हाथ — यानी सुरक्षित होने — के एक कदम और करीब ले जाती है।',
        }
      : {
          en: 'Only pairs can leave your hand. A single card has to wait until its partner comes along.',
          hi: 'हाथ से सिर्फ़ जोड़ियाँ ही निकल सकती हैं। अकेले पत्ते को अपनी जोड़ी का इंतज़ार करना पड़ता है।',
        }

    const safeList = safeAt(after)
    const badges: Record<number, L> = {}
    t.newlySafe.forEach((s) => (badges[s] = { en: 'Safe!', hi: 'सुरक्षित!' }))

    steps.push({
      id: `play-turn-${t.number}`,
      chapter: 'gameplay',
      title: { en: `Turn ${t.number} · ${p.sub.en} ${p.v('draws', 'draw')} from ${f.obj.en}`, hi: `चाल ${t.number} · ${p.ne.hi} ${f.obj.hi} से पत्ता खींचा` },
      body: joinL([main, gadhaNote, ...safeNotes]),
      why,
      result,
      snapshot: snap(cards, {
        seats: seats(after, { turn: t.player, safe: safeList, badges }),
        arrows: [{ from: local(FR(t.from), 0, 0.6, 0.12), to: local(FR(t.player), 0, 0.6, 0.12) }],
        facts: [
          { label: { en: 'Turn', hi: 'चाल' }, value: fmtL({ en: '{n} of {t}', hi: '{n} / {t}' }, { n: t.number, t: game.turns.length }) },
          { label: { en: 'Gadha card', hi: 'गधा पत्ता' }, value: gadhaFact(after), tone: 'red' },
          {
            label: { en: 'Safe players', hi: 'सुरक्षित खिलाड़ी' },
            value: safeList.length ? joinL(safeList.map((i) => who(i).sub), ', ') : { en: 'None yet', hi: 'अभी कोई नहीं' },
            tone: 'green',
          },
        ],
      }),
    })
    void ti
  })

  const last = game.turns.at(-1)!
  const finalHands = last.handsAfter
  const loserP = who(game.loser)
  const endCards = merge(handsCards(finalHands), discardPile(last.discardAfter), { [game.removed]: asideDown })
  endCards[game.gadhaCard] = {
    ...endCards[game.gadhaCard],
    highlight: 'danger',
    scale: 1.25,
    label: { en: 'The gadha card', hi: 'गधा पत्ता' },
    labelTone: 'red',
  }
  steps.push({
    id: 'play-end',
    chapter: 'gameplay',
    title: { en: `${loserP.sub.en} ${loserP.is.en} the gadha!`, hi: `${loserP.sub.hi} गधा ${loserP.is.hi}!` },
    body: {
      en: `Everyone else has emptied their hand. ${loserP.sub.en} ${loserP.is.en} left holding the ${cardName(game.gadhaCard).en} — the one ${rName.en} with no partner. The game is over and ${loserP.subLower.en} ${loserP.is.en} this round’s gadha. In many homes the gadha shuffles and deals the next round!`,
      hi: `बाकी सबके हाथ खाली हो चुके हैं। ${loserP.pos.hi} पास ${cardName(game.gadhaCard).hi} बचा है — वह अकेला ${rName.hi} जिसका कोई साथी नहीं। खेल खत्म हुआ और इस दौर का गधा ${loserP.sub.hi} ${loserP.is.hi}। कई घरों में अगला दौर गधा ही फेंटकर बाँटता है!`,
    },
    snapshot: snap(endCards, {
      camera: focus([game.loser], 0.9),
      seats: seats(finalHands, { safe: others(game.loser), loser: game.loser }),
    }),
  })
  return steps
}

// ------------------------------------------------------------------ 6. winning & losing

function winningSteps(game: OldMaidGame, removedRank: Rank): TutorialStep[] {
  const last = game.turns.at(-1)!
  const finalHands = last.handsAfter
  const pileFinal = discardPile(last.discardAfter)
  const badges: Record<number, L> = {}
  game.safeOrder.forEach((p, i) => (badges[p] = ord(i)))

  const matesInPile = last.discardAfter.filter((c) => rankOf(c) === removedRank)
  const reveal = merge(pileFinal, {
    [game.gadhaCard]: {
      pos: [-0.75, 0.35, 0.9],
      yaw: 0,
      tilt: 0.9,
      faceUp: true,
      scale: 1.5,
      highlight: 'danger',
      arc: 0.6,
      duration: 0.9,
      label: { en: 'Gadha card', hi: 'गधा पत्ता' },
      labelTone: 'red',
    },
    [game.removed]: {
      pos: [0.75, 0.35, 0.9],
      yaw: 0,
      tilt: 0.9,
      faceUp: true,
      scale: 1.5,
      highlight: 'suspect',
      delay: 0.6,
      arc: 0.6,
      duration: 0.9,
      label: { en: 'Removed at the start', hi: 'शुरू में हटाया गया' },
      labelTone: 'neutral',
    },
  })

  const four = [matesInPile[0], matesInPile[1], game.gadhaCard, game.removed]
  const fourRow = row(four, [0, 0, 0.6], { spacing: 0.85 })
  const noDraw = merge(
    patch(pileFinal, last.discardAfter, (c) => ({ pos: [c.pos[0] * 0.6 - 0.2, c.pos[1], c.pos[2] * 0.6 - 1.3] })),
    patch(fourRow, [matesInPile[0], matesInPile[1]], { highlight: 'green', arc: 0.4 }),
    patch(fourRow, [game.gadhaCard], { highlight: 'danger', arc: 0.4, label: { en: 'Left alone', hi: 'अकेला बचा' }, labelTone: 'red' }),
    patch(fourRow, [game.removed], { highlight: 'suspect', arc: 0.4, label: { en: 'Removed', hi: 'हटाया गया' }, labelTone: 'neutral' }),
  )

  const mistakes = merge(
    handsCards(H({ 0: ['H-3', 'S-3', 'D-10'] }), { highlight: { 'H-3': 'red', 'S-3': 'red' } }),
    { 'H-3': { ...handsCards(H({ 0: ['H-3', 'S-3', 'D-10'] }))['H-3'], highlight: 'red', label: { en: 'Pair still in hand!', hi: 'जोड़ी अब भी हाथ में!' }, labelTone: 'red' } },
    patch(row(['S-8', 'C-9'], [0.2, 0, -0.1], { spacing: 0.7 }), ['S-8', 'C-9'], { highlight: 'red' }),
    { 'C-9': { ...row(['S-8', 'C-9'], [0.2, 0, -0.1], { spacing: 0.7 })['C-9'], highlight: 'red', label: { en: 'Not a pair', hi: 'जोड़ी नहीं' }, labelTone: 'red' } },
  )

  const threeBefore = handsCards(H({ 1: ['S-5', 'H-5', 'D-5', 'C-2'], 2: ['S-J', 'H-J', 'D-J', 'C-J'] }), {
    highlight: { 'S-5': 'gold', 'H-5': 'gold', 'D-5': 'gold', 'S-J': 'gold', 'H-J': 'gold', 'D-J': 'gold', 'C-J': 'gold' },
  })
  const threeAfter = merge(handsCards(H({ 1: ['D-5', 'C-2'] })), {
    'S-5': { pos: [-0.5, TABLE_Y, 0.3], yaw: 0.2, faceUp: true, highlight: 'green', arc: 0.4 },
    'H-5': { pos: [-0.3, TABLE_Y + 0.006, 0.35], yaw: -0.1, faceUp: true, highlight: 'green', arc: 0.4, delay: 0.1 },
    'S-J': { pos: [0.4, TABLE_Y, -0.3], yaw: 0.1, faceUp: true, highlight: 'green', arc: 0.4, delay: 0.5 },
    'H-J': { pos: [0.6, TABLE_Y + 0.006, -0.25], yaw: -0.2, faceUp: true, highlight: 'green', arc: 0.4, delay: 0.6 },
    'D-J': { pos: [0.5, TABLE_Y + 0.012, 0.25], yaw: 0.3, faceUp: true, highlight: 'green', arc: 0.4, delay: 0.7 },
    'C-J': { pos: [0.7, TABLE_Y + 0.018, 0.3], yaw: -0.05, faceUp: true, highlight: 'green', arc: 0.4, delay: 0.8 },
  })
  threeAfter['D-5'] = { ...threeAfter['D-5'], highlight: 'gold', label: { en: 'Kept', hi: 'रखा गया' }, labelTone: 'gold' }

  return [
    {
      id: 'win-safe',
      chapter: 'winning',
      title: { en: 'How a player wins', hi: 'खिलाड़ी कैसे जीतता है' },
      body: fmtL(
        {
          en: 'Anyone who empties their hand is safe — that is a win in Gadha Chor. Some families also call the first player to go out the winner. In our game, hands emptied in this order: {order}.',
          hi: 'जिसका भी हाथ खाली हो जाए, वह सुरक्षित है — गधा चोर में यही जीत है। कुछ परिवार सबसे पहले बाहर होने वाले को विजेता भी कहते हैं। हमारे खेल में इस क्रम में हाथ खाली हुए: {order}।',
        },
        { order: listNames(game.safeOrder.map((i) => who(i).subLower)) },
      ),
      snapshot: snap(merge(handsCards(finalHands, { highlight: { [game.gadhaCard]: 'danger' } }), pileFinal), {
        seats: seats(finalHands, { safe: game.safeOrder, loser: game.loser, badges }),
      }),
    },
    {
      id: 'win-lose',
      chapter: 'winning',
      title: { en: 'How a player loses', hi: 'खिलाड़ी कैसे हारता है' },
      body: (() => {
        const lz = who(game.loser)
        const g = cardName(game.gadhaCard)
        const r = cardName(game.removed)
        return {
          en: `At the end, the hidden card is turned over for everyone to see. The ${g.en} in ${lz.pos.en} hand and the removed ${r.en} are partners — but the ${r.en} was out of the game from the very start, so ${lz.pos.en} card could never be paired.`,
          hi: `आखिर में छिपा हुआ पत्ता सबको दिखाने के लिए पलटा जाता है। ${lz.pos.hi} हाथ का ${g.hi} और हटाया गया ${r.hi} एक-दूसरे के साथी हैं — लेकिन ${r.hi} तो शुरू से ही खेल से बाहर था, इसलिए ${lz.pos.hi} पत्ते की जोड़ी कभी बन ही नहीं सकती थी।`,
        }
      })(),
      snapshot: snap(reveal, {
        camera: scaleCamera({ pos: [0, 3.6, 5.2], target: [0, 0.3, 0.6] }, T.geo.zoom),
        seats: seats(finalHands, { safe: game.safeOrder, loser: game.loser }),
      }),
    },
    {
      id: 'win-draw',
      chapter: 'winning',
      title: { en: 'Can it end in a draw?', hi: 'क्या खेल बराबरी पर खत्म हो सकता है?' },
      body: fmtL(
        {
          en: 'Never. With one card removed, 51 cards are in play — an odd number. Every rank pairs off completely except one: of the three {r}, two pair up and one is always left over. So there is always exactly one gadha, and no draw is possible.',
          hi: 'कभी नहीं। एक पत्ता हटाने के बाद खेल में 51 पत्ते रहते हैं — यानी विषम संख्या। एक अंक को छोड़कर हर अंक की पूरी जोड़ियाँ बन जाती हैं: तीन {r} में से दो की जोड़ी बनती है और एक हमेशा बच जाता है। इसलिए हमेशा ठीक एक गधा होता है, बराबरी नहीं हो सकती।',
        },
        { r: rankPlural(removedRank) },
      ),
      snapshot: snap(noDraw, { camera: T.cam.close }),
    },
    {
      id: 'win-mistakes',
      chapter: 'winning',
      title: { en: 'Common mistakes', hi: 'आम गलतियाँ' },
      body: {
        en: '1) Forgetting to throw away a pair — here you still hold two 3s. Pairs must be discarded as soon as you have them. 2) Discarding two cards of different ranks: an 8 and a 9 are not a pair, even of the same suit. 3) Showing your hand or reacting when someone takes a card — that gives away where the gadha card is.',
        hi: '1) जोड़ी फेंकना भूल जाना — यहाँ आपके पास अब भी दो तिक्कियाँ हैं। जोड़ी बनते ही उसे फेंक देना चाहिए। 2) अलग-अलग अंक के दो पत्ते फेंकना: अट्ठा और नहला जोड़ी नहीं हैं, भले ही रंग एक हो। 3) अपने पत्ते दिखा देना, या किसी के पत्ता खींचने पर चेहरे से कुछ जता देना — इससे पता चल जाता है कि गधा पत्ता कहाँ है।',
      },
      snapshot: snap(mistakes, {
        camera: focus([0]),
        seats: seats(null),
      }),
    },
    {
      id: 'win-special-before',
      chapter: 'winning',
      title: { en: 'Special situation · Three or four of a kind', hi: 'खास स्थिति · एक जैसे तीन या चार पत्ते' },
      body: {
        en: `Sometimes a hand holds three or even four cards of the same rank. ${P(1).en} has three 5s; ${P(2).en} has all four Jacks. What should each of them throw away?`,
        hi: `कभी-कभी हाथ में एक ही अंक के तीन या चारों पत्ते आ जाते हैं। ${P(1).hi} के पास तीन पंजे हैं; ${P(2).hi} के पास चारों गुलाम। दोनों को क्या फेंकना चाहिए?`,
      },
      snapshot: snap(threeBefore, { camera: focus([1, 2], 1.05), seats: seats(null) }),
    },
    {
      id: 'win-special-after',
      chapter: 'winning',
      title: { en: 'Two pairs out, one card stays', hi: 'दो जोड़ियाँ बाहर, एक पत्ता अंदर' },
      body: {
        en: `${P(1).en} throws away one pair of 5s and keeps the third 5 — it may pair later. ${P(2).en} throws away all four Jacks as two separate pairs. A pair is always exactly two cards.`,
        hi: `${P(1).hi} ने पंजों की एक जोड़ी फेंकी और तीसरा पंजा रख लिया — आगे उसकी जोड़ी बन सकती है। ${P(2).hi} ने चारों गुलाम दो अलग-अलग जोड़ियों के रूप में फेंक दिए। जोड़ी में हमेशा ठीक दो पत्ते होते हैं।`,
      },
      snapshot: snap(threeAfter, { camera: focus([1, 2], 1.05), seats: seats(null) }),
    },
    {
      id: 'win-variations',
      chapter: 'winning',
      title: { en: 'Other ways families play', hi: 'दूसरे घरों में कैसे खेलते हैं' },
      body: {
        en: 'You have learned the classic Gadha Chor: one hidden card is removed. Two other versions are common. With the Joker, one Joker is added to the full deck and whoever is left with it loses. In the Western Old Maid, one Queen is removed, leaving an unpaired Queen — the “old maid”. The rules of play are otherwise identical.',
        hi: 'आपने पारंपरिक गधा चोर सीखा: एक छिपा हुआ पत्ता हटाया जाता है। दो और तरीके भी चलन में हैं। जोकर वाले खेल में पूरी गड्डी में एक जोकर जोड़ दिया जाता है और आखिर में जिसके पास जोकर रहे, वह हारता है। पश्चिमी “ओल्ड मेड” में एक बेगम हटाई जाती है, जिससे एक बेगम बेजोड़ रह जाती है। बाकी खेलने के नियम बिल्कुल वही हैं।',
      },
      snapshot: snap(
        {
          JOKER: { pos: [-0.8, 0.4, 0.7], yaw: 0, tilt: 0.9, faceUp: true, scale: 1.5, highlight: 'gold', arc: 0.6, label: { en: 'Joker version', hi: 'जोकर वाला खेल' }, labelTone: 'gold' },
          'C-Q': { pos: [0.8, 0.4, 0.7], yaw: 0, tilt: 0.9, faceUp: true, scale: 1.5, highlight: 'suspect', arc: 0.6, delay: 0.3, label: { en: 'Queen removed', hi: 'बेगम हटाई गई' }, labelTone: 'neutral' },
        },
        { camera: scaleCamera({ pos: [0, 3.4, 5.0], target: [0, 0.4, 0.6] }, T.geo.zoom), seats: seats(null) },
      ),
    },
  ]
}

// ------------------------------------------------------------------ 7. strategy

function strategySteps(game: OldMaidGame, removedRank: Rank): TutorialStep[] {
  const hand: CardCode[] = ['S-2', 'H-9', 'D-J', 'C-4', 'H-K']
  const shuffledHand: CardCode[] = ['D-J', 'H-K', 'S-2', 'C-4', 'H-9']
  const last = game.turns.at(-1)!

  // Group the final discard pile by rank: the rank with fewer cards is the gadha rank.
  const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'] as Rank[]
  const grouped: Record<string, CardState> = {}
  ranks.forEach((r, ri) => {
    const cs = last.discardAfter.filter((c) => rankOf(c) === r)
    cs.forEach((c, k) => {
      grouped[c] = {
        pos: [-3.0 + ri * 0.5, TABLE_Y + k * 0.004, -1.0 + k * 0.32],
        yaw: 0,
        faceUp: true,
        highlight: r === removedRank ? 'danger' : undefined,
        delay: ri * 0.06,
        arc: 0.3,
      }
    })
  })
  const firstOdd = last.discardAfter.find((c) => rankOf(c) === removedRank)
  if (firstOdd)
    grouped[firstOdd] = {
      ...grouped[firstOdd],
      label: fmtL({ en: 'Only two {r}', hi: 'सिर्फ़ दो {r}' }, { r: rankPlural(removedRank) }),
      labelTone: 'red',
    }

  return [
    {
      id: 'tip-mix',
      chapter: 'strategy',
      title: { en: 'Beginner tip · Mix your cards', hi: 'शुरुआती सुझाव · पत्ते मिलाते रहिए' },
      body: {
        en: 'After every draw, quietly rearrange your hand. If you always put new cards at the end, the player on your right can work out which card you just received — including the gadha card.',
        hi: 'हर बार पत्ता खींचने के बाद चुपचाप अपने पत्तों का क्रम बदल दीजिए। अगर आप नया पत्ता हमेशा आखिर में रखेंगे, तो दाईं ओर वाला खिलाड़ी समझ जाएगा कि आपको अभी कौन-सा पत्ता मिला — गधा पत्ता भी।',
      },
      snapshot: snap(
        stagger(
          patch(handsCards(H({ 0: shuffledHand })), ['H-K'], { highlight: 'danger' }),
          shuffledHand,
          0.12,
          { arc: 0.35, duration: 0.55 },
        ),
        { camera: focus([0]), seats: seats(null) },
      ),
      holdSeconds: 1,
    },
    {
      id: 'tip-face',
      chapter: 'strategy',
      title: { en: 'Beginner tip · Keep a straight face', hi: 'शुरुआती सुझाव · चेहरा शांत रखिए' },
      body: {
        en: `When ${P(T.dealer).en} reaches for your cards, do not smile, flinch or hold one card tighter. Players watch faces closely — a nervous look is often the only clue to where the gadha card is hiding.`,
        hi: `जब ${P(T.dealer).hi} आपके पत्तों की ओर हाथ बढ़ाए, तो न मुस्कुराइए, न झिझकिए, न किसी पत्ते को कसकर पकड़िए। खिलाड़ी चेहरे ध्यान से देखते हैं — घबराया हुआ चेहरा अक्सर अकेला सुराग होता है कि गधा पत्ता कहाँ छिपा है।`,
      },
      snapshot: snap(handsCards(H({ 0: hand }), { highlight: { 'H-K': 'danger' } }), {
        camera: focus([0, T.dealer]),
        seats: seats(null, { turn: T.dealer }),
        arrows: [{ from: local(FR(0), 0, 0.6, 0.15), to: local(FR(T.dealer), 0, 0.6, 0.15) }],
      }),
    },
    {
      id: 'tip-track',
      chapter: 'strategy',
      title: { en: 'Advanced tip · Read the discard pile', hi: 'उन्नत सुझाव · फेंके गए पत्ते पढ़िए' },
      body: fmtL(
        {
          en: 'Every pair is thrown face up, so the discard pile is public information. Sort it in your head by rank: every rank eventually shows four cards — except the gadha rank, which can only ever show two. Here the {r} stand out. Late in a game, this tells you which card to fear.',
          hi: 'हर जोड़ी सीधी फेंकी जाती है, इसलिए फेंके गए पत्ते सबके सामने होते हैं। मन ही मन उन्हें अंक के हिसाब से छाँटिए: आखिर तक हर अंक के चार पत्ते दिखते हैं — सिवाय गधे वाले अंक के, जिसके सिर्फ़ दो ही दिख सकते हैं। यहाँ {r} अलग दिख रहे हैं। खेल के आखिर में इससे पता चल जाता है कि किस पत्ते से डरना है।',
        },
        { r: rankPlural(removedRank) },
      ),
      snapshot: snap(grouped, { camera: scaleCamera({ pos: [0, 7.2, 3.6], target: [0, 0, -0.5] }, Math.max(1, T.geo.zoom * 0.95)) }),
      holdSeconds: 2,
    },
    {
      id: 'tip-bait',
      chapter: 'strategy',
      title: { en: 'Advanced tip · Placing the gadha card', hi: 'उन्नत सुझाव · गधा पत्ता कहाँ रखें' },
      body: {
        en: 'If you hold the gadha card, think about where the next player usually picks. Many people grab a card that sticks out slightly or sits in the middle. Some players place the gadha card there as bait; others hide it at the edge. Change your habit so nobody can read you.',
        hi: 'अगर गधा पत्ता आपके पास है, तो सोचिए कि अगला खिलाड़ी आमतौर पर कहाँ से पत्ता उठाता है। कई लोग थोड़ा बाहर निकला हुआ या बीच वाला पत्ता उठाते हैं। कुछ खिलाड़ी गधा पत्ता चारा बनाकर वहीं रखते हैं; कुछ उसे किनारे पर छिपाते हैं। अपनी आदत बदलते रहिए ताकि कोई आपको पढ़ न सके।',
      },
      snapshot: snap(handsCards(H({ 0: hand }), { raised: ['D-J'], highlight: { 'D-J': 'danger' } }), {
        camera: focus([0]),
        seats: seats(null, { turn: T.dealer }),
        arrows: [{ from: local(FR(0), 0.2, 0.9, 0.15), to: local(FR(T.dealer), 0, 0.6, 0.15) }],
      }),
    },
    {
      id: 'tip-luck',
      chapter: 'strategy',
      title: { en: 'Enjoy the luck', hi: 'किस्मत का मज़ा लीजिए' },
      body: {
        en: 'Gadha Chor is mostly a game of chance — the cards you draw are chosen blind. Do not worry about losing; being the gadha is part of the fun, and the next round starts in seconds. Play quickly, keep the table lively and tease the gadha kindly!',
        hi: 'गधा चोर ज़्यादातर किस्मत का खेल है — आप जो पत्ते खींचते हैं, वे बिना देखे चुने जाते हैं। हारने की चिंता मत कीजिए; गधा बनना भी मज़े का हिस्सा है, और अगला दौर पल भर में शुरू हो जाता है। जल्दी-जल्दी खेलिए, माहौल खुशनुमा रखिए और गधे को प्यार से छेड़िए!',
      },
      snapshot: snap(stack(createDeck(), CENTER, { faceUp: false }), { camera: T.cam.low, seats: seats(null) }),
    },
  ]
}

export function sortedCopy(h: CardCode[]) {
  return sortHand(h)
}

export default buildOldMaid
