/**
 * One builder for the three colour-card games. Chapters share their structure; each variant
 * swaps in its own deck, special cards, rules and tips. The demo game is a real seeded
 * simulation for the learner's table, narrated turn by turn.
 */
import type { L } from '../../i18n/types'
import type { CardCast, CardState, Highlight, TutorialDefinition, TutorialStep, Vec3 } from '../../engine/types'
import { TABLE_Y, pile, row, stack, stagger } from '../../engine/layout'
import type { TableConfig } from '../../engine/table'
import { bi, cap, createKit, ko, namesList, range, tidyHindi } from '../shared/kit'
import { COLORS, drawValue, faceKeys, simulate, type Face, type Side, type UnoGame, type UnoTurn, type Variant } from './rules'
import { COLOR_NAME, faceName, valueName } from './names'
import { quizFor } from './quiz'

const DRAW_AT: Vec3 = [-0.8, 0, -0.05]
const DISC_AT: Vec3 = [0.5, 0, 0]

const TITLE: Record<Variant, L> = {
  classic: { en: 'UNO', hi: 'ऊनो' },
  flip: { en: 'UNO Flip', hi: 'ऊनो फ़्लिप' },
  nomercy: { en: 'UNO No Mercy', hi: 'ऊनो नो मर्सी' },
}

/** Pick a demo game the learner starts, that is neither trivial nor endless. */
function demo(variant: Variant, n: number): UnoGame {
  let best: UnoGame | null = null
  for (let seed = 11; seed < 160; seed++) {
    const g = simulate({ variant, players: n, seed })
    const len = g.turns.length
    const interesting =
      variant === 'flip' ? g.turns.some((t) => t.flipped) : variant === 'nomercy' ? g.turns.some((t) => (t.stacked ?? 0) >= 4) : g.turns.some((t) => t.penalty)
    if (len >= 12 && len <= 70 && interesting) {
      if (g.winner !== 0) return g
      best ??= g
    }
  }
  return best ?? simulate({ variant, players: n, seed: 11 })
}

