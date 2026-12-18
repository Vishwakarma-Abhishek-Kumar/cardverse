/** Judgement lesson: a full five-card round at the learner's table, bid by bid and trick by trick. */
import type { L } from '../../i18n/types'
import type { CardCast, CardState, Highlight, Scoreboard, TutorialDefinition, TutorialStep } from '../../engine/types'
import { row, stack, stagger } from '../../engine/layout'
import type { TableConfig } from '../../engine/table'
import { bi, cap, createKit, ko, namesList, range, tidyHindi } from '../shared/kit'
import { cardName, cardObl, createDeck, SUIT_NAME, type CardCode, type Suit } from '../shared/standard'
import { trickCards, trickSpot, wonPile, type Play } from '../shared/tricks'
import { simulateRound, TRUMP_ORDER, type JRound, type JTrick } from './rules'
import { quiz } from './quiz'

const CARDS = 5
const TRUMP: Suit = 'S'

function demo(n: number): JRound {
  let fallback: JRound | null = null
  for (let seed = 7; seed < 400; seed++) {
    const r = simulateRound({ players: n, seed, cards: CARDS, trump: TRUMP })
    const exact = r.bids[0] === r.won[0]
    if (r.hook && exact && r.bids[0] > 0) return r
    if (r.hook && !fallback) fallback = r
  }
  return fallback ?? simulateRound({ players: n, seed: 7, cards: CARDS, trump: TRUMP })
}

