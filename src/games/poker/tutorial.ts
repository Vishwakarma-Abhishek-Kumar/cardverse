/** Texas Hold'em lesson: hand rankings, then one full hand at the learner's table with chips. */
import type { L } from '../../i18n/types'
import type { CardCast, CardState, Highlight, ObjectCast, ObjectState, TutorialDefinition, TutorialStep, Vec3 } from '../../engine/types'
import { TABLE_Y, row, stack, stagger } from '../../engine/layout'
import type { TableConfig } from '../../engine/table'
import { createKit, ko, namesList, range, tidyHindi, type Kit } from '../shared/kit'
import { cardName, createDeck, type CardCode } from '../shared/standard'
import { BB, SB, START, simulate, type Action, type Category, type HoldemHand, type Round, type Street } from './rules'
import { quiz } from './quiz'

export const CATEGORY: Record<Category, L> = {
  0: { en: 'High card', hi: 'हाई कार्ड' },
  1: { en: 'One pair', hi: 'एक जोड़ी' },
  2: { en: 'Two pair', hi: 'दो जोड़ी' },
  3: { en: 'Three of a kind', hi: 'तीन एक जैसे' },
  4: { en: 'Straight', hi: 'स्ट्रेट (लगातार)' },
  5: { en: 'Flush', hi: 'फ़्लश (एक ही रंग)' },
  6: { en: 'Full house', hi: 'फ़ुल हाउस' },
  7: { en: 'Four of a kind', hi: 'चार एक जैसे' },
  8: { en: 'Straight flush', hi: 'स्ट्रेट फ़्लश' },
  9: { en: 'Royal flush', hi: 'रॉयल फ़्लश' },
}

const STREET: Record<Street, L> = {
  preflop: { en: 'Pre-flop', hi: 'प्री-फ़्लॉप' },
  flop: { en: 'The flop', hi: 'फ़्लॉप' },
  turn: { en: 'The turn', hi: 'टर्न' },
  river: { en: 'The river', hi: 'रिवर' },
}

const BOARD_AT: Vec3 = [0, 0, -0.15]
const POT_AT: Vec3 = [0, 0, -1.15]

function demo(n: number): HoldemHand {
  let fallback: HoldemHand | null = null
  for (let seed = 1; seed < 900; seed++) {
    const g = simulate(n, seed)
    const youIn = !g.rounds[0].foldedAfter.includes(0)
    const folds = g.rounds.some((r) => r.actions.some((a) => a.kind === 'fold'))
    const bets = g.rounds.some((r) => r.actions.some((a) => a.kind === 'bet' || a.kind === 'raise'))
    if (youIn && g.showdown.length >= 2 && (folds || n === 2) && bets) {
      const mine = g.showdown.find((s) => s.seat === 0)
      if (g.winners.length === 1 && g.winners[0] === 0 && mine && mine.hand.cat >= 2) return g
      fallback ??= g
    }
  }
  return fallback ?? simulate(n, 1)
}