export function buildUno(variant: Variant, table: TableConfig): TutorialDefinition {
  const K = createKit(table)
  const game = demo(variant, K.n)
  const cards = Object.values(game.cards)
  const name = TITLE[variant]
  let side: Side = 'L'
  const face = (id: string, s: Side = side): Face => (s === 'L' ? game.cards[id].light : game.cards[id].dark!)
  /** Which way up a card lies so the chosen side shows. */
  const vis = (up: boolean, s: Side = side) => (s === 'L' ? up : !up)

  const cast: CardCast[] = cards.map((c) => {
    const k = faceKeys(variant, c)
    return {
      id: c.id,
      face: k.face,
      back: k.back,
      name: c.dark ? { en: `${faceName(c.light).en} / ${faceName(c.dark).en}`, hi: `${faceName(c.light).hi} / ${faceName(c.dark).hi}` } : faceName(c.light),
      role: roleOf(variant, c.light),
    }
  })

  /** The n-th card in the deck with this face (light side). */
  const find = (color: string, value: string, nth = 0, s: Side = 'L'): string => {
    const hits = cards.filter((c) => {
      const f = s === 'L' ? c.light : c.dark
      return f && f.color === color && f.value === value
    })
    return (hits[nth] ?? hits[0] ?? cards[0]).id
  }

  const drawPile = (ids: string[], s: Side = side) => stack(ids, DRAW_AT, { faceUp: vis(false, s), gap: 0.0035 })
  const discardPile = (ids: string[], s: Side = side) => {
    const out = pile(ids.slice(0, -1), DISC_AT, { spread: 0.22 })
    Object.values(out).forEach((c) => (c.faceUp = vis(true, s)))
    if (ids.length) out[ids[ids.length - 1]] = { pos: [DISC_AT[0], TABLE_Y + ids.length * 0.003, DISC_AT[2]], yaw: 0.08, faceUp: vis(true, s) }
    return out
  }
  const hands = (hs: string[][], opts: { highlight?: Record<string, Highlight>; s?: Side } = {}) => {
    const out = K.hands(hs, { highlight: opts.highlight })
    Object.values(out).forEach((c) => (c.faceUp = vis(true, opts.s ?? side)))
    return out
  }

  const left = K.P(1)
  const steps: TutorialStep[] = [
    ...intro(),
    ...cardChapter(),
    ...setup(),
    ...rules(),
    ...gameplay(),
    ...winning(),
    ...strategy(),
    {
      id: 'quiz',
      chapter: 'quiz',
      title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
      body: {
        en: 'A few quick questions about everything you have just seen. Pick an answer to see why it is right or wrong.',
        hi: 'अभी आपने जो देखा, उस पर कुछ छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
      },
      snapshot: K.snap(row([find('red', '7'), find('red', '2'), find('blue', '7')], [0, 0, 0.3], { spacing: 0.8 }), { camera: K.cam.close, seats: K.seats() }),
    },
  ]

  return {
    gameId: variant === 'classic' ? 'uno' : variant === 'flip' ? 'uno-flip' : 'uno-no-mercy',
    seatCount: K.n,
    table: { surface: 'felt', felt: variant === 'nomercy' ? '#3a1414' : '#1a3a4a', rim: '#2a1d16', ...K.geo.theme },
    cards: cast,
    steps: tidyHindi(steps),
    quiz: quizFor(variant),
  }

  // ------------------------------------------------------------ 1. intro
  function intro(): TutorialStep[] {
    const all = cards.map((c) => c.id)
    const welcome: Record<Variant, L> = {
      classic: {
        en: 'UNO is the fast colour-matching card game played by families everywhere. Everyone holds a hand of colourful cards and takes turns matching the card on top of the pile. Sneaky action cards skip, reverse and make your friends draw more.',
        hi: 'ऊनो रंग मिलाने वाला तेज़ ताश का खेल है, जो दुनिया भर के परिवारों में खेला जाता है। सबके हाथ में रंग-बिरंगे पत्ते होते हैं और बारी-बारी से ढेर के ऊपर वाले पत्ते से मेल मिलाना होता है। खास पत्ते किसी की बारी छुड़ा देते हैं, दिशा उलट देते हैं और दोस्तों को और पत्ते उठवाते हैं।',
      },
      flip: {
        en: 'UNO Flip is UNO with a twist: every card has two sides. You start on the gentle Light side — but one Flip card turns the whole table over to the harsh Dark side, where penalties are much bigger.',
        hi: 'ऊनो फ़्लिप में एक मोड़ है: हर पत्ते के दो रूप होते हैं। खेल हल्की “लाइट साइड” से शुरू होता है — लेकिन एक फ़्लिप पत्ता पूरी मेज़ को पलटकर सख़्त “डार्क साइड” पर ले जाता है, जहाँ सज़ाएँ कहीं बड़ी हैं।',
      },
      nomercy: {
        en: 'UNO No Mercy is the brutal version. Draw cards stack on top of each other, some cards make you draw ten, and anyone who ends up holding 25 cards is knocked out. Same matching idea — much less kindness.',
        hi: 'ऊनो नो मर्सी सबसे बेरहम रूप है। खींचने वाले पत्ते एक के ऊपर एक जुड़ते जाते हैं, कुछ पत्ते दस पत्ते तक उठवाते हैं, और जिसके पास 25 पत्ते हो जाएँ वह खेल से बाहर। मेल मिलाने का तरीका वही — रहम बिल्कुल नहीं।',
      },
    }
    const sample = [find('red', '7'), find('red', '2'), find('blue', '7'), find('green', '4')]
    return [
      {
        id: 'intro-welcome',
        chapter: 'intro',
        title: fmt({ en: 'Welcome to {g}', hi: '{g} में आपका स्वागत है' }, { g: name }),
        body: welcome[variant],
        result: { en: 'Next: what you are trying to do.', hi: 'आगे: इस खेल में करना क्या है।' },
        snapshot: K.snap(drawPile(all), { camera: K.cam.low, seats: K.seats() }),
      },
      {
        id: 'intro-objective',
        chapter: 'intro',
        title: { en: 'The objective', hi: 'खेल का लक्ष्य' },
        body: {
          en: 'Be the first to get rid of every card in your hand. On your turn you play one card that matches the top of the discard pile — by colour, by number, or by symbol. Here the Red 7 is on top: a Red 2 matches by colour and a Blue 7 matches by number, but a Green 4 does not match at all.',
          hi: 'सबसे पहले अपने हाथ के सारे पत्ते खत्म कीजिए। अपनी बारी में ऐसा एक पत्ता चलिए जो फेंके गए ढेर के ऊपर वाले पत्ते से मेल खाए — रंग से, अंक से या निशान से। यहाँ ऊपर लाल 7 है: लाल 2 रंग से मेल खाता है और नीला 7 अंक से, लेकिन हरा 4 बिल्कुल मेल नहीं खाता।',
        },
        snapshot: K.snap(
          {
            [sample[0]]: { pos: [0, TABLE_Y, -0.6], yaw: 0, faceUp: true, highlight: 'gold', label: { en: 'Top card', hi: 'ऊपर का पत्ता' }, labelTone: 'gold' },
            [sample[1]]: { pos: [-1.0, TABLE_Y, 0.7], yaw: 0, faceUp: true, highlight: 'green', delay: 0.3, arc: 0.4, label: { en: 'Same colour', hi: 'रंग वही' }, labelTone: 'green' },
            [sample[2]]: { pos: [0, TABLE_Y, 0.7], yaw: 0, faceUp: true, highlight: 'green', delay: 0.5, arc: 0.4, label: { en: 'Same number', hi: 'अंक वही' }, labelTone: 'green' },
            [sample[3]]: { pos: [1.0, TABLE_Y, 0.7], yaw: 0, faceUp: true, highlight: 'red', delay: 0.7, arc: 0.4, label: { en: 'No match', hi: 'मेल नहीं' }, labelTone: 'red' },
          },
          { camera: K.cam.close },
        ),
        holdSeconds: 2,
      },
      {
        id: 'intro-players',
        chapter: 'intro',
        title: { en: 'Players and direction', hi: 'खिलाड़ी और दिशा' },
        body: {
          en: `${name.en} works with 2 to 10 players. Your table has ${K.n}: ${namesList(K.ps.map((p) => p.subLower)).en}. Play starts on the dealer’s left and moves clockwise — until someone plays a Reverse.`,
          hi: `${name.hi} 2 से 10 खिलाड़ियों के साथ खेला जाता है। आपकी मेज़ पर ${K.n} खिलाड़ी हैं: ${namesList(K.ps.map((p) => p.subLower)).hi}। खेल डीलर की बाईं ओर से शुरू होकर घड़ी की दिशा में चलता है — जब तक कोई रिवर्स न चल दे।`,
        },
        snapshot: K.snap(drawPile(all), {
          seats: K.seats({ badges: { [K.dealer]: { en: 'Dealer', hi: 'डीलर' } } }),
          arrows: range(K.n).map((i) => ({ from: K.spot(i, 0.35, -0.75, 0.1), to: K.spot(K.left(i), 0.35, 0.75, 0.1), color: '#ff7a52', height: 0.5 })),
        }),
      },
    ]
  }

  // ------------------------------------------------------------ 2. cards
  function cardChapter(): TutorialStep[] {
    const S = variant === 'flip' ? 'L' : 'L'
    const colors = COLORS.L
    const numbers = colors.flatMap((c, ci) => range(10).filter((v) => variant !== 'flip' || v > 0).map((v) => ({ id: find(c, String(v)), ci, v })))
    const numGrid: Record<string, CardState> = {}
    numbers.forEach(({ id, ci, v }) => (numGrid[id] = { pos: [-2.6 + v * 0.55, TABLE_Y + v * 0.002, -1.2 + ci * 0.85], yaw: 0, faceUp: true, delay: (ci * 10 + v) * 0.015, arc: 0.25 }))
    const actions: Record<Variant, string[]> = {
      classic: ['skip', 'reverse', 'draw2'],
      flip: ['skip', 'reverse', 'draw1', 'flip'],
      nomercy: ['skip', 'skipall', 'reverse', 'draw2', 'draw4', 'discardall'],
    }
    const wilds: Record<Variant, string[]> = { classic: ['wild', 'wild4'], flip: ['wild', 'wild2'], nomercy: ['wildrev4', 'wild6', 'wild10', 'roulette'] }
    const actRow = actions[variant].map((v) => find('red', v))
    const wildRow = wilds[variant].map((v) => find('wild', v))
    const labelled = (ids: string[], z: number, label: (id: string) => L) => {
      const r = row(ids, [0, 0, z], { spacing: ids.length > 4 ? 0.82 : 0.95 })
      ids.forEach((id, i) => (r[id] = { ...r[id], faceUp: true, delay: i * 0.12, arc: 0.4, label: label(id), labelTone: 'gold' }))
      return r
    }
    const deckSize = { classic: 108, flip: 112, nomercy: 168 }[variant]
    const steps: TutorialStep[] = [
      {
        id: 'cards-deck',
        chapter: 'cards',
        title: { en: 'Meet the deck', hi: 'पत्तों से मिलिए' },
        body: {
          en: `The deck has ${deckSize} cards in four colours — red, yellow, green and blue. Most are number cards${variant === 'flip' ? ' from 1 to 9' : ' from 0 to 9'}, and each number appears twice in every colour${variant === 'classic' ? ' (except 0, which appears once)' : ''}. Tap a card to flip it, or drag it around.`,
          hi: `गड्डी में चार रंगों — लाल, पीला, हरा और नीला — के ${deckSize} पत्ते होते हैं। ज़्यादातर अंक वाले पत्ते हैं${variant === 'flip' ? ' (1 से 9 तक)' : ' (0 से 9 तक)'}, और हर रंग में हर अंक दो बार आता है${variant === 'classic' ? ' (सिर्फ़ 0 एक बार)' : ''}। किसी पत्ते को पलटने के लिए उस पर टैप कीजिए, या उसे खींचकर इधर-उधर कीजिए।`,
        },
        interaction: { flip: true, drag: true },
        snapshot: K.snap(numGrid, { camera: { pos: [0, 8.2 * K.geo.zoom * 0.85, 3.6], target: [0, 0, 0.1] } }),
        holdSeconds: 2,
      },
      {
        id: 'cards-actions',
        chapter: 'cards',
        title: { en: 'Action cards', hi: 'खास (एक्शन) पत्ते' },
        body: actionText(variant),
        snapshot: K.snap(labelled(actRow, 0.2, (id) => valueName(face(id, S).value)), { camera: K.cam.close }),
      },
      {
        id: 'cards-wilds',
        chapter: 'cards',
        title: { en: 'Wild cards', hi: 'वाइल्ड पत्ते' },
        body: wildText(variant),
        snapshot: K.snap(labelled(wildRow, 0.2, (id) => valueName(face(id, S).value)), { camera: K.cam.close }),
      },
    ]
    if (variant === 'flip') {
      const sample = [find('red', '5'), find('blue', 'flip'), find('wild', 'wild2')]
      const r = row(sample, [0, 0, 0.2], { spacing: 1.0 })
      steps.push(
        {
          id: 'cards-light',
          chapter: 'cards',
          title: { en: 'Every card has two sides', hi: 'हर पत्ते के दो रूप' },
          body: {
            en: 'This is the Light side: red, yellow, green and blue, with gentle penalties like Draw One. Watch what is printed on the other side of the very same cards…',
            hi: 'यह लाइट साइड है: लाल, पीला, हरा और नीला, और हल्की सज़ाएँ जैसे +1। अब इन्हीं पत्तों का दूसरा रूप देखिए…',
          },
          snapshot: K.snap(Object.fromEntries(sample.map((id, i) => [id, { ...r[id], faceUp: true, delay: i * 0.1 }])), { camera: K.cam.close }),
        },
        {
          id: 'cards-dark',
          chapter: 'cards',
          title: { en: 'The Dark side', hi: 'डार्क साइड' },
          body: {
            en: 'Turned over, the same cards show the Dark side: pink, teal, orange and purple. Here Draw One becomes Draw Five, Skip becomes Skip Everyone, and the Wild Draw Colour makes the next player draw until they find your colour. The two sides of each card are unrelated.',
            hi: 'पलटने पर यही पत्ते डार्क साइड दिखाते हैं: गुलाबी, फ़िरोज़ी, नारंगी और बैंगनी। यहाँ +1 बन जाता है +5, स्किप बन जाता है “सबको स्किप”, और “वाइल्ड — रंग आने तक खींचो” अगले खिलाड़ी से तब तक पत्ते उठवाता है जब तक आपका रंग न आ जाए। एक पत्ते के दोनों रूपों का आपस में कोई संबंध नहीं होता।',
          },
          snapshot: K.snap(Object.fromEntries(sample.map((id, i) => [id, { ...r[id], faceUp: false, delay: i * 0.12, arc: 0.5 }])), { camera: K.cam.close, mood: 'dark' }),
          holdSeconds: 1,
        },
      )
    }
    return steps
  }

  // ------------------------------------------------------------ 3. setup
  function setup(): TutorialStep[] {
    const piles: Record<string, CardState> = {}
    game.dealt.forEach((h, p) => Object.assign(piles, stack(h, K.spot(p, 0.15), { yaw: K.FR(p).yaw, gap: 0.006 })))
    const order = range(7).flatMap((r) => game.dealt.map((h) => h[r]))
    const dealt = { ...drawPile(game.drawStart.concat(game.starter), 'L'), ...stagger(piles, order, 0.05, { arc: 0.5, duration: 0.4 }) }
    const D = K.P(K.dealer)
    return [
      {
        id: 'setup-deal',
        chapter: 'setup',
        title: { en: 'Shuffle and deal seven', hi: 'फेंटिए और सात-सात बाँटिए' },
        body: {
          en: `${D.en} is the dealer. After a good shuffle, everyone gets 7 cards, dealt face down one at a time, starting on the dealer’s left — with you.`,
          hi: `${D.hi} डीलर हैं। अच्छी तरह फेंटने के बाद, डीलर की बाईं ओर — यानी आपसे — शुरू करके सबको एक-एक करके उल्टे 7 पत्ते बाँटे जाते हैं।`,
        },
        snapshot: K.snap(dealt, { seats: K.seats({ badges: { [K.dealer]: { en: 'Dealer', hi: 'डीलर' } } }) }),
        holdSeconds: 1,
      },
      {
        id: 'setup-start',
        chapter: 'setup',
        title: { en: 'The draw pile and the first card', hi: 'खींचने का ढेर और पहला पत्ता' },
        body: fmt(
          {
            en: 'The rest of the deck goes face down in the middle as the draw pile. The top card is turned over to start the discard pile: the {c}. The first player has to match it.',
            hi: 'बची हुई गड्डी उल्टी करके बीच में रख दी जाती है — यही खींचने का ढेर है। सबसे ऊपर का पत्ता पलटकर फेंके गए ढेर की शुरुआत की जाती है: {c}। पहले खिलाड़ी को इसी से मेल मिलाना है।',
          },
          { c: faceName(face(game.starter, 'L')) },
        ),
        snapshot: K.snap(
          { ...drawPile(game.drawStart, 'L'), ...piles, [game.starter]: { pos: [DISC_AT[0], TABLE_Y, DISC_AT[2]], yaw: 0.08, faceUp: true, highlight: 'gold', arc: 0.5, label: { en: 'Start', hi: 'शुरुआत' }, labelTone: 'gold' } },
          { camera: K.cam.close, seats: K.seats() },
        ),
      },
      {
        id: 'setup-hands',
        chapter: 'setup',
        title: { en: 'Pick up your cards', hi: 'अपने पत्ते उठाइए' },
        body: {
          en: 'Everyone picks up their hand. In a real game you only see your own cards; here every hand is shown face up so you can follow each decision. The game is about to begin — and you go first.',
          hi: 'हर कोई अपने पत्ते उठा लेता है। असली खेल में आप सिर्फ़ अपने पत्ते देखते हैं; यहाँ हर हाथ सीधा दिखाया गया है ताकि आप हर फ़ैसला समझ सकें। खेल शुरू होने वाला है — और पहली चाल आपकी है।',
        },
        snapshot: K.snap({ ...drawPile(game.drawStart, 'L'), ...discardPile([game.starter], 'L'), ...hands(game.dealt, { s: 'L' }) }, { seats: K.seats({ counts: game.dealt, turn: 0 }) }),
      },
    ]
  }

  // ------------------------------------------------------------ 4. rules
  function rules(): TutorialStep[] {
    const top = find('red', '5')
    const exHand = [find('red', '2'), find('blue', '5'), find('green', '8'), find('yellow', '1')]
    const hl = { [exHand[0]]: 'green', [exHand[1]]: 'green', [exHand[2]]: 'red', [exHand[3]]: 'red' } as Record<string, Highlight>
    const at = (id: string, label?: L): Record<string, CardState> => ({ [id]: { pos: [DISC_AT[0], TABLE_Y + 0.02, DISC_AT[2]], yaw: 0.05, faceUp: true, highlight: 'gold', label, labelTone: 'gold' } })
    const hand0 = (ids: string[], h?: Record<string, Highlight>) => hands(K.H({ 0: ids }), { highlight: h, s: 'L' })
    const deckIds = cards.map((c) => c.id).filter((id) => ![top, ...exHand].includes(id)).slice(0, 30)
    const pileBase = drawPile(deckIds, 'L')
    const drawRule: L =
      variant === 'nomercy'
        ? {
            en: 'If none of your cards match, you draw from the pile — and in No Mercy you keep drawing until you get a card you can play, then you must play it. That can mean picking up a lot of cards.',
            hi: 'अगर आपका कोई पत्ता मेल नहीं खाता, तो ढेर से पत्ता खींचिए — और नो मर्सी में तब तक खींचते रहिए जब तक चलने लायक पत्ता न मिल जाए, फिर उसे चलना ही पड़ता है। इसमें कई पत्ते उठाने पड़ सकते हैं।',
          }
        : {
            en: 'If none of your cards match, draw one card from the pile. If that card can be played, you may play it straight away. If not, your turn ends and play moves on.',
            hi: 'अगर आपका कोई पत्ता मेल नहीं खाता, तो ढेर से एक पत्ता खींचिए। अगर वह चल सकता है, तो उसे तुरंत चल सकते हैं। नहीं तो आपकी बारी खत्म और खेल आगे बढ़ जाता है।',
          }
    const steps: TutorialStep[] = [
      {
        id: 'rule-match',
        chapter: 'rules',
        title: { en: 'Rule 1 · Match colour, number or symbol', hi: 'नियम 1 · रंग, अंक या निशान मिलाइए' },
        body: {
          en: 'The Red 5 is on top. You may play the Red 2 (same colour) or the Blue 5 (same number). The Green 8 and Yellow 1 cannot be played now. You play only one card per turn.',
          hi: 'ऊपर लाल 5 है। आप लाल 2 (रंग वही) या नीला 5 (अंक वही) चल सकते हैं। हरा 8 और पीला 1 अभी नहीं चल सकते। एक बारी में सिर्फ़ एक पत्ता चलते हैं।',
        },
        snapshot: K.snap({ ...pileBase, ...at(top, { en: 'Top card', hi: 'ऊपर का पत्ता' }), ...hand0(exHand, hl) }, { camera: K.focus([0], 1.05), seats: K.seats({ turn: 0 }) }),
      },
      {
        id: 'rule-draw',
        chapter: 'rules',
        title: { en: 'Rule 2 · No match? Draw', hi: 'नियम 2 · मेल नहीं? पत्ता खींचिए' },
        body: drawRule,
        snapshot: K.snap(
          {
            ...pileBase,
            ...at(find('blue', '9')),
            ...hand0([exHand[0], exHand[2], exHand[3]]),
            [deckIds[29]]: { ...hand0([exHand[0], exHand[2], exHand[3], deckIds[29]])[deckIds[29]], via: [{ pos: [DRAW_AT[0], 0.5, DRAW_AT[2] + 0.4], faceUp: false, duration: 0.4, wait: 0.2 }], highlight: 'gold', label: { en: 'Drawn', hi: 'खींचा गया' }, labelTone: 'neutral' },
          },
          { camera: K.focus([0], 1.05), seats: K.seats({ turn: 0 }) },
        ),
      },
      {
        id: 'rule-actions',
        chapter: 'rules',
        title: { en: 'Rule 3 · Action cards change the turn', hi: 'नियम 3 · एक्शन पत्ते बारी बदलते हैं' },
        body: actionRule(variant),
        snapshot: K.snap(
          row(
            (variant === 'flip' ? ['skip', 'reverse', 'draw1'] : ['skip', 'reverse', 'draw2']).map((v) => find('green', v)),
            [0, 0, 0.3],
            { spacing: 0.95 },
          ),
          { camera: K.cam.close },
        ),
      },
      {
        id: 'rule-wild',
        chapter: 'rules',
        title: { en: 'Rule 4 · Wilds pick the colour', hi: 'नियम 4 · वाइल्ड से रंग चुनिए' },
        body: {
          en: 'A Wild can be played on anything. When you play it, you say which colour play continues in — usually the colour you hold most of. Wild draw cards also make the next player draw and lose their turn.',
          hi: 'वाइल्ड किसी भी पत्ते पर चल सकता है। उसे चलते समय आप बताते हैं कि आगे कौन-सा रंग चलेगा — आमतौर पर वही रंग जो आपके पास सबसे ज़्यादा हो। वाइल्ड वाले खींचने के पत्ते अगले खिलाड़ी से पत्ते भी उठवाते हैं और उसकी बारी भी छुड़ा देते हैं।',
        },
        snapshot: K.snap({ ...at(find('wild', variant === 'nomercy' ? 'wild6' : variant === 'flip' ? 'wild2' : 'wild4'), { en: 'Wild', hi: 'वाइल्ड' }), ...pileBase }, { camera: K.cam.close }),
      },
      {
        id: 'rule-uno',
        chapter: 'rules',
        title: { en: 'Rule 5 · Say “UNO!”', hi: 'नियम 5 · “ऊनो!” बोलिए' },
        body: {
          en: 'When you play your second-to-last card, call out “UNO!”. If someone catches you with one card and no call before the next player starts, you draw 2 cards as a penalty.',
          hi: 'जब आप अपना आखिरी से पहला पत्ता चलें, तो ज़ोर से “ऊनो!” बोलिए। अगर अगले खिलाड़ी के शुरू करने से पहले किसी ने आपको एक पत्ते के साथ बिना बोले पकड़ लिया, तो सज़ा के तौर पर 2 पत्ते उठाने पड़ते हैं।',
        },
        snapshot: K.snap({ ...hand0([exHand[1]], { [exHand[1]]: 'gold' }), ...at(top) }, { camera: K.focus([0], 1.05), seats: K.seats({ badges: { 0: { en: 'UNO!', hi: 'ऊनो!' } }, turn: 0 }) }),
      },
    ]
    if (variant === 'flip') {
      steps.push({
        id: 'rule-flip',
        chapter: 'rules',
        title: { en: 'Rule 6 · The Flip card', hi: 'नियम 6 · फ़्लिप पत्ता' },
        body: {
          en: 'Playing a Flip turns everything over: every hand, the draw pile and the discard pile. Players now hold their cards with the Dark side facing them, and the Dark card on top of the discard pile is the one to match. Another Flip turns everything back.',
          hi: 'फ़्लिप चलते ही सब कुछ पलट जाता है: हर हाथ, खींचने का ढेर और फेंका गया ढेर। अब सब अपने पत्तों की डार्क साइड अपनी ओर करके पकड़ते हैं, और फेंके गए ढेर पर ऊपर दिखने वाले डार्क पत्ते से मेल मिलाना होता है। अगला फ़्लिप सब कुछ फिर लाइट पर ले आता है।',
        },
        snapshot: K.snap({ ...drawPile(deckIds, 'D'), [find('blue', 'flip')]: { pos: [DISC_AT[0], TABLE_Y + 0.02, DISC_AT[2]], yaw: 0, faceUp: false, highlight: 'gold', arc: 0.6, duration: 0.9 } }, { camera: K.cam.close, mood: 'dark' }),
        holdSeconds: 1,
      })
    }
    if (variant === 'nomercy') {
      const d2 = find('red', 'draw2')
      const d4 = find('blue', 'draw4')
      const w6 = find('wild', 'wild6')
      steps.push(
        {
          id: 'rule-stack',
          chapter: 'rules',
          title: { en: 'Rule 6 · Stack the draws', hi: 'नियम 6 · खींचने वाले पत्ते जोड़िए' },
          body: {
            en: 'When a draw card is played on you, you can dodge it by playing a draw card of equal or higher value on top — and the total passes on. Here +2, then +4, then Wild +6: the next player faces 12 cards unless they can stack again. If you cannot stack, you draw the whole total and lose your turn.',
            hi: 'जब आप पर कोई खींचने वाला पत्ता चले, तो आप उसके ऊपर बराबर या ज़्यादा वाला खींचने का पत्ता चलकर बच सकते हैं — और पूरा जोड़ आगे चला जाता है। यहाँ +2, फिर +4, फिर वाइल्ड +6: अगले खिलाड़ी पर 12 पत्ते हैं, जब तक वह फिर से न जोड़ सके। अगर आप नहीं जोड़ सकते, तो पूरा जोड़ उठाइए और बारी गँवाइए।',
          },
          snapshot: K.snap(
            {
              [d2]: { pos: [-0.5, TABLE_Y, 0.2], yaw: -0.15, faceUp: true },
              [d4]: { pos: [0, TABLE_Y + 0.01, 0.15], yaw: 0.1, faceUp: true, delay: 0.4, arc: 0.4 },
              [w6]: { pos: [0.5, TABLE_Y + 0.02, 0.2], yaw: -0.05, faceUp: true, delay: 0.8, arc: 0.4, highlight: 'red', label: { en: '2 + 4 + 6 = 12', hi: '2 + 4 + 6 = 12' }, labelTone: 'red' },
            },
            { camera: K.cam.close },
          ),
          holdSeconds: 1,
        },
        {
          id: 'rule-7-0',
          chapter: 'rules',
          title: { en: 'Rule 7 · Sevens and zeros', hi: 'नियम 7 · सत्ते और शून्य' },
          body: {
            en: 'Play a 7 and you must swap your whole hand with another player of your choice. Play a 0 and everyone passes their hand to the next player in the direction of play. A great way to dump a huge hand!',
            hi: '7 चलने पर आपको अपनी पसंद के किसी खिलाड़ी से पूरा हाथ बदलना होता है। 0 चलने पर हर कोई अपना हाथ खेल की दिशा में अगले खिलाड़ी को दे देता है। बड़े हाथ से छुटकारा पाने का बढ़िया तरीका!',
          },
          snapshot: K.snap(row([find('yellow', '7'), find('green', '0')], [0, 0, 0.3], { spacing: 1.1 }), { camera: K.cam.close }),
        },
        {
          id: 'rule-mercy',
          chapter: 'rules',
          title: { en: 'Rule 8 · The mercy rule', hi: 'नियम 8 · मर्सी नियम' },
          body: {
            en: 'Anyone who ends up holding 25 or more cards is knocked out at once, and their cards go back into the draw pile. The last player standing also wins, even if nobody empties their hand.',
            hi: 'जिसके पास 25 या उससे ज़्यादा पत्ते हो जाएँ, वह तुरंत खेल से बाहर हो जाता है, और उसके पत्ते वापस खींचने के ढेर में चले जाते हैं। आखिर तक टिका रहने वाला खिलाड़ी भी जीत जाता है, भले किसी का हाथ खाली न हुआ हो।',
          },
          snapshot: K.snap(stack(deckIds.slice(0, 25), K.spot(1, 0.6), { faceUp: true, gap: 0.01 }), { camera: K.focus([1]), seats: K.seats({ out: [1], badges: { 1: { en: '25 cards — out', hi: '25 पत्ते — बाहर' } } }) }),
        },
      )
    }
    steps.push({
      id: 'rule-order',
      chapter: 'rules',
      title: { en: 'Turn order', hi: 'बारी का क्रम' },
      body: {
        en: `Play goes clockwise: you, then ${left.en}, and on around the table. A Reverse sends it the other way, so the player who just played would be followed by the person on their right instead.`,
        hi: `खेल घड़ी की दिशा में चलता है: पहले आप, फिर ${left.hi}, और इसी तरह मेज़ के चारों ओर। रिवर्स चलने पर दिशा उलट जाती है — फिर अभी चलने वाले खिलाड़ी के बाद उसकी दाईं ओर वाले की बारी आती है।`,
      },
      result: { en: 'You know the rules. Now watch a full game at your table.', hi: 'अब आप नियम जानते हैं। चलिए, आपकी मेज़ पर एक पूरा खेल देखते हैं।' },
      snapshot: K.snap(drawPile(deckIds, 'L'), {
        seats: K.seats(),
        arrows: range(K.n).map((i) => ({ from: K.spot(i, 0.7, 0, 0.12), to: K.spot(K.left(i), 0.7, 0, 0.12), color: i === 0 ? '#ff4a1c' : '#ff7a52', height: 0.6 })),
      }),
    })
    return steps
  }

  // ------------------------------------------------------------ 5. gameplay
  function gameplay(): TutorialStep[] {
    const shown = new Set<number>()
    const T = game.turns
    const firstK = Math.min(12, T.length)
    range(firstK).forEach((i) => shown.add(i))
    range(3).forEach((i) => T.length - 1 - i >= 0 && shown.add(T.length - 1 - i))
    T.forEach((t, i) => (t.flipped || t.knockedOut || (t.stacked ?? 0) >= 6) && shown.add(i))
    const order = [...shown].sort((a, b) => a - b)

    const steps: TutorialStep[] = []
    let prev = -1
    for (const i of order) {
      if (i > prev + 1) steps.push(skipAhead(T[i - 1], i - prev - 1))
      steps.push(turnStep(T[i], i))
      prev = i
    }
    const last = T[T.length - 1]
    const w = K.who(game.winner)
    side = last.side
    const rest = namesList(
      K.others(game.winner)
        .filter((q) => !last.out.includes(q))
        .map((q) => bi((l) => `${K.who(q).subLower[l]} (${last.handsAfter[q].length})`)),
    )
    steps.push({
      id: 'play-end',
      chapter: 'gameplay',
      title: { en: `${w.sub.en} ${w.v('wins', 'win')}!`, hi: `${w.ne.hi} बाज़ी जीत ली!` },
      body: {
        en: `${cap(w.pos.en)} last card is gone, so ${w.subLower.en} ${w.v('wins', 'win')} the round.${rest.en ? ` Still holding cards: ${rest.en}.` : ''}`,
        hi: `${w.pos.hi} पास आखिरी पत्ता भी खत्म — यह दौर ${w.ne.hi} जीत लिया।${rest.hi ? ` अब भी पत्ते हैं: ${rest.hi}।` : ''}`,
      },
      snapshot: K.snap({ ...drawPile(last.drawAfter), ...discardPile(last.discardAfter), ...hands(last.handsAfter) }, {
        seats: K.seats({ winners: [game.winner], out: last.out, counts: last.handsAfter }),
        mood: side === 'D' ? 'dark' : 'default',
      }),
    })
    return steps
  }

  function skipAhead(t: UnoTurn, count: number): TutorialStep {
    side = t.side
    return {
      id: `play-skip-${t.number}`,
      chapter: 'gameplay',
      title: { en: `${count} turns later…`, hi: `${count} चालों बाद…` },
      body: {
        en: `We skip ahead ${count} turns of matching, drawing and action cards. Look at the table now: the hand sizes under each name show who is close to winning.`,
        hi: `हम मेल मिलाने, पत्ते खींचने और एक्शन पत्तों वाली ${count} चालें आगे बढ़ जाते हैं। अब मेज़ देखिए: हर नाम के नीचे लिखे पत्तों की गिनती बताती है कि कौन जीत के करीब है।`,
      },
      snapshot: K.snap({ ...drawPile(t.drawAfter), ...discardPile(t.discardAfter), ...hands(t.handsAfter) }, {
        seats: K.seats({ counts: t.handsAfter, out: t.out, turn: t.next ?? undefined }),
        mood: side === 'D' ? 'dark' : 'default',
        facts: facts(t),
      }),
    }
  }

  function facts(t: UnoTurn) {
    return [
      { label: { en: 'Colour to match', hi: 'मिलाने का रंग' }, value: COLOR_NAME[t.colorAfter] ?? { en: '—', hi: '—' }, tone: 'gold' as const },
      { label: { en: 'Direction', hi: 'दिशा' }, value: t.direction === 1 ? { en: 'Clockwise ↻', hi: 'घड़ी की दिशा ↻' } : { en: 'Anticlockwise ↺', hi: 'उल्टी दिशा ↺' } },
      { label: { en: 'Draw pile', hi: 'खींचने का ढेर' }, value: { en: `${t.drawAfter.length} cards`, hi: `${t.drawAfter.length} पत्ते` } },
    ]
  }

  function turnStep(t: UnoTurn, i: number): TutorialStep {
    const before = i === 0 ? game.dealt : game.turns[i - 1].handsAfter
    const sideBefore = i === 0 ? 'L' : game.turns[i - 1].side
    side = t.side
    const p = K.who(t.player)
    const cardsNow: Record<string, CardState> = { ...drawPile(t.drawAfter), ...discardPile(t.discardAfter), ...hands(t.handsAfter) }
    const parts: L[] = []

    // Cards drawn by the player this turn fly from the pile to their hand.
    t.drew.forEach((id, k) => {
      if (cardsNow[id]) cardsNow[id] = { ...cardsNow[id], via: [{ pos: [DRAW_AT[0], 0.45, DRAW_AT[2]], faceUp: vis(false, sideBefore), duration: 0.35, wait: 0.1 + k * 0.08 }] }
    })
    if (t.played) {
      const top = cardsNow[t.played]
      const from = K.slotPos(before[t.player].includes(t.played) ? before[t.player] : [...before[t.player], t.played], t.player, t.played, 0.4)
      cardsNow[t.played] = { ...top, highlight: 'gold', via: [{ pos: from, faceUp: vis(true, sideBefore), duration: 0.3, wait: 0.15 + t.drew.length * 0.1 }], duration: 0.55, arc: 0.4 }
    }
    if (t.penalty) t.penalty.cards.forEach((id) => cardsNow[id] && (cardsNow[id] = { ...cardsNow[id], highlight: 'red', delay: 0.9 }))

    const fp = t.played ? faceName(face(t.played, sideBefore)) : null
    if (t.penalty && t.penalty.seat === t.player && !t.played) {
      parts.push({
        en: `${p.sub.en} cannot stack another draw card, so ${p.subLower.en} ${p.v('picks', 'pick')} up all ${t.penalty.cards.length} cards and ${p.v('loses', 'lose')} the turn.`,
        hi: `${p.pos.hi} पास जोड़ने लायक खींचने का पत्ता नहीं है, इसलिए ${ko(p)} पूरे ${t.penalty.cards.length} पत्ते उठाने पड़े और बारी भी गई।`,
      })
    } else {
      if (t.drew.length && !t.played) {
        parts.push({
          en: `${p.sub.en} ${p.v('has', 'have')} nothing that matches, so ${p.subLower.en} ${p.v('draws', 'draw')} ${t.drew.length === 1 ? 'a card' : `${t.drew.length} cards`} — still no match, so the turn ends.`,
          hi: `${p.pos.hi} पास मेल खाने वाला कोई पत्ता नहीं, इसलिए ${p.ne.hi} ${t.drew.length === 1 ? 'एक पत्ता' : `${t.drew.length} पत्ते`} खींचे — फिर भी मेल नहीं, तो बारी खत्म।`,
        })
      } else if (t.drew.length && fp) {
        parts.push({
          en: `${p.sub.en} ${p.v('has', 'have')} nothing that matches and ${p.v('draws', 'draw')} ${t.drew.length === 1 ? 'a card' : `${t.drew.length} cards`} — the ${fp.en} can be played, so ${p.subLower.en} ${p.v('plays', 'play')} it.`,
          hi: `${p.pos.hi} पास मेल खाने वाला पत्ता नहीं था; ${p.ne.hi} ${t.drew.length === 1 ? 'एक पत्ता' : `${t.drew.length} पत्ते`} खींचे — ${fp.hi} चल सकता है, तो ${p.ne.hi} उसे चल दिया।`,
        })
      } else if (fp) {
        parts.push({ en: `${p.sub.en} ${p.v('plays', 'play')} the ${fp.en}.`, hi: `${p.ne.hi} ${fp.hi} चला।` })
      }
      if (t.chose) parts.push({ en: `${p.sub.en} ${p.v('names', 'name')} ${COLOR_NAME[t.chose].en.toLowerCase()} as the new colour.`, hi: `${p.ne.hi} नया रंग ${COLOR_NAME[t.chose].hi} चुना।` })
      if (t.reversed) parts.push({ en: 'The direction of play reverses.', hi: 'खेल की दिशा उलट गई।' })
      if (t.flipped)
        parts.push({
          en: `Flip! The whole table turns over to the ${t.side === 'D' ? 'Dark' : 'Light'} side — every hand, the draw pile and the discard pile.`,
          hi: `फ़्लिप! पूरी मेज़ ${t.side === 'D' ? 'डार्क' : 'लाइट'} साइड पर पलट गई — हर हाथ, खींचने का ढेर और फेंका गया ढेर।`,
        })
      if (t.discarded?.length)
        parts.push({ en: `${cap(p.pos.en)} other ${t.discarded.length} cards of that colour go down with it.`, hi: `उसी रंग के ${p.pos.hi} बाकी ${t.discarded.length} पत्ते भी साथ में फेंक दिए गए।` })
      if (t.stacked)
        parts.push({ en: `The draw stack now stands at ${t.stacked}.`, hi: `अब खींचने का जोड़ ${t.stacked} हो गया है।` })
      if (t.penalty && t.penalty.seat !== t.player) {
        const v = K.who(t.penalty.seat)
        parts.push({ en: `${v.sub.en} ${v.v('draws', 'draw')} ${t.penalty.cards.length} and ${v.v('misses', 'miss')} a turn.`, hi: `${ko(v)} ${t.penalty.cards.length} पत्ते उठाने पड़े और बारी छूट गई।` })
      } else if (t.skipped?.length && !t.again) {
        const v = K.who(t.skipped[0])
        parts.push({ en: `${cap(v.pos.en)} turn is skipped.`, hi: `${v.ki.hi} बारी छूट गई।` })
      }
      if (t.again) parts.push({ en: `Everyone else is skipped — ${p.subLower.en} ${p.v('plays', 'play')} again.`, hi: `बाकी सबकी बारी छूटी — ${p.ki.hi} फिर से बारी।` })
      if (t.swapped !== undefined) {
        const q = K.who(t.swapped)
        parts.push({ en: `${p.sub.en} ${p.v('swaps', 'swap')} hands with ${q.obj.en}.`, hi: `${p.ne.hi} ${q.pos.hi} साथ पत्ते बदल लिए।` })
      }
      if (t.rotated) parts.push({ en: 'Everyone passes their hand to the next player.', hi: 'सबने अपने पत्ते अगले खिलाड़ी को दे दिए।' })
    }
    if (t.knockedOut?.length)
      t.knockedOut.forEach((s) => {
        const x = K.who(s)
        parts.push({ en: `${x.sub.en} now ${x.v('holds', 'hold')} 25 cards — knocked out!`, hi: `${x.pos.hi} पास 25 पत्ते हो गए — खेल से बाहर!` })
      })
    if (t.uno) parts.push({ en: `${p.sub.en} ${p.v('has', 'have')} one card left and ${p.v('calls', 'call')} “UNO!”`, hi: `${p.pos.hi} पास एक पत्ता बचा — ${p.ne.hi} “ऊनो!” कहा।` })

    const nx = t.next !== null ? K.who(t.next) : null
    return {
      id: `play-turn-${t.number}`,
      chapter: 'gameplay',
      title: { en: `Turn ${t.number} · ${p.sub.en}`, hi: `चाल ${t.number} · ${p.sub.hi}` },
      body: { en: parts.map((x) => x.en).join(' '), hi: parts.map((x) => x.hi).join(' ') },
      result: nx ? { en: `Next: ${nx.sub.en}.`, hi: `आगे: ${nx.ki.hi} बारी।` } : undefined,
      snapshot: K.snap(cardsNow, {
        seats: K.seats({ turn: t.player, counts: t.handsAfter, out: t.out, badges: t.uno ? { [t.player]: { en: 'UNO!', hi: 'ऊनो!' } } : undefined }),
        mood: side === 'D' ? 'dark' : 'default',
        facts: facts(t),
        arrows: nx ? [{ from: K.spot(t.player, 0.7, 0, 0.12), to: K.spot(t.next!, 0.7, 0, 0.12) }] : undefined,
      }),
    }
  }

  // ------------------------------------------------------------ 6. winning
  function winning(): TutorialStep[] {
    const scoring: Record<Variant, L> = {
      classic: {
        en: 'The round winner scores points for the cards left in everyone else’s hands: number cards count their face value, Skip, Reverse and Draw Two count 20, and Wilds count 50. Many families play to 500 points; others just play single rounds.',
        hi: 'दौर जीतने वाले को बाकी सबके हाथों में बचे पत्तों के अंक मिलते हैं: अंक वाले पत्ते उतने ही अंक, स्किप, रिवर्स और +2 के 20, और वाइल्ड के 50। कई परिवार 500 अंकों तक खेलते हैं; कुछ बस एक-एक दौर खेलते हैं।',
      },
      flip: {
        en: 'The winner scores the cards left in other hands, counted on the side that was in play: numbers at face value, Light actions 10–20, Dark actions 20–30, Wilds 40–60. The first to 500 wins the match.',
        hi: 'जीतने वाले को बाकी हाथों में बचे पत्तों के अंक मिलते हैं, उसी साइड के हिसाब से जो उस समय चल रही थी: अंक वाले पत्ते उतने ही अंक, लाइट एक्शन 10–20, डार्क एक्शन 20–30, वाइल्ड 40–60। जो पहले 500 तक पहुँचे, वही मैच जीतता है।',
      },
      nomercy: {
        en: 'You win a round by emptying your hand — or by being the last player not knocked out. Most groups just play round after round; the official way is that whoever wins three rounds first wins the match.',
        hi: 'दौर जीतने के लिए अपना हाथ खाली कीजिए — या आखिर तक बाहर हुए बिना टिके रहिए। ज़्यादातर लोग बस एक के बाद एक दौर खेलते हैं; सही तरीका यह है कि जो पहले तीन दौर जीते, वही मैच जीतता है।',
      },
    }
    const last = game.turns[game.turns.length - 1]
    side = last.side
    return [
      {
        id: 'win-how',
        chapter: 'winning',
        title: { en: 'How you win', hi: 'जीत कैसे होती है' },
        body: {
          en: 'The first player to play their last card wins the round straight away — even if that last card is an action card, its effect still happens.',
          hi: 'जो खिलाड़ी सबसे पहले अपना आखिरी पत्ता चल दे, वह तुरंत दौर जीत जाता है — आखिरी पत्ता एक्शन पत्ता हो तो उसका असर भी होता है।',
        },
        snapshot: K.snap({ ...discardPile(last.discardAfter), ...drawPile(last.drawAfter) }, { seats: K.seats({ winners: [game.winner] }), mood: side === 'D' ? 'dark' : 'default' }),
      },
      {
        id: 'win-score',
        chapter: 'winning',
        title: { en: 'Scoring', hi: 'अंक गिनना' },
        body: scoring[variant],
        snapshot: K.snap(hands(last.handsAfter), { seats: K.seats({ winners: [game.winner], counts: last.handsAfter, out: last.out }), mood: side === 'D' ? 'dark' : 'default' }),
      },
    ]
  }

  // ------------------------------------------------------------ 7. strategy
  function strategy(): TutorialStep[] {
    const tips: { title: L; body: L }[] = [
      {
        title: { en: 'Tip · Save your wilds', hi: 'सुझाव · वाइल्ड बचाकर रखिए' },
        body: {
          en: 'A Wild can be played at any time, so do not waste it while you still have matching cards. Keep it for when you are stuck — or to finish the game.',
          hi: 'वाइल्ड कभी भी चल सकता है, इसलिए जब तक मेल खाने वाले पत्ते हों, उसे बर्बाद मत कीजिए। अटकने पर — या खेल खत्म करने के लिए — उसे बचाकर रखिए।',
        },
      },
      {
        title: { en: 'Tip · Watch the next player', hi: 'सुझाव · अगले खिलाड़ी पर नज़र रखिए' },
        body: {
          en: `When ${left.en} is down to one or two cards, use your Skips and Draw cards on them, and change the colour to one they have not been playing.`,
          hi: `जब ${left.hi} के पास एक-दो पत्ते बचें, तो अपने स्किप और खींचने वाले पत्ते उन पर चलिए, और रंग ऐसा बदलिए जो वे चल नहीं रहे थे।`,
        },
      },
    ]
    if (variant === 'flip')
      tips.push({
        title: { en: 'Tip · Know both sides of your hand', hi: 'सुझाव · अपने पत्तों के दोनों रूप जानिए' },
        body: {
          en: 'Other players can see the Dark side of your cards while you play Light. Flip at the moment when your other side is strong — or theirs is weak.',
          hi: 'जब आप लाइट पर खेलते हैं, तो बाकी लोग आपके पत्तों की डार्क साइड देख सकते हैं। फ़्लिप तब कीजिए जब आपका दूसरा रूप मज़बूत हो — या उनका कमज़ोर।',
        },
      })
    if (variant === 'nomercy')
      tips.push({
        title: { en: 'Tip · Keep a draw card in reserve', hi: 'सुझाव · एक खींचने वाला पत्ता बचाकर रखिए' },
        body: {
          en: 'Holding a big draw card means you can pass a stack on instead of eating it. A 7 or a 0 can also rescue you from a huge hand.',
          hi: 'हाथ में बड़ा खींचने वाला पत्ता हो, तो जोड़ उठाने के बजाय उसे आगे बढ़ा सकते हैं। बड़े हाथ से 7 या 0 भी आपको बचा सकता है।',
        },
      })
    const wildId = find('wild', variant === 'nomercy' ? 'wild10' : 'wild')
    return tips.map((tp, i) => ({
      id: `tip-${i}`,
      chapter: 'strategy' as const,
      title: tp.title,
      body: tp.body,
      snapshot: K.snap(i === 0 ? { [wildId]: { pos: [0, TABLE_Y + 0.02, 0.5], yaw: 0, faceUp: true, scale: 1.4, highlight: 'gold', arc: 0.6 } } : {}, {
        camera: i === 0 ? K.cam.close : K.focus([0, 1]),
        seats: K.seats({ turn: i === 1 ? 1 : undefined }),
      }),
    }))
  }
}