export function buildJudgement(table: TableConfig): TutorialDefinition {
  const K = createKit(table)
  const n = K.n
  const R = demo(n)
  const deck = createDeck()
  const cast: CardCast[] = deck.map((c) => ({ id: c, face: c, name: cardName(c) }))
  const trumpName = SUIT_NAME[TRUMP]
  const D = K.who(R.dealer)

  const hands = (hs: CardCode[][], highlight?: Record<string, Highlight>) => K.hands(hs, { highlight })
  const board = (bids: (number | null)[], won?: number[], pts?: number[]): Scoreboard => ({
    title: { en: 'Bids and tricks', hi: 'बोली और हाथ' },
    columns: pts ? [{ en: 'Bid', hi: 'बोली' }, { en: 'Won', hi: 'बने' }, { en: 'Points', hi: 'अंक' }] : [{ en: 'Bid', hi: 'बोली' }, { en: 'Won', hi: 'बने' }],
    rows: R.order.map((s) => ({
      label: K.P(s),
      values: [bids[s] === null ? '–' : String(bids[s]), won ? String(won[s]) : '0', ...(pts ? [String(pts[s])] : [])],
      highlight: pts ? R.bids[s] === R.won[s] : false,
    })),
  })

  const steps: TutorialStep[] = [...intro(), ...cards(), ...setup(), ...rules(), ...gameplay(), ...winning(), ...strategy()]
  steps.push({
    id: 'quiz',
    chapter: 'quiz',
    title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
    body: {
      en: 'A few quick questions about bidding, trumps and scoring. Pick an answer to see why it is right or wrong.',
      hi: 'बोली, ट्रंप और अंकों पर कुछ छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
    },
    snapshot: K.snap(row(['S-A', 'D-A', 'C-A', 'H-A'], [0, 0, 0.3], { spacing: 0.85 }), { camera: K.cam.close, seats: K.seats() }),
  })

  return {
    gameId: 'judgement',
    seatCount: n,
    table: { surface: 'felt', felt: '#1d3b2f', rim: '#3a2418', ...K.geo.theme },
    cards: cast,
    steps: tidyHindi(steps),
    quiz,
  }

  // ------------------------------------------------------------------ intro
  function intro(): TutorialStep[] {
    return [
      {
        id: 'intro-welcome',
        chapter: 'intro',
        title: { en: 'Welcome to Judgement', hi: 'जजमेंट में आपका स्वागत है' },
        body: {
          en: 'Judgement — also called Kachuful — is a favourite Indian trick-taking game. Winning lots of tricks is not the point: before each round you predict exactly how many tricks you will take, and you only score if you hit that number.',
          hi: 'जजमेंट — जिसे कचुफूल भी कहते हैं — भारत का पसंदीदा “हाथ बनाने” वाला ताश का खेल है। ज़्यादा हाथ जीतना मकसद नहीं है: हर दौर से पहले आप बताते हैं कि ठीक कितने हाथ बनाएँगे, और अंक तभी मिलते हैं जब वही संख्या पूरी हो।',
        },
        snapshot: K.snap(stack(deck, [0, 0, 0], { gap: 0.004 }), { camera: K.cam.low, seats: K.seats() }),
      },
      {
        id: 'intro-objective',
        chapter: 'intro',
        title: { en: 'The objective', hi: 'खेल का लक्ष्य' },
        body: {
          en: 'Say “two” and take exactly two tricks: you score 10 + 2 = 12 points. Take one or three instead and you score nothing. The player with the most points after all the rounds wins.',
          hi: '“दो” बोलिए और ठीक दो हाथ बनाइए: आपको 10 + 2 = 12 अंक मिलेंगे। एक या तीन हाथ बने तो कुछ नहीं मिलेगा। सारे दौर खत्म होने पर जिसके सबसे ज़्यादा अंक हों, वही जीतता है।',
        },
        snapshot: K.snap({}, {
          camera: K.cam.close,
          scoreboard: {
            title: { en: 'Bid 2', hi: 'बोली 2' },
            columns: [{ en: 'Tricks won', hi: 'बने हाथ' }, { en: 'Points', hi: 'अंक' }],
            rows: [
              { label: { en: 'Took 1', hi: '1 बना' }, values: ['1', '0'] },
              { label: { en: 'Took 2', hi: '2 बने' }, values: ['2', '12'], highlight: true },
              { label: { en: 'Took 3', hi: '3 बने' }, values: ['3', '0'] },
            ],
          },
        }),
      },
      {
        id: 'intro-players',
        chapter: 'intro',
        title: { en: 'Players and turns', hi: 'खिलाड़ी और बारी' },
        body: {
          en: `Judgement is played by 3 to 7 players, each for themselves. Your table has ${n}: ${namesList(K.ps.map((p) => p.subLower)).en}. ${D.sub.en} ${D.v('deals', 'deal')} this round; bidding and play go clockwise, starting with you.`,
          hi: `जजमेंट 3 से 7 खिलाड़ी खेलते हैं, हर कोई अपने लिए। आपकी मेज़ पर ${n} खिलाड़ी हैं: ${namesList(K.ps.map((p) => p.subLower)).hi}। इस दौर में ${D.sub.hi} पत्ते बाँटेंगे; बोली और चालें घड़ी की दिशा में आपसे शुरू होती हैं।`,
        },
        snapshot: K.snap(stack(deck, [0, 0, 0], { gap: 0.004 }), {
          seats: K.seats({ badges: { [R.dealer]: { en: 'Dealer', hi: 'डीलर' } } }),
          arrows: range(n).map((i) => ({ from: K.spot(i, 0.35, -0.75, 0.1), to: K.spot(K.left(i), 0.35, 0.75, 0.1), color: '#ff7a52', height: 0.5 })),
        }),
      },
    ]
  }

  // ------------------------------------------------------------------ cards
  function cards(): TutorialStep[] {
    const suit = ['S-A', 'S-K', 'S-Q', 'S-J', 'S-10', 'S-9', 'S-8', 'S-7', 'S-6', 'S-5', 'S-4', 'S-3', 'S-2'] as CardCode[]
    const r = row(suit, [0, 0, 0.2], { spacing: 0.46 })
    suit.forEach((c, i) => (r[c] = { ...r[c], faceUp: true, delay: i * 0.05, arc: 0.3 }))
    r['S-A'] = { ...r['S-A'], label: { en: 'Highest', hi: 'सबसे बड़ा' }, labelTone: 'gold' }
    r['S-2'] = { ...r['S-2'], label: { en: 'Lowest', hi: 'सबसे छोटा' }, labelTone: 'neutral' }
    const aces = TRUMP_ORDER.map((s) => `${s}-A` as CardCode)
    const ar = row(aces, [0, 0, 0.2], { spacing: 0.95 })
    aces.forEach((c, i) => (ar[c] = { ...ar[c], faceUp: true, delay: i * 0.15, arc: 0.4, label: { en: `Round ${i + 1}`, hi: `दौर ${i + 1}` }, labelTone: i === 0 ? 'gold' : 'neutral' }))
    const ex: Play[] = [
      { seat: 0, card: 'H-9' },
      { seat: 1, card: 'H-K' },
      { seat: 2, card: 'H-4' },
    ]
    return [
      {
        id: 'cards-rank',
        chapter: 'cards',
        title: { en: 'One standard deck', hi: 'एक आम ताश की गड्डी' },
        body: {
          en: 'Judgement uses a normal 52-card deck with no jokers. In every suit the Ace is highest, then King, Queen, Jack, 10 and down to 2.',
          hi: 'जजमेंट में 52 पत्तों की आम गड्डी इस्तेमाल होती है, जोकर नहीं। हर रंग में इक्का सबसे बड़ा है, फिर बादशाह, बेगम, गुलाम, दहला और नीचे दुक्की तक।',
        },
        interaction: { flip: true, drag: true },
        snapshot: K.snap(r, { camera: K.cam.close }),
      },
      {
        id: 'cards-trump',
        chapter: 'cards',
        title: { en: 'The trump suit changes every round', hi: 'ट्रंप का रंग हर दौर में बदलता है' },
        body: {
          en: 'Each round one suit is trump — it beats every other suit. The trump rotates in a fixed order: Spades, Diamonds, Clubs, Hearts, then back to Spades.',
          hi: 'हर दौर में एक रंग ट्रंप होता है — वह बाकी हर रंग को काटता है। ट्रंप एक तय क्रम में घूमता है: हुकुम, ईंट, चिड़ी, पान, और फिर से हुकुम।',
        },
        snapshot: K.snap(ar, { camera: K.cam.close }),
      },
      {
        id: 'cards-trick',
        chapter: 'cards',
        title: { en: 'What is a trick?', hi: '“हाथ” क्या है?' },
        body: {
          en: `A trick is one card from every player, played in turn. The highest card of the suit that was led wins it — here ${K.P(1).en}’s King of Hearts takes the trick. With ${CARDS} cards each, a round has ${CARDS} tricks.`,
          hi: `एक “हाथ” में हर खिलाड़ी बारी-बारी से एक पत्ता चलता है। जिस रंग से शुरुआत हुई, उसका सबसे बड़ा पत्ता हाथ जीतता है — यहाँ ${K.P(1).hi} का पान का बादशाह हाथ ले जाता है। हर किसी के पास ${CARDS} पत्ते हों, तो दौर में ${CARDS} हाथ होते हैं।`,
        },
        snapshot: K.snap(trickCards(K, ex, { winner: 1 }), { camera: K.cam.overview, seats: K.seats({ winners: [1] }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ setup
  function setup(): TutorialStep[] {
    const piles: Record<string, CardState> = {}
    R.dealt.forEach((h, p) => Object.assign(piles, stack(h, K.spot(p, 0.15), { yaw: K.FR(p).yaw, gap: 0.006 })))
    const order = range(CARDS).flatMap((r) => R.order.map((p) => R.dealt[p][r]))
    return [
      {
        id: 'setup-deal',
        chapter: 'setup',
        title: fmt({ en: 'Deal {k} cards each', hi: 'हर किसी को {k} पत्ते' }, { k: String(CARDS) }),
        body: {
          en: `The number of cards changes from round to round. In this round ${D.subLower.en} ${D.v('deals', 'deal')} ${CARDS} cards to everyone, one at a time, starting with you. The rest of the deck is not used this round.`,
          hi: `पत्तों की गिनती हर दौर में बदलती है। इस दौर में ${D.ne.hi} आपसे शुरू करके सबको एक-एक करके ${CARDS} पत्ते बाँटे। बाकी गड्डी इस दौर में काम नहीं आती।`,
        },
        snapshot: K.snap({ ...stack(R.stock, K.spot(R.dealer, 0.9, 1.0), { gap: 0.003 }), ...stagger(piles, order, 0.06, { arc: 0.5, duration: 0.4 }) }, {
          seats: K.seats({ badges: { [R.dealer]: { en: 'Dealer', hi: 'डीलर' } } }),
        }),
        holdSeconds: 1,
      },
      {
        id: 'setup-trump',
        chapter: 'setup',
        title: fmt({ en: 'This round, {s} are trump', hi: 'इस दौर में {s} ट्रंप है' }, { s: trumpName }),
        body: {
          en: `It is the first round, so Spades are trump. Everyone picks up their cards. In a real game your hand is secret; here every hand is face up so you can follow each decision.`,
          hi: `यह पहला दौर है, इसलिए हुकुम ट्रंप है। सब अपने पत्ते उठा लेते हैं। असली खेल में आपके पत्ते छिपे रहते हैं; यहाँ हर हाथ सीधा दिखाया गया है ताकि आप हर फ़ैसला समझ सकें।`,
        },
        snapshot: K.snap(hands(R.dealt), {
          seats: K.seats(),
          facts: [{ label: { en: 'Trump', hi: 'ट्रंप' }, value: { en: '♠ Spades', hi: '♠ हुकुम' }, tone: 'gold' }],
        }),
      },
    ]
  }

  // ------------------------------------------------------------------ rules
  function rules(): TutorialStep[] {
    const h0: CardCode[] = ['S-7', 'H-Q', 'H-5', 'D-9', 'C-3']
    const ledBy = (card: CardCode, seat: number): Record<string, CardState> => ({ [card]: { pos: trickSpot(K, seat), yaw: K.FR(seat).yaw, faceUp: true, highlight: 'gold' } })
    const L1 = K.P(1)
    const hands0 = (h: CardCode[], hl?: Record<string, Highlight>) => K.hands(K.H({ 0: h }), { highlight: hl })
    const cut: Play[] = [
      { seat: 1, card: 'D-A' },
      { seat: 2, card: 'D-6' },
      { seat: 0, card: 'S-7' },
    ]
    return [
      {
        id: 'rule-follow',
        chapter: 'rules',
        title: { en: 'Rule 1 · Follow suit', hi: 'नियम 1 · वही रंग चलिए' },
        body: {
          en: `${L1.en} leads the 8 of Hearts. You hold Hearts, so you must play one of them — the Queen or the 5. You cannot play a Spade, Diamond or Club while you still have a Heart.`,
          hi: `${L1.hi} ने पान का अट्ठा चला। आपके पास पान है, इसलिए आपको उन्हीं में से एक चलना होगा — बेगम या पंजा। जब तक पान है, हुकुम, ईंट या चिड़ी नहीं चल सकते।`,
        },
        snapshot: K.snap({ ...ledBy('H-8', 1), ...hands0(h0, { 'H-Q': 'green', 'H-5': 'green', 'S-7': 'red', 'D-9': 'red', 'C-3': 'red' }) }, {
          camera: K.focus([0, 1], 1.05),
          seats: K.seats({ turn: 0 }),
        }),
      },
      {
        id: 'rule-void',
        chapter: 'rules',
        title: { en: 'Rule 2 · Cannot follow? Trump or throw away', hi: 'नियम 2 · वह रंग नहीं? ट्रंप या कोई भी पत्ता' },
        body: {
          en: 'If you have no card of the suit that was led, you may play any card. Play a trump to try to win the trick, or throw away a card you do not need.',
          hi: 'अगर जिस रंग से शुरुआत हुई वह आपके पास नहीं है, तो कोई भी पत्ता चल सकते हैं। हाथ जीतने के लिए ट्रंप चलिए, या कोई ऐसा पत्ता फेंक दीजिए जिसकी ज़रूरत नहीं।',
        },
        snapshot: K.snap({ ...ledBy('D-A', 1), ...hands0(['S-7', 'H-Q', 'H-5', 'C-3'], { 'S-7': 'gold', 'H-Q': 'green', 'H-5': 'green', 'C-3': 'green' }) }, {
          camera: K.focus([0, 1], 1.05),
          seats: K.seats({ turn: 0 }),
        }),
      },
      {
        id: 'rule-win',
        chapter: 'rules',
        title: { en: 'Rule 3 · Who wins the trick', hi: 'नियम 3 · हाथ कौन जीतता है' },
        body: {
          en: `If any trumps were played, the highest trump wins. Otherwise the highest card of the suit that was led wins. Here ${L1.en} led the Ace of Diamonds, but your little 7 of Spades is a trump — so you win the trick, and you lead the next one.`,
          hi: `अगर किसी ने ट्रंप चला, तो सबसे बड़ा ट्रंप जीतता है। नहीं तो जिस रंग से शुरुआत हुई, उसका सबसे बड़ा पत्ता जीतता है। यहाँ ${L1.hi} ने ईंट का इक्का चला, लेकिन आपका छोटा-सा हुकुम का सत्ता ट्रंप है — इसलिए हाथ आपका, और अगली शुरुआत भी आप करेंगे।`,
        },
        snapshot: K.snap(trickCards(K, cut, { winner: 2 }), { seats: K.seats({ winners: [0] }) }),
      },
      {
        id: 'rule-bid',
        chapter: 'rules',
        title: { en: 'Rule 4 · Bidding', hi: 'नियम 4 · बोली लगाना' },
        body: {
          en: 'After the deal and before any card is played, each player in turn — starting on the dealer’s left — says how many tricks they will take. Any number from zero to the number of cards in hand is allowed. Write the bids down!',
          hi: 'पत्ते बँटने के बाद और कोई पत्ता चलने से पहले, हर खिलाड़ी बारी से — डीलर की बाईं ओर से शुरू करके — बताता है कि वह कितने हाथ बनाएगा। शून्य से लेकर हाथ के पत्तों की गिनती तक कोई भी संख्या बोल सकते हैं। बोलियाँ लिख लीजिए!',
        },
        snapshot: K.snap(hands(R.dealt), { seats: K.seats({ turn: 0 }), scoreboard: board(Array(n).fill(null)) }),
      },
      {
        id: 'rule-hook',
        chapter: 'rules',
        title: { en: 'Rule 5 · The dealer’s restriction', hi: 'नियम 5 · डीलर पर पाबंदी' },
        body: {
          en: `The dealer bids last and is not allowed to make the bids add up to the number of tricks. With ${CARDS} tricks, if the others have bid 3 in total, the dealer may not say 2. That way at least one player is guaranteed to miss.`,
          hi: `डीलर सबसे आखिर में बोली लगाता है, और उसे ऐसी बोली की इजाज़त नहीं जिससे सबकी बोलियों का जोड़ हाथों की गिनती के बराबर हो जाए। ${CARDS} हाथ हों और बाकी सबकी बोली मिलाकर 3 हो, तो डीलर 2 नहीं बोल सकता। इससे कम से कम एक खिलाड़ी का चूकना तय हो जाता है।`,
        },
        snapshot: K.snap(hands(R.dealt), { seats: K.seats({ turn: R.dealer, badges: { [R.dealer]: { en: 'Not 2!', hi: '2 नहीं!' } } }) }),
      },
      {
        id: 'rule-score',
        chapter: 'rules',
        title: { en: 'Rule 6 · Scoring', hi: 'नियम 6 · अंक' },
        body: {
          en: 'Make your bid exactly and score 10 plus your bid: a bid of 0 made is worth 10, a bid of 3 made is worth 13. Miss by even one trick, over or under, and you score 0 for the round.',
          hi: 'अपनी बोली ठीक-ठीक पूरी कीजिए और 10 के साथ बोली जितने अंक पाइए: 0 बोलकर 0 बनाए तो 10, 3 बोलकर 3 बनाए तो 13। एक हाथ भी कम या ज़्यादा हुआ, तो उस दौर के 0 अंक।',
        },
        result: { en: 'You know the rules. Now watch a full round at your table.', hi: 'अब आप नियम जानते हैं। चलिए, आपकी मेज़ पर एक पूरा दौर देखते हैं।' },
        snapshot: K.snap({}, {
          camera: K.cam.close,
          scoreboard: {
            title: { en: 'Scoring', hi: 'अंक' },
            columns: [{ en: 'Bid', hi: 'बोली' }, { en: 'Won', hi: 'बने' }, { en: 'Points', hi: 'अंक' }],
            rows: [
              { label: { en: 'Exact', hi: 'ठीक' }, values: ['0', '0', '10'], highlight: true },
              { label: { en: 'Exact', hi: 'ठीक' }, values: ['3', '3', '13'], highlight: true },
              { label: { en: 'Over', hi: 'ज़्यादा' }, values: ['1', '2', '0'] },
              { label: { en: 'Under', hi: 'कम' }, values: ['2', '1', '0'] },
            ],
          },
        }),
      },
    ]
  }

  // ------------------------------------------------------------------ gameplay
  function gameplay(): TutorialStep[] {
    const steps: TutorialStep[] = []
    const bids: (number | null)[] = Array(n).fill(null)
    let total = 0
    R.order.forEach((seat, k) => {
      const p = K.who(seat)
      const b = R.bids[seat]
      bids[seat] = b
      total += b
      const isHook = seat === R.dealer && R.hook
      const badges: Record<number, L> = {}
      R.order.slice(0, k + 1).forEach((s) => (badges[s] = { en: `Bid ${R.bids[s]}`, hi: `बोली ${R.bids[s]}` }))
      const why = isHook
        ? {
            en: ` ${cap(p.pos.en)} hand looked like ${R.hook!.wanted}, but that would make the total exactly ${CARDS} — not allowed for the dealer — so ${p.subLower.en} ${p.v('bids', 'bid')} ${b} instead.`,
            hi: ` ${p.pos.hi} पत्ते ${R.hook!.wanted} हाथ जैसे लग रहे थे, लेकिन इससे जोड़ ठीक ${CARDS} हो जाता — जो डीलर के लिए मना है — इसलिए ${p.ne.hi} ${b} बोला।`,
          }
        : { en: '', hi: '' }
      steps.push({
        id: `play-bid-${seat}`,
        chapter: 'gameplay',
        title: { en: `${p.sub.en} ${p.v('bids', 'bid')} ${b}`, hi: `${p.ki.hi} बोली: ${b}` },
        body: {
          en: `${p.sub.en} ${p.v('looks', 'look')} at ${p.you ? 'your' : 'their'} high cards and trumps and ${p.v('says', 'say')} “${b}”.${why.en} Total so far: ${total} of ${CARDS}.`,
          hi: `${p.ne.hi} अपने बड़े पत्ते और ट्रंप देखकर “${b}” कहा।${why.hi} अब तक का जोड़: ${CARDS} में से ${total}।`,
        },
        snapshot: K.snap(hands(R.dealt), { seats: K.seats({ turn: seat, badges }), scoreboard: board([...bids]), camera: K.cam.overview }),
      })
    })
    const over = total > CARDS
    steps.push({
      id: 'play-bids-done',
      chapter: 'gameplay',
      title: { en: `Bids total ${total} — ${over ? 'more' : 'fewer'} than ${CARDS}`, hi: `बोलियों का जोड़ ${total} — ${CARDS} से ${over ? 'ज़्यादा' : 'कम'}` },
      body: over
        ? {
            en: `Players bid ${total} tricks but only ${CARDS} exist, so someone will fall short. Expect a fight for every trick.`,
            hi: `कुल ${total} हाथ बोले गए, लेकिन हाथ सिर्फ़ ${CARDS} हैं — किसी न किसी के हाथ कम पड़ेंगे। हर हाथ के लिए खींचतान होगी।`,
          }
        : {
            en: `Players bid only ${total} of ${CARDS} tricks, so some players will be forced to take tricks they did not want.`,
            hi: `${CARDS} में से सिर्फ़ ${total} हाथ बोले गए, इसलिए कुछ खिलाड़ियों को ऐसे हाथ भी लेने पड़ेंगे जो वे नहीं चाहते थे।`,
          },
      snapshot: K.snap(hands(R.dealt), { seats: K.seats(), scoreboard: board(R.bids) }),
    })

    const piles: CardCode[][] = K.H({})
    let before = R.dealt
    R.tricks.forEach((t) => {
      steps.push(trickStep(t, before, piles.map((x) => [...x])))
      piles[t.winner].push(...t.plays.map((p) => p.card))
      before = t.handsAfter
    })
    const finalPiles: Record<string, CardState> = {}
    piles.forEach((cs, s) => Object.assign(finalPiles, wonPile(K, s, cs)))
    const made = range(n).filter((s) => R.bids[s] === R.won[s])
    steps.push({
      id: 'play-round-end',
      chapter: 'gameplay',
      title: { en: 'End of the round', hi: 'दौर खत्म' },
      body: {
        en: `All ${CARDS} tricks are played. ${made.length ? `Made their bid exactly: ${namesList(made.map((s) => K.who(s).subLower)).en}. Everyone else scores 0.` : 'Nobody made their bid exactly, so nobody scores.'}`,
        hi: `सारे ${CARDS} हाथ चले जा चुके। ${made.length ? `बोली ठीक-ठीक पूरी हुई: ${namesList(made.map((s) => K.who(s).subLower)).hi}। बाकी सबको 0 अंक।` : 'किसी की बोली ठीक-ठीक पूरी नहीं हुई, इसलिए किसी को अंक नहीं मिले।'}`,
      },
      snapshot: K.snap(finalPiles, { seats: K.seats({ winners: made }), scoreboard: board(R.bids, R.won, R.points) }),
    })
    return steps
  }

  function trickStep(t: JTrick, before: CardCode[][], piles: CardCode[][]): TutorialStep {
    const lead = K.who(t.leader)
    const w = K.who(t.winner)
    const wi = t.plays.findIndex((p) => p.seat === t.winner)
    const cardsNow: Record<string, CardState> = { ...hands(t.handsAfter) }
    piles.forEach((cs, s) => Object.assign(cardsNow, wonPile(K, s, cs)))
    const tc = trickCards(K, t.plays, { winner: wi, startDelay: 0.2 })
    t.plays.forEach((p) => {
      tc[p.card] = { ...tc[p.card], via: [{ pos: K.slotPos(before[p.seat], p.seat, p.card), faceUp: true, duration: 0.25, wait: tc[p.card].delay ?? 0 }], delay: 0 }
    })
    Object.assign(cardsNow, tc)
    const card = cardName(t.plays[wi].card)
    const trumped = t.plays[wi].card.startsWith(TRUMP) && !t.plays[0].card.startsWith(TRUMP)
    const need = R.bids[t.winner] - t.wonAfter[t.winner]
    const status: L =
      need === 0
        ? { en: `${w.sub.en} ${w.is.en} now exactly on ${w.you ? 'your' : 'their'} bid.`, hi: `${w.sub.hi} अब ठीक अपनी बोली पर ${w.is.hi}।` }
        : need < 0
          ? { en: `That is more than ${w.subLower.en} bid — ${w.you ? 'your' : 'their'} round is lost.`, hi: `यह ${w.ki.hi} बोली से ज़्यादा है — ${w.pos.hi} लिए यह दौर गया।` }
          : { en: `${w.sub.en} still ${w.v('needs', 'need')} ${need} more.`, hi: `${ko(w)} अभी ${need} और हाथ चाहिए।` }
    return {
      id: `play-trick-${t.number}`,
      chapter: 'gameplay',
      title: { en: `Trick ${t.number} · ${w.sub.en} ${w.v('wins', 'win')}`, hi: `हाथ ${t.number} · ${w.sub.hi} जीते` },
      body: {
        en: `${lead.sub.en} ${lead.v('leads', 'lead')} the ${cardName(t.plays[0].card).en}. ${trumped ? `The ${card.en} is a trump, so it wins.` : `The ${card.en} is the highest card of the suit led.`} ${status.en}`,
        hi: `${lead.ne.hi} ${cardObl(t.plays[0].card).hi} से शुरुआत की। ${trumped ? `${card.hi} ट्रंप है, इसलिए वही जीता।` : `${card.hi} चले गए रंग का सबसे बड़ा पत्ता है।`} ${status.hi}`,
      },
      result: t.number < CARDS ? { en: `${w.sub.en} ${w.v('leads', 'lead')} the next trick.`, hi: `अगले हाथ की शुरुआत ${w.sub.hi} करेंगे।` } : undefined,
      snapshot: K.snap(cardsNow, { seats: K.seats({ turn: t.winner }), scoreboard: board(R.bids, t.wonAfter) }),
    }
  }

  // ------------------------------------------------------------------ winning
  function winning(): TutorialStep[] {
    const maxCards = Math.min(10, Math.floor(52 / n))
    return [
      {
        id: 'win-rounds',
        chapter: 'winning',
        title: { en: 'A full game', hi: 'पूरा खेल' },
        body: {
          en: `A full game is many rounds. A common way: start with ${maxCards} cards each, deal one fewer card every round down to 1 — the trump moving on each time — and many groups climb back up again. Keep a running total for every player.`,
          hi: `पूरे खेल में कई दौर होते हैं। आम तरीका: हर किसी को ${maxCards} पत्तों से शुरू करें, हर दौर में एक पत्ता कम करते हुए 1 तक जाएँ — हर बार ट्रंप बदलता है — और कई लोग फिर ऊपर की ओर भी जाते हैं। हर खिलाड़ी का कुल जोड़ लिखते रहिए।`,
        },
        snapshot: K.snap(row(['S-A', 'D-A', 'C-A', 'H-A'], [0, 0, 0.3], { spacing: 0.9 }), { camera: K.cam.close }),
      },
      {
        id: 'win-total',
        chapter: 'winning',
        title: { en: 'Who wins', hi: 'जीत किसकी' },
        body: {
          en: 'After the last round, add up everyone’s points. The highest total wins. Steady, exact bids beat bold guesses — a string of small correct bids adds up fast.',
          hi: 'आखिरी दौर के बाद सबके अंक जोड़िए। सबसे ज़्यादा अंक वाला जीतता है। सधी हुई सही बोलियाँ बड़े अंदाज़ों से बेहतर हैं — छोटी-छोटी सही बोलियाँ जल्दी जुड़ जाती हैं।',
        },
        snapshot: K.snap({}, { seats: K.seats({ winners: range(n).filter((s) => R.points[s] === Math.max(...R.points)) }), scoreboard: board(R.bids, R.won, R.points) }),
      },
    ]
  }

  // ------------------------------------------------------------------ strategy
  function strategy(): TutorialStep[] {
    const tips: { title: L; body: L; cards: CardCode[] }[] = [
      {
        title: { en: 'Tip · Count sure tricks', hi: 'सुझाव · पक्के हाथ गिनिए' },
        body: {
          en: 'When bidding, count Aces, high trumps and Kings you can protect. Small cards in a short suit can also win by trumping once that suit runs out.',
          hi: 'बोली लगाते समय इक्के, बड़े ट्रंप और वे बादशाह गिनिए जिन्हें आप बचा सकें। किसी कम पत्तों वाले रंग के खत्म होते ही छोटे ट्रंप भी हाथ जिता सकते हैं।',
        },
        cards: ['S-A', 'S-K', 'H-A', 'D-K'],
      },
      {
        title: { en: 'Tip · Zero is a real bid', hi: 'सुझाव · शून्य भी पक्की बोली है' },
        body: {
          en: 'A hand full of low cards is perfect for bidding 0 — it still scores 10. Then play your highest cards early when someone else is sure to win the trick.',
          hi: 'छोटे पत्तों से भरा हाथ 0 बोलने के लिए बढ़िया है — इसके भी 10 अंक मिलते हैं। फिर जब हाथ किसी और का पक्का हो, तब अपने बड़े पत्ते पहले निकाल दीजिए।',
        },
        cards: ['H-2', 'C-3', 'D-4', 'C-5'],
      },
      {
        title: { en: 'Tip · Watch everyone’s bids', hi: 'सुझाव · सबकी बोलियों पर नज़र' },
        body: {
          en: 'If a player has already made their bid, they will try to lose from now on. Use that: lead cards that force them to take an extra trick.',
          hi: 'जिस खिलाड़ी की बोली पूरी हो चुकी, वह अब हारने की कोशिश करेगा। इसका फ़ायदा उठाइए: ऐसे पत्ते चलिए जिनसे उसे एक हाथ ज़्यादा लेना पड़े।',
        },
        cards: [],
      },
    ]
    return tips.map((tp, i) => {
      const r = row(tp.cards, [0, 0, 0.4], { spacing: 0.85 })
      tp.cards.forEach((c, k) => (r[c] = { ...r[c], faceUp: true, delay: k * 0.1, arc: 0.4 }))
      return {
        id: `tip-${i}`,
        chapter: 'strategy' as const,
        title: tp.title,
        body: tp.body,
        snapshot: K.snap(r, { camera: tp.cards.length ? K.cam.close : K.cam.overview, seats: K.seats(), scoreboard: i === 2 ? board(R.bids, R.tricks[1]?.wonAfter) : undefined }),
      }
    })
  }
}

function fmt(t: L, vars: Record<string, L | string>): L {
  return bi((l) => t[l].replace(/\{(\w+)\}/g, (_, k: string) => (typeof vars[k] === 'string' ? (vars[k] as string) : (vars[k] as L)[l])))
}