export function buildPoker(table: TableConfig): TutorialDefinition {
  const n = table.names.length
  const H = demo(n)
  const K = createKit(table, { dealer: H.dealer })
  const deck = createDeck()
  const cast: CardCast[] = deck.map((c) => ({ id: c, face: c, name: cardName(c) }))
  const objects: ObjectCast[] = [
    { id: 'button', kind: 'dealer' },
    { id: 'pot', kind: 'chips', color: '#d9b45a' },
    ...range(n).flatMap((i) => [
      { id: `stack-${i}`, kind: 'chips' as const, color: '#e8e1d4' },
      { id: `bet-${i}`, kind: 'chips' as const, color: '#ff4a1c' },
    ]),
  ]
  const chips = (v: number, per: number) => Math.max(1, Math.min(12, Math.round(v / per)))
  const amt = (v: number): L => ({ en: String(v), hi: String(v) })

  /** Chip objects for a moment of the hand. */
  const table3d = (stacks: number[], bets: number[], pot: number, opts: { button?: boolean } = {}): Record<string, ObjectState> => {
    const out: Record<string, ObjectState> = {}
    if (opts.button !== false) out.button = { pos: K.spot(H.dealer, 0.55, -0.95, TABLE_Y) }
    out.pot = pot ? { pos: POT_AT, count: chips(pot, 20), label: { en: `Pot ${pot}`, hi: `पॉट ${pot}` }, labelTone: 'gold' } : { pos: POT_AT, hidden: true }
    range(n).forEach((i) => {
      out[`stack-${i}`] = { pos: K.spot(i, 0.2, 1.2, TABLE_Y), count: chips(stacks[i], 25), label: amt(stacks[i]), labelTone: 'neutral' }
      out[`bet-${i}`] = bets[i] ? { pos: K.spot(i, 1.05, 0.45, TABLE_Y), count: chips(bets[i], 10), label: amt(bets[i]), labelTone: 'gold' } : { pos: K.spot(i, 1.05, 0.45, TABLE_Y), hidden: true }
    })
    return out
  }
  const boardCards = (cs: CardCode[], hl?: Record<string, Highlight>, fresh = 0): Record<string, CardState> => {
    const r = row(cs, BOARD_AT, { spacing: 0.72 })
    cs.forEach((c, i) => (r[c] = { ...r[c], faceUp: true, highlight: hl?.[c], delay: i >= cs.length - fresh ? (i - (cs.length - fresh)) * 0.25 : 0, arc: 0.4 }))
    return r
  }
  const holeCards = (folded: number[] = [], hl?: Record<string, Highlight>) =>
    K.hands(H.hole, { faceUp: range(n).map((i) => !folded.includes(i)), highlight: hl })
  const restDeck = deck.filter((c) => !H.hole.flat().includes(c) && !H.board.includes(c))
  const deckPile = () => stack(restDeck, K.spot(H.dealer, 0.9, 1.0), { gap: 0.003 })

  const steps: TutorialStep[] = [...intro(K), ...cards(), ...setup(), ...rules(), ...gameplay(), ...winning(), ...strategy()]
  steps.push({
    id: 'quiz',
    chapter: 'quiz',
    title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
    body: {
      en: 'A few quick questions about hand rankings and betting. Pick an answer to see why it is right or wrong.',
      hi: 'हाथों के क्रम और दाँव पर कुछ छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
    },
    snapshot: K.snap(row(['S-A', 'S-K', 'S-Q', 'S-J', 'S-10'] as CardCode[], [0, 0, 0.3], { spacing: 0.75 }), { camera: K.cam.close, seats: K.seats() }),
  })

  return {
    gameId: 'poker',
    seatCount: n,
    table: { surface: 'felt', felt: '#123a2a', rim: '#2a1a12', ...K.geo.theme },
    cards: cast,
    objects,
    steps: tidyHindi(steps),
    quiz,
  }

  // ------------------------------------------------------------------ intro
  function intro(K: Kit): TutorialStep[] {
    const start = table3d(Array(n).fill(START), Array(n).fill(0), 0)
    return [
      {
        id: 'intro-welcome',
        chapter: 'intro',
        title: { en: 'Welcome to Texas Hold’em', hi: 'टेक्सस होल्डेम में आपका स्वागत है' },
        body: {
          en: 'Texas Hold’em is the world’s most popular form of poker. Each player gets two private cards and shares five face-up cards in the middle. You win chips by holding the best hand — or by making everyone else give up.',
          hi: 'टेक्सस होल्डेम दुनिया में सबसे ज़्यादा खेला जाने वाला पोकर है। हर खिलाड़ी को दो निजी पत्ते मिलते हैं, और बीच में पाँच खुले पत्ते सबके साझा होते हैं। सबसे अच्छा हाथ बनाकर — या बाकी सबको हार मानने पर मजबूर करके — चिप्स जीतिए।',
        },
        snapshot: K.snap(stack(deck, [0, 0, 0], { gap: 0.004 }), { camera: K.cam.low, objects: start, seats: K.seats() }),
      },
      {
        id: 'intro-objective',
        chapter: 'intro',
        title: { en: 'The objective', hi: 'खेल का लक्ष्य' },
        body: {
          en: 'Every hand, players bet chips into a pot in the middle. The pot goes to the player with the best five-card hand at the end — or to the last player left if everyone else folds. Win chips over many hands.',
          hi: 'हर बाज़ी में खिलाड़ी बीच के पॉट में चिप्स का दाँव लगाते हैं। आखिर में पॉट उसे मिलता है जिसका पाँच पत्तों का हाथ सबसे अच्छा हो — या उसे, जो अकेला बचा रहे जब बाकी सब पत्ते फेंक दें। कई बाज़ियों में चिप्स जीतते जाइए।',
        },
        snapshot: K.snap(boardCards(['H-A', 'D-K', 'S-9', 'C-4', 'H-2'] as CardCode[]), { camera: K.cam.close, objects: { ...start, pot: { pos: POT_AT, count: 8, label: { en: 'Pot', hi: 'पॉट' }, labelTone: 'gold' } } }),
      },
      {
        id: 'intro-players',
        chapter: 'intro',
        title: { en: 'Players, chips and the button', hi: 'खिलाड़ी, चिप्स और बटन' },
        body: {
          en: `Hold’em is played by 2 to 10 players. Your table has ${n}: ${namesList(K.ps.map((p) => p.subLower)).en}. Everyone starts with ${START} chips. The white disc is the dealer button — it shows who deals this hand and moves one seat clockwise every hand.`,
          hi: `होल्डेम 2 से 10 खिलाड़ी खेलते हैं। आपकी मेज़ पर ${n} खिलाड़ी हैं: ${namesList(K.ps.map((p) => p.subLower)).hi}। सब ${START} चिप्स से शुरू करते हैं। सफ़ेद गोल टुकड़ा डीलर बटन है — यह बताता है कि इस बाज़ी में पत्ते कौन बाँट रहा है, और हर बाज़ी के बाद घड़ी की दिशा में एक सीट आगे बढ़ता है।`,
        },
        snapshot: K.snap({}, { objects: start, seats: K.seats({ badges: { [H.dealer]: { en: 'Dealer', hi: 'डीलर' } } }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ cards
  function cards(): TutorialStep[] {
    const groups: { cat: Category; cards: CardCode[] }[][] = [
      [
        { cat: 9, cards: ['S-A', 'S-K', 'S-Q', 'S-J', 'S-10'] },
        { cat: 8, cards: ['H-9', 'H-8', 'H-7', 'H-6', 'H-5'] },
        { cat: 7, cards: ['C-4', 'D-4', 'H-4', 'S-4', 'D-K'] },
      ],
      [
        { cat: 6, cards: ['S-K', 'H-K', 'D-K', 'C-9', 'S-9'] },
        { cat: 5, cards: ['D-A', 'D-J', 'D-8', 'D-6', 'D-2'] },
        { cat: 4, cards: ['C-10', 'H-9', 'S-8', 'D-7', 'C-6'] },
      ],
      [
        { cat: 3, cards: ['C-8', 'H-8', 'S-8', 'H-K', 'C-3'] },
        { cat: 2, cards: ['H-J', 'C-J', 'D-5', 'S-5', 'H-2'] },
        { cat: 1, cards: ['S-A', 'D-A', 'C-Q', 'H-7', 'S-4'] },
        { cat: 0, cards: ['C-K', 'D-10', 'S-6', 'H-3', 'D-2'] },
      ],
    ]
    const layout = (g: { cat: Category; cards: CardCode[] }[]) => {
      const out: Record<string, CardState> = {}
      const top = -((g.length - 1) * 0.95) / 2 + 0.25
      g.forEach((r, ri) => {
        const rr = row(r.cards, [0.4, 0, top + ri * 0.95], { spacing: 0.62 })
        r.cards.forEach((c, i) => {
          out[c] = { ...rr[c], faceUp: true, delay: ri * 0.25 + i * 0.05, arc: 0.3, label: i === 0 ? CATEGORY[r.cat] : undefined, labelTone: 'gold' }
        })
      })
      return out
    }
    const cam = { pos: [0, 6.2 * K.geo.zoom * 0.8, 3.2] as Vec3, target: [0, 0, 0.3] as Vec3 }
    const hole: CardCode[] = ['H-J', 'C-J']
    const brd: CardCode[] = ['D-J', 'S-5', 'H-9', 'C-5', 'S-A']
    const bestFive: CardCode[] = ['H-J', 'C-J', 'D-J', 'S-5', 'C-5']
    const ex: Record<string, CardState> = {
      ...boardCards(brd, Object.fromEntries(brd.map((c) => [c, bestFive.includes(c) ? 'gold' : undefined])) as Record<string, Highlight>),
    }
    const hr = row(hole, [0, 0, 1.25], { spacing: 0.75 })
    hole.forEach((c) => (ex[c] = { ...hr[c], faceUp: true, highlight: 'gold', label: c === hole[0] ? { en: 'Your two cards', hi: 'आपके दो पत्ते' } : undefined, labelTone: 'gold' }))
    return [
      {
        id: 'cards-top',
        chapter: 'cards',
        title: { en: 'Hand rankings · the monsters', hi: 'हाथों का क्रम · सबसे ताकतवर' },
        body: {
          en: 'Poker hands are always five cards. The very best: a Royal flush (A-K-Q-J-10 of one suit), then any Straight flush (five in a row, one suit), then Four of a kind.',
          hi: 'पोकर का हाथ हमेशा पाँच पत्तों का होता है। सबसे ऊपर: रॉयल फ़्लश (एक ही रंग के इक्का-बादशाह-बेगम-गुलाम-दहला), फिर कोई भी स्ट्रेट फ़्लश (एक रंग के पाँच लगातार पत्ते), फिर चार एक जैसे।',
        },
        snapshot: K.snap(layout(groups[0]), { camera: cam }),
      },
      {
        id: 'cards-middle',
        chapter: 'cards',
        title: { en: 'Hand rankings · strong hands', hi: 'हाथों का क्रम · मज़बूत हाथ' },
        body: {
          en: 'Next come the Full house (three of a kind plus a pair), the Flush (any five cards of one suit) and the Straight (five in a row of mixed suits). An Ace can be high (10-J-Q-K-A) or low (A-2-3-4-5).',
          hi: 'इसके बाद फ़ुल हाउस (तीन एक जैसे और एक जोड़ी), फ़्लश (एक ही रंग के कोई भी पाँच पत्ते) और स्ट्रेट (अलग-अलग रंगों के पाँच लगातार पत्ते)। इक्का सबसे ऊपर (10-गुलाम-बेगम-बादशाह-इक्का) या सबसे नीचे (इक्का-2-3-4-5) गिना जा सकता है।',
        },
        snapshot: K.snap(layout(groups[1]), { camera: cam }),
      },
      {
        id: 'cards-low',
        chapter: 'cards',
        title: { en: 'Hand rankings · everyday hands', hi: 'हाथों का क्रम · आम हाथ' },
        body: {
          en: 'Most pots are won by these: Three of a kind, Two pair, One pair — and if nobody has even a pair, the highest card decides. When two players have the same kind of hand, the higher cards win.',
          hi: 'ज़्यादातर पॉट इन्हीं से जीते जाते हैं: तीन एक जैसे, दो जोड़ी, एक जोड़ी — और अगर किसी के पास जोड़ी भी न हो, तो सबसे बड़ा पत्ता फ़ैसला करता है। दो खिलाड़ियों के हाथ एक ही तरह के हों, तो बड़े पत्तों वाला जीतता है।',
        },
        snapshot: K.snap(layout(groups[2]), { camera: cam }),
      },
      {
        id: 'cards-seven',
        chapter: 'cards',
        title: { en: 'Best five of seven', hi: 'सात में से सबसे अच्छे पाँच' },
        body: {
          en: 'You make your hand from your two private cards plus the five shared cards — any five of those seven. Here your two Jacks join the board’s Jack and pair of fives: a Full house, Jacks over fives.',
          hi: 'आपका हाथ आपके दो निजी पत्तों और पाँच साझा पत्तों से बनता है — इन सात में से कोई भी पाँच। यहाँ आपके दो गुलाम, बीच के एक गुलाम और दो पंजों के साथ मिलकर फ़ुल हाउस बनाते हैं।',
        },
        snapshot: K.snap(ex, { camera: K.cam.close }),
      },
    ]
  }

  // ------------------------------------------------------------------ setup
  function setup(): TutorialStep[] {
    const S = K.who(H.sb)
    const B = K.who(H.bb)
    const bets = range(n).map((i) => (i === H.sb ? SB : i === H.bb ? BB : 0))
    const stacks0 = range(n).map((i) => START - bets[i])
    const piles: Record<string, CardState> = {}
    H.hole.forEach((h, p) => Object.assign(piles, stack(h, K.spot(p, 0.15), { yaw: K.FR(p).yaw, gap: 0.006 })))
    const order = range(2).flatMap((r) => range(n).map((k) => H.hole[(H.sb + k) % n][r]))
    return [
      {
        id: 'setup-blinds',
        chapter: 'setup',
        title: { en: 'The blinds', hi: 'ब्लाइंड्स' },
        body: {
          en: `Before any cards are dealt, two players must bet to get the action going. ${n === 2 ? `With two players, the dealer — ${S.subLower.en} — posts the small blind` : `The player on the dealer’s left — ${S.subLower.en} — posts the small blind`} of ${SB} chips, and ${B.subLower.en} ${B.v('posts', 'post')} the big blind of ${BB}.`,
          hi: `पत्ते बँटने से पहले, खेल शुरू करने के लिए दो खिलाड़ियों को दाँव लगाना ही पड़ता है। ${n === 2 ? `दो खिलाड़ी हों तो डीलर — ${S.subLower.hi} — स्मॉल ब्लाइंड लगाते हैं` : `डीलर की बाईं ओर वाले — ${S.subLower.hi} — स्मॉल ब्लाइंड लगाते हैं`}: ${SB} चिप्स, और ${B.subLower.hi} बिग ब्लाइंड लगाते हैं: ${BB}।`,
        },
        snapshot: K.snap(deckPile(), {
          objects: table3d(stacks0, bets, 0),
          seats: K.seats({ badges: { [H.sb]: { en: 'Small blind', hi: 'स्मॉल ब्लाइंड' }, [H.bb]: { en: 'Big blind', hi: 'बिग ब्लाइंड' } } }),
        }),
      },
      {
        id: 'setup-deal',
        chapter: 'setup',
        title: { en: 'Two cards each', hi: 'हर किसी को दो पत्ते' },
        body: {
          en: 'The dealer gives everyone two cards face down, one at a time. These are your hole cards — only you see them. In this lesson every hand is shown face up so you can follow each decision.',
          hi: 'डीलर सबको एक-एक करके दो उल्टे पत्ते देता है। ये आपके “होल कार्ड” हैं — इन्हें सिर्फ़ आप देखते हैं। इस पाठ में हर हाथ सीधा दिखाया गया है ताकि आप हर फ़ैसला समझ सकें।',
        },
        snapshot: K.snap({ ...deckPile(), ...stagger(piles, order, 0.08, { arc: 0.5, duration: 0.4 }) }, { objects: table3d(stacks0, bets, 0), seats: K.seats() }),
        holdSeconds: 1,
      },
      {
        id: 'setup-look',
        chapter: 'setup',
        title: { en: 'Look at your cards', hi: 'अपने पत्ते देखिए' },
        body: {
          en: `You hold the ${cardName(H.hole[0][0]).en} and the ${cardName(H.hole[0][1]).en}. Now the first round of betting begins.`,
          hi: `आपके पास ${cardName(H.hole[0][0]).hi} और ${cardName(H.hole[0][1]).hi} हैं। अब दाँव का पहला दौर शुरू होता है।`,
        },
        snapshot: K.snap({ ...deckPile(), ...holeCards() }, { camera: K.focus([0], 1.05), objects: table3d(stacks0, bets, 0), seats: K.seats() }),
      },
    ]
  }

  // ------------------------------------------------------------------ rules
  function rules(): TutorialStep[] {
    const base = table3d(Array(n).fill(START), Array(n).fill(0), 0)
    const actionsDemo = { ...base, 'bet-1': { pos: K.spot(1, 1.05, 0.45, TABLE_Y), count: 2, label: amt(20), labelTone: 'gold' as const } }
    return [
      {
        id: 'rule-actions',
        chapter: 'rules',
        title: { en: 'Rule 1 · Your choices', hi: 'नियम 1 · आपके विकल्प' },
        body: {
          en: 'When it is your turn: if nobody has bet, you may check (pass) or bet. If someone has bet, you may fold (give up your cards), call (match the bet) or raise (bet more). To stay in, you must always match the biggest bet.',
          hi: 'आपकी बारी पर: अगर किसी ने दाँव नहीं लगाया, तो आप चेक (आगे बढ़ाना) या बेट कर सकते हैं। अगर किसी ने दाँव लगाया है, तो फ़ोल्ड (पत्ते छोड़ना), कॉल (उतना ही दाँव) या रेज़ (और ज़्यादा दाँव) कर सकते हैं। खेल में बने रहने के लिए सबसे बड़े दाँव की बराबरी करनी ही होती है।',
        },
        snapshot: K.snap({}, { objects: actionsDemo, seats: K.seats({ turn: 0, badges: { 1: { en: 'Bet 20', hi: 'बेट 20' } } }) }),
      },
      {
        id: 'rule-rounds',
        chapter: 'rules',
        title: { en: 'Rule 2 · Four betting rounds', hi: 'नियम 2 · दाँव के चार दौर' },
        body: {
          en: 'Betting happens four times: after the hole cards (pre-flop), after three shared cards are dealt (the flop), after a fourth (the turn) and after the fifth (the river). Each round ends when everyone still in has put in the same amount.',
          hi: 'दाँव चार बार लगते हैं: होल कार्ड के बाद (प्री-फ़्लॉप), तीन साझा पत्ते खुलने के बाद (फ़्लॉप), चौथे के बाद (टर्न) और पाँचवें के बाद (रिवर)। हर दौर तब खत्म होता है जब खेल में बचे सबने बराबर चिप्स लगा दिए हों।',
        },
        snapshot: K.snap(Object.fromEntries(H.board.map((c, i) => [c, { ...boardCards(H.board)[c], label: i === 0 ? STREET.flop : i === 3 ? STREET.turn : i === 4 ? STREET.river : undefined, labelTone: 'gold' as const, delay: i < 3 ? i * 0.15 : i * 0.4 }])), { camera: K.cam.close, objects: base }),
      },
      {
        id: 'rule-order',
        chapter: 'rules',
        title: { en: 'Rule 3 · Who acts first', hi: 'नियम 3 · पहले कौन बोलता है' },
        body: {
          en: `Action always moves clockwise. Before the flop, the player after the big blind speaks first; on later rounds, the first player still in to the left of the dealer speaks first. ${n === 2 ? 'With two players, the dealer acts first before the flop and last after it.' : ''}`,
          hi: `बोलने की बारी हमेशा घड़ी की दिशा में चलती है। फ़्लॉप से पहले, बिग ब्लाइंड के बाद वाला खिलाड़ी पहले बोलता है; बाद के दौरों में डीलर की बाईं ओर खेल में बचा पहला खिलाड़ी पहले बोलता है। ${n === 2 ? 'दो खिलाड़ी हों तो फ़्लॉप से पहले डीलर पहले बोलता है और उसके बाद आखिर में।' : ''}`,
        },
        snapshot: K.snap({}, {
          objects: base,
          seats: K.seats({ badges: { [H.dealer]: { en: 'Dealer', hi: 'डीलर' } } }),
          arrows: range(n).map((i) => ({ from: K.spot(i, 0.35, -0.75, 0.1), to: K.spot(K.left(i), 0.35, 0.75, 0.1), color: '#ff7a52', height: 0.5 })),
        }),
      },
      {
        id: 'rule-showdown',
        chapter: 'rules',
        title: { en: 'Rule 4 · Showdown', hi: 'नियम 4 · शोडाउन' },
        body: {
          en: 'If two or more players are still in after the river betting, they turn their cards over. The best five-card hand takes the whole pot. An exact tie splits the pot evenly.',
          hi: 'अगर रिवर के दाँव के बाद भी दो या ज़्यादा खिलाड़ी बचे हों, तो वे अपने पत्ते खोलते हैं। सबसे अच्छा पाँच पत्तों का हाथ पूरा पॉट ले जाता है। बिल्कुल बराबरी हो, तो पॉट बराबर बँट जाता है।',
        },
        result: { en: 'You know the rules. Now watch a full hand at your table.', hi: 'अब आप नियम जानते हैं। चलिए, आपकी मेज़ पर एक पूरी बाज़ी देखते हैं।' },
        snapshot: K.snap({}, { objects: { ...base, pot: { pos: POT_AT, count: 10, label: { en: 'Pot', hi: 'पॉट' }, labelTone: 'gold' } }, seats: K.seats() }),
      },
    ]
  }

  // ------------------------------------------------------------------ gameplay
  function actionText(a: Action): L {
    const p = K.who(a.seat)
    switch (a.kind) {
      case 'fold':
        return { en: `${p.sub.en} ${p.v('folds', 'fold')}`, hi: `${p.ne.hi} पत्ते छोड़ दिए` }
      case 'check':
        return { en: `${p.sub.en} ${p.v('checks', 'check')}`, hi: `${p.ne.hi} चेक किया` }
      case 'call':
        return { en: `${p.sub.en} ${p.v('calls', 'call')} ${a.amount}`, hi: `${p.ne.hi} ${a.amount} से कॉल किया` }
      case 'bet':
        return { en: `${p.sub.en} ${p.v('bets', 'bet')} ${a.amount}`, hi: `${p.ne.hi} ${a.amount} की बेट लगाई` }
      case 'raise':
        return { en: `${p.sub.en} ${p.v('raises', 'raise')} to ${a.to}`, hi: `${p.ne.hi} रेज़ करके ${a.to} कर दिया` }
    }
  }

  function gameplay(): TutorialStep[] {
    const steps: TutorialStep[] = []
    let stacks = range(n).map(() => START)
    let pot = 0
    let folded: number[] = []
    H.rounds.forEach((r: Round, ri) => {
      const prevBoard = ri === 0 ? [] : H.rounds[ri - 1].board
      if (r.street !== 'preflop') {
        const fresh = r.board.length - prevBoard.length
        steps.push({
          id: `play-deal-${r.street}`,
          chapter: 'gameplay',
          title: { en: `${STREET[r.street].en}: ${fresh === 3 ? 'three shared cards' : 'one more card'}`, hi: `${STREET[r.street].hi}: ${fresh === 3 ? 'तीन साझा पत्ते' : 'एक और पत्ता'}` },
          body: {
            en: `The dealer burns one card face down, then turns ${fresh === 3 ? 'three cards' : 'one card'} face up: ${r.board.slice(-fresh).map((c) => cardName(c).en).join(', ')}. Everyone still in can use ${r.board.length === 3 ? 'these' : 'all of these'} cards.`,
            hi: `डीलर एक पत्ता उल्टा हटा देता है, फिर ${fresh === 3 ? 'तीन पत्ते' : 'एक पत्ता'} खोलता है: ${r.board.slice(-fresh).map((c) => cardName(c).hi).join(', ')}। खेल में बचा हर खिलाड़ी इन पत्तों का इस्तेमाल कर सकता है।`,
          },
          snapshot: K.snap({ ...deckPile(), ...holeCards(folded), ...boardCards(r.board, undefined, fresh) }, {
            objects: table3d(stacks, Array(n).fill(0), pot),
            seats: K.seats({ out: folded, info: info(stacks) }),
          }),
        })
      }
      const bets = range(n).map(() => 0)
      if (r.street === 'preflop') {
        bets[H.sb] = SB
        bets[H.bb] = BB
      }
      r.actions.forEach((a) => (bets[a.seat] = a.to))
      const said = r.actions.map(actionText)
      const raised = r.actions.some((a) => a.kind === 'bet' || a.kind === 'raise')
      steps.push({
        id: `play-bet-${r.street}`,
        chapter: 'gameplay',
        title: { en: `${STREET[r.street].en} betting`, hi: `${STREET[r.street].hi} का दाँव` },
        body: {
          en: `${said.map((s) => s.en).join('. ')}. ${raised ? '' : 'Nobody bets, so the round costs nothing. '}The pot is now ${r.potAfter}.`,
          hi: `${said.map((s) => s.hi).join('। ')}। ${raised ? '' : 'किसी ने बेट नहीं लगाई, इसलिए यह दौर मुफ़्त गया। '}अब पॉट ${r.potAfter} का है।`,
        },
        snapshot: K.snap({ ...deckPile(), ...holeCards(r.foldedAfter), ...boardCards(r.board) }, {
          objects: table3d(r.stacksAfter, bets, pot),
          seats: K.seats({ out: r.foldedAfter, info: info(r.stacksAfter), badges: Object.fromEntries(r.actions.map((a) => [a.seat, actionBadge(a)])) }),
          facts: [{ label: { en: 'Pot', hi: 'पॉट' }, value: amt(r.potAfter), tone: 'gold' }],
        }),
      })
      stacks = r.stacksAfter
      pot = r.potAfter
      folded = r.foldedAfter
    })

    const final = H.rounds[H.rounds.length - 1]
    const w = K.who(H.winners[0])
    if (H.showdown.length) {
      const hl: Record<string, Highlight> = {}
      H.showdown.forEach((s) => s.hand.cards.forEach((c) => (hl[c] = H.winners.includes(s.seat) ? 'gold' : hl[c] ?? undefined!)))
      const lines = H.showdown.map((s) => {
        const p = K.who(s.seat)
        return { en: `${p.sub.en}: ${CATEGORY[s.hand.cat].en.toLowerCase()}`, hi: `${p.sub.hi}: ${CATEGORY[s.hand.cat].hi}` }
      })
      const winHand = H.showdown.find((s) => s.seat === H.winners[0])!.hand
      steps.push({
        id: 'play-showdown',
        chapter: 'gameplay',
        title: { en: 'Showdown', hi: 'शोडाउन' },
        body: {
          en: `The players still in show their cards. ${lines.map((l) => l.en).join('; ')}. ${H.winners.length > 1 ? 'It is a tie — the pot is split.' : `${w.sub.en} ${w.v('has', 'have')} the best hand with ${CATEGORY[winHand.cat].en.toLowerCase()}.`}`,
          hi: `खेल में बचे खिलाड़ी अपने पत्ते खोलते हैं। ${lines.map((l) => l.hi).join('; ')}। ${H.winners.length > 1 ? 'बराबरी — पॉट बँट गया।' : `${w.pos.hi} पास सबसे अच्छा हाथ है: ${CATEGORY[winHand.cat].hi}।`}`,
        },
        snapshot: K.snap({ ...deckPile(), ...holeCards(final.foldedAfter, hl), ...boardCards(H.board, hl) }, {
          camera: K.cam.close,
          objects: table3d(final.stacksAfter, Array(n).fill(0), H.pot),
          seats: K.seats({ out: final.foldedAfter, winners: H.winners }),
        }),
        holdSeconds: 1,
      })
    }
    steps.push({
      id: 'play-pot',
      chapter: 'gameplay',
      title: { en: `${w.sub.en} ${w.v('wins', 'win')} the pot`, hi: `पॉट ${w.ne.hi} जीता` },
      body: {
        en: `${H.winners.length > 1 ? `The pot of ${H.pot} is shared between ${namesList(H.winners.map((s) => K.who(s).subLower)).en}.` : H.showdown.length ? `${w.sub.en} ${w.v('collects', 'collect')} all ${H.pot} chips.` : `Everyone else folded, so ${w.subLower.en} ${w.v('wins', 'win')} ${H.pot} chips without showing a card.`} The button moves one seat to the left and the next hand begins.`,
        hi: `${H.winners.length > 1 ? `${H.pot} का पॉट ${namesList(H.winners.map((s) => K.who(s).subLower)).hi} में बँट गया।` : H.showdown.length ? `${ko(w)} पूरे ${H.pot} चिप्स मिले।` : `बाकी सबने पत्ते छोड़ दिए, इसलिए ${ko(w)} बिना पत्ते दिखाए ${H.pot} चिप्स मिल गए।`} बटन एक सीट बाईं ओर बढ़ता है और अगली बाज़ी शुरू होती है।`,
      },
      snapshot: K.snap({ ...boardCards(H.board.slice(0, final.board.length)) }, {
        objects: table3d(H.stacks, Array(n).fill(0), 0),
        seats: K.seats({ winners: H.winners, info: info(H.stacks) }),
      }),
    })
    return steps
  }

  function info(stacks: number[]): Record<number, L> {
    return Object.fromEntries(stacks.map((s, i) => [i, { en: `${s} chips`, hi: `${s} चिप्स` }]))
  }

  function actionBadge(a: Action): L {
    const t: Record<Action['kind'], L> = {
      fold: { en: 'Fold', hi: 'फ़ोल्ड' },
      check: { en: 'Check', hi: 'चेक' },
      call: { en: 'Call', hi: 'कॉल' },
      bet: { en: `Bet ${a.amount}`, hi: `बेट ${a.amount}` },
      raise: { en: `Raise ${a.to}`, hi: `रेज़ ${a.to}` },
    }
    return t[a.kind]
  }

  // ------------------------------------------------------------------ winning
  function winning(): TutorialStep[] {
    return [
      {
        id: 'win-ways',
        chapter: 'winning',
        title: { en: 'Two ways to win a pot', hi: 'पॉट जीतने के दो तरीके' },
        body: {
          en: 'Hold the best hand at the showdown — or bet so that everyone else folds. You never have to show your cards if nobody calls you.',
          hi: 'शोडाउन में सबसे अच्छा हाथ रखिए — या ऐसा दाँव लगाइए कि बाकी सब पत्ते छोड़ दें। अगर किसी ने कॉल नहीं किया, तो आपको अपने पत्ते दिखाने की ज़रूरत नहीं।',
        },
        snapshot: K.snap({}, { objects: table3d(H.stacks, Array(n).fill(0), 0), seats: K.seats({ winners: H.winners, info: info(H.stacks) }) }),
      },
      {
        id: 'win-game',
        chapter: 'winning',
        title: { en: 'Winning the game', hi: 'खेल जीतना' },
        body: {
          en: 'A game is many hands. In a tournament, players who lose all their chips are out, and the last player with chips wins. Friendly games often just play for an agreed time and see who has the most chips.',
          hi: 'एक खेल में कई बाज़ियाँ होती हैं। टूर्नामेंट में जिसके सारे चिप्स खत्म हो जाएँ वह बाहर हो जाता है, और आखिर तक चिप्स वाला खिलाड़ी जीतता है। दोस्तों के बीच अक्सर तय समय तक खेलते हैं और देखते हैं कि किसके पास सबसे ज़्यादा चिप्स हैं।',
        },
        snapshot: K.snap({}, { objects: table3d(H.stacks, Array(n).fill(0), 0), seats: K.seats({ info: info(H.stacks) }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ strategy
  function strategy(): TutorialStep[] {
    const tips: { title: L; body: L; cards: CardCode[] }[] = [
      {
        title: { en: 'Tip · Play fewer, better hands', hi: 'सुझाव · कम, लेकिन अच्छे हाथ खेलिए' },
        body: {
          en: 'Most beginners play too many hands. Big pairs and two high cards like Ace-King are worth playing; weak, unconnected cards like 7-2 are not. Folding is free.',
          hi: 'ज़्यादातर नए खिलाड़ी बहुत सारे हाथ खेलते हैं। बड़ी जोड़ियाँ और इक्का-बादशाह जैसे दो बड़े पत्ते खेलने लायक हैं; 7-2 जैसे कमज़ोर, बेमेल पत्ते नहीं। पत्ते छोड़ने में कुछ खर्च नहीं होता।',
        },
        cards: ['S-A', 'H-K', 'C-7', 'D-2'],
      },
      {
        title: { en: 'Tip · Position matters', hi: 'सुझाव · आपकी जगह मायने रखती है' },
        body: {
          en: 'Acting last is a big advantage: you see what everyone else did before you decide. Play more hands when you are close to the dealer button, fewer when you act first.',
          hi: 'आखिर में बोलना बड़ा फ़ायदा है: फ़ैसले से पहले आप देख लेते हैं कि बाकी सबने क्या किया। डीलर बटन के करीब हों तो ज़्यादा हाथ खेलिए, पहले बोलना हो तो कम।',
        },
        cards: [],
      },
      {
        title: { en: 'Tip · Read the board', hi: 'सुझाव · बीच के पत्ते पढ़िए' },
        body: {
          en: 'Always ask what the best possible hand is. Three cards of one suit on the board means someone might have a flush; a pair on the board makes full houses possible.',
          hi: 'हमेशा सोचिए कि सबसे अच्छा संभव हाथ क्या हो सकता है। बीच में एक ही रंग के तीन पत्ते हों, तो किसी के पास फ़्लश हो सकता है; बीच में जोड़ी हो, तो फ़ुल हाउस बन सकता है।',
        },
        cards: ['H-Q', 'H-8', 'H-3', 'S-8', 'C-K'],
      },
    ]
    return tips.map((tp, i) => {
      const r = tp.cards.length ? boardCards(tp.cards) : {}
      return {
        id: `tip-${i}`,
        chapter: 'strategy' as const,
        title: tp.title,
        body: tp.body,
        snapshot: K.snap(r, {
          camera: tp.cards.length ? K.cam.close : K.cam.overview,
          objects: table3d(Array(n).fill(START), Array(n).fill(0), 0),
          seats: K.seats({ badges: i === 1 ? { [H.dealer]: { en: 'Acts last', hi: 'आखिर में' } } : undefined }),
        }),
      }
    })
  }
}