function fmt(t: L, vars: Record<string, L | string>): L {
  return bi((l) => t[l].replace(/\{(\w+)\}/g, (_, k: string) => {
    const v = vars[k]
    return typeof v === 'string' ? v : v[l]
  }))
}

function roleOf(variant: Variant, f: Face): L | undefined {
  const v = f.value
  if (/^\d$/.test(v)) return { en: 'Plays on the same colour or the same number.', hi: 'उसी रंग या उसी अंक पर चलता है।' }
  const d = drawValue(v)
  if (v === 'skip') return { en: 'The next player loses their turn.', hi: 'अगले खिलाड़ी की बारी छूट जाती है।' }
  if (v === 'reverse') return { en: 'Reverses the direction of play.', hi: 'खेल की दिशा उलट देता है।' }
  if (v === 'skipall') return { en: 'Skips everyone else — you play again.', hi: 'बाकी सबकी बारी छुड़ाता है — आप फिर से चलते हैं।' }
  if (v === 'discardall') return { en: 'Also throw away every other card of this colour.', hi: 'इस रंग के बाकी सारे पत्ते भी फेंक दीजिए।' }
  if (v === 'flip') return { en: 'Turns every card over to the other side.', hi: 'हर पत्ते को दूसरी साइड पर पलट देता है।' }
  if (v === 'roulette') return { en: 'The next player turns cards over until a chosen colour appears and keeps them all.', hi: 'अगला खिलाड़ी चुना हुआ रंग आने तक पत्ते पलटता है और सब रख लेता है।' }
  if (v === 'wildcolor') return { en: 'The next player draws until they find your colour.', hi: 'अगला खिलाड़ी आपका रंग आने तक पत्ते खींचता है।' }
  if (v === 'wild') return { en: 'Plays on anything; you choose the next colour.', hi: 'किसी भी पत्ते पर चलता है; अगला रंग आप चुनते हैं।' }
  if (d) return { en: `The next player draws ${d}${variant === 'nomercy' ? ' — unless they stack' : ' and misses a turn'}.`, hi: `अगला खिलाड़ी ${d} पत्ते उठाता है${variant === 'nomercy' ? ' — जब तक वह जोड़ न सके' : ' और बारी गँवाता है'}।` }
  return undefined
}

function actionText(v: Variant): L {
  if (v === 'classic')
    return {
      en: 'Each colour also has three kinds of action card, two of each: Skip (the next player misses a turn), Reverse (play changes direction) and Draw Two (the next player picks up two cards and misses a turn).',
      hi: 'हर रंग में तीन तरह के एक्शन पत्ते भी होते हैं, हर एक के दो: स्किप (अगले खिलाड़ी की बारी छूटती है), रिवर्स (खेल की दिशा बदलती है) और +2 (अगला खिलाड़ी दो पत्ते उठाता है और बारी गँवाता है)।',
    }
  if (v === 'flip')
    return {
      en: 'On the Light side each colour has Skip, Reverse, Draw One and the special Flip card, which turns the whole game over to the Dark side.',
      hi: 'लाइट साइड पर हर रंग में स्किप, रिवर्स, +1 और खास फ़्लिप पत्ता होता है, जो पूरे खेल को डार्क साइड पर पलट देता है।',
    }
  return {
    en: 'No Mercy adds meaner actions in every colour: Skip, Skip Everyone, Reverse, Draw Two, Draw Four and Discard All, which lets you dump every card of that colour at once.',
    hi: 'नो मर्सी में हर रंग में और भी सख़्त एक्शन पत्ते हैं: स्किप, सबको स्किप, रिवर्स, +2, +4 और “सब फेंको”, जिससे उस रंग के सारे पत्ते एक साथ फेंके जा सकते हैं।',
  }
}

function wildText(v: Variant): L {
  if (v === 'classic')
    return {
      en: 'Black Wild cards match anything. A Wild lets you choose the next colour; a Wild Draw Four also makes the next player pick up four cards and miss their turn.',
      hi: 'काले वाइल्ड पत्ते किसी भी पत्ते पर चल जाते हैं। वाइल्ड से आप अगला रंग चुनते हैं; वाइल्ड +4 अगले खिलाड़ी से चार पत्ते भी उठवाता है और उसकी बारी छुड़ा देता है।',
    }
  if (v === 'flip')
    return {
      en: 'Light-side wilds are the Wild and the Wild Draw Two. Both let you choose the next colour.',
      hi: 'लाइट साइड के वाइल्ड हैं वाइल्ड और वाइल्ड +2। दोनों से आप अगला रंग चुनते हैं।',
    }
  return {
    en: 'No Mercy wilds are brutal: Wild Reverse Draw Four, Wild Draw Six, Wild Draw Ten, and Colour Roulette — the next player turns cards over until your chosen colour appears, and keeps them all.',
    hi: 'नो मर्सी के वाइल्ड बेरहम हैं: वाइल्ड रिवर्स +4, वाइल्ड +6, वाइल्ड +10 और रंग रूलेट — अगला खिलाड़ी आपका चुना रंग आने तक पत्ते पलटता है और सब रख लेता है।',
  }
}

function actionRule(v: Variant): L {
  const draw = v === 'flip' ? { en: 'Draw One', hi: '+1' } : { en: 'Draw Two', hi: '+2' }
  return {
    en: `A Skip makes the next player miss their turn. A Reverse changes the direction (with only two players it works like a Skip). A ${draw.en} makes the next player pick up ${v === 'flip' ? 'one card' : 'two cards'}${v === 'nomercy' ? ' — unless they can stack a draw card of their own' : ' and miss their turn'}. Action cards match by colour or by symbol, like any card.`,
    hi: `स्किप से अगले खिलाड़ी की बारी छूट जाती है। रिवर्स से दिशा बदल जाती है (सिर्फ़ दो खिलाड़ी हों तो यह स्किप जैसा काम करता है)। ${draw.hi} से अगले खिलाड़ी को ${v === 'flip' ? 'एक पत्ता' : 'दो पत्ते'} उठाने पड़ते हैं${v === 'nomercy' ? ' — जब तक वह अपना खींचने वाला पत्ता न जोड़ दे' : ' और बारी छूट जाती है'}। एक्शन पत्ते भी बाकी पत्तों की तरह रंग या निशान से मेल खाते हैं।`,
  }
}

