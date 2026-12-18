/** Mendi (Mendikot) lesson: partners opposite, cut-hukum trump, all 13 tricks narrated. */
import type { L } from '../../i18n/types'
import type { CardCast, CardState, Fact, Highlight, TutorialDefinition, TutorialStep } from '../../engine/types'
import { row, stack, stagger } from '../../engine/layout'
import type { TableConfig } from '../../engine/table'
import { createKit, range, tidyHindi } from '../shared/kit'
import { cardName, cardObl, createDeck, SUIT_NAME, SUIT_SYMBOL, suitOf, type CardCode } from '../shared/standard'
import { trickCards, trickSpot, wonPile, type Play } from '../shared/tricks'
import { isTen, simulate, team, type MGame, type MTrick } from './rules'
import { quiz } from './quiz'

function demo(): MGame {
  let fallback: MGame | null = null
  for (let seed = 1; seed < 500; seed++) {
    const g = simulate(seed)
    const setAt = g.tricks.findIndex((t) => t.setTrump)
    if (g.winner === 0 && setAt >= 1 && setAt <= 5 && g.result !== 'whitewash' && g.tens[1] > 0) return g
    if (g.winner === 0 && setAt >= 0) fallback ??= g
  }
  return fallback ?? simulate(1)
}

export function buildMendi(table: TableConfig): TutorialDefinition {
  const K = createKit(table)
  const G = demo()
  const deck = createDeck()
  const cast: CardCast[] = deck.map((c) => ({
    id: c,
    face: c,
    name: cardName(c),
    role: isTen(c) ? { en: 'A ten — the cards both teams are fighting for.', hi: 'दहला — इसी के लिए दोनों टीमें लड़ती हैं।' } : undefined,
  }))
  const partner = K.who(2)
  const teamName: [L, L] = [
    { en: `You & ${K.P(2).en}`, hi: `आप और ${K.P(2).hi}` },
    { en: `${K.P(1).en} & ${K.P(3).en}`, hi: `${K.P(1).hi} और ${K.P(3).hi}` },
  ]
  const teamBadges = { 0: { en: 'Team A', hi: 'टीम A' }, 2: { en: 'Team A', hi: 'टीम A' }, 1: { en: 'Team B', hi: 'टीम B' }, 3: { en: 'Team B', hi: 'टीम B' } }
  const hands = (hs: CardCode[][], highlight?: Record<string, Highlight>) => K.hands(hs, { highlight })
  const tens = deck.filter(isTen)

  const facts = (t?: MTrick): Fact[] => [
    { label: { en: 'Trump', hi: 'ट्रंप' }, value: t?.trump ? { en: `${SUIT_SYMBOL[t.trump]} ${SUIT_NAME[t.trump].en}`, hi: `${SUIT_SYMBOL[t.trump]} ${SUIT_NAME[t.trump].hi}` } : { en: 'Not yet named', hi: 'अभी तय नहीं' }, tone: 'gold' },
    { label: { en: 'Tens', hi: 'दहले' }, value: { en: `Team A ${t?.tensAfter[0] ?? 0} · Team B ${t?.tensAfter[1] ?? 0}`, hi: `टीम A ${t?.tensAfter[0] ?? 0} · टीम B ${t?.tensAfter[1] ?? 0}` } },
    { label: { en: 'Tricks', hi: 'हाथ' }, value: { en: `Team A ${t?.tricksAfter[0] ?? 0} · Team B ${t?.tricksAfter[1] ?? 0}`, hi: `टीम A ${t?.tricksAfter[0] ?? 0} · टीम B ${t?.tricksAfter[1] ?? 0}` } },
  ]

  const steps: TutorialStep[] = [...intro(), ...cards(), ...setup(), ...rules(), ...gameplay(), ...winning(), ...strategy()]
  steps.push({
    id: 'quiz',
    chapter: 'quiz',
    title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
    body: {
      en: 'A few quick questions about partners, trump and the tens. Pick an answer to see why it is right or wrong.',
      hi: 'साथी, ट्रंप और दहलों पर कुछ छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
    },
    snapshot: K.snap(row(tens, [0, 0, 0.3], { spacing: 0.85 }), { camera: K.cam.close, seats: K.seats({ badges: teamBadges }) }),
  })

  return {
    gameId: 'mendi',
    seatCount: 4,
    table: { surface: 'felt', felt: '#3b1d2a', rim: '#3a2418', ...K.geo.theme },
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
        title: { en: 'Welcome to Mendi', hi: 'मेंडी में आपका स्वागत है' },
        body: {
          en: 'Mendi — Mendikot — is a team card game loved in Gujarat and Maharashtra. Two teams battle over just four cards: the tens. Capture more of them than the other team and you win.',
          hi: 'मेंडी — मेंडीकोट — गुजरात और महाराष्ट्र में खूब खेला जाने वाला टीम का ताश का खेल है। दो टीमें सिर्फ़ चार पत्तों के लिए लड़ती हैं: चारों दहले। दूसरी टीम से ज़्यादा दहले जीतिए और बाज़ी आपकी।',
        },
        snapshot: K.snap(stack(deck, [0, 0, 0], { gap: 0.004 }), { camera: K.cam.low, seats: K.seats() }),
      },
      {
        id: 'intro-teams',
        chapter: 'intro',
        title: { en: 'Partners sit opposite', hi: 'साथी आमने-सामने बैठते हैं' },
        body: {
          en: `Mendi needs exactly four players in two teams. Your partner is ${partner.name.en}, sitting across from you. ${K.P(1).en} and ${K.P(3).en} are the other team. Partners help each other win tricks — every trick your partner wins counts for you too.`,
          hi: `मेंडी में ठीक चार खिलाड़ी, दो टीमों में होते हैं। आपके साथी ${partner.name.hi} हैं, जो आपके ठीक सामने बैठे हैं। ${K.P(1).hi} और ${K.P(3).hi} दूसरी टीम हैं। साथी एक-दूसरे को हाथ जिताने में मदद करते हैं — आपके साथी का जीता हर हाथ आपका भी है।`,
        },
        snapshot: K.snap({}, {
          seats: K.seats({ badges: teamBadges }),
          arrows: [
            { from: K.spot(0, 0.6), to: K.spot(2, 0.6), color: '#ff4a1c', height: 0.4 },
            { from: K.spot(1, 0.6), to: K.spot(3, 0.6), color: '#8a8f98', height: 0.4 },
          ],
        }),
      },
      {
        id: 'intro-objective',
        chapter: 'intro',
        title: { en: 'The objective: capture the tens', hi: 'लक्ष्य: दहले जीतिए' },
        body: {
          en: 'A ten is captured by whichever team wins the trick it is played in. Win three or all four tens and your team wins the round. If the tens split two–two, the team that won 7 or more tricks wins.',
          hi: 'जिस हाथ में दहला चला, वह हाथ जीतने वाली टीम दहला ले जाती है। तीन या चारों दहले जीतिए और दौर आपकी टीम का। अगर दहले दो-दो बँट जाएँ, तो जिस टीम ने 7 या ज़्यादा हाथ जीते, वह जीतती है।',
        },
        snapshot: K.snap(Object.fromEntries(tens.map((c, i) => [c, { ...row(tens, [0, 0, 0.3], { spacing: 0.95 })[c], faceUp: true, highlight: 'gold' as Highlight, delay: i * 0.15, arc: 0.5 }])), { camera: K.cam.close }),
      },
    ]
  }

  // ------------------------------------------------------------------ cards
  function cards(): TutorialStep[] {
    const suit = ['H-A', 'H-K', 'H-Q', 'H-J', 'H-10', 'H-9', 'H-8', 'H-7', 'H-6', 'H-5', 'H-4', 'H-3', 'H-2'] as CardCode[]
    const r = row(suit, [0, 0, 0.2], { spacing: 0.46 })
    suit.forEach((c, i) => (r[c] = { ...r[c], faceUp: true, delay: i * 0.05, arc: 0.3 }))
    r['H-A'] = { ...r['H-A'], label: { en: 'Highest', hi: 'सबसे बड़ा' }, labelTone: 'gold' }
    r['H-10'] = { ...r['H-10'], highlight: 'gold', label: { en: 'The prize', hi: 'इनाम' }, labelTone: 'gold' }
    const ex: Play[] = [
      { seat: 0, card: 'C-10' },
      { seat: 1, card: 'C-Q' },
      { seat: 2, card: 'C-A' },
      { seat: 3, card: 'C-4' },
    ]
    return [
      {
        id: 'cards-rank',
        chapter: 'cards',
        title: { en: 'The deck and card order', hi: 'गड्डी और पत्तों का क्रम' },
        body: {
          en: 'A normal 52-card deck, no jokers. Ace is highest, then King, Queen, Jack, 10 and down to 2. Notice the ten: it is not very high, so it needs protecting.',
          hi: '52 पत्तों की आम गड्डी, जोकर नहीं। इक्का सबसे बड़ा, फिर बादशाह, बेगम, गुलाम, दहला और नीचे दुक्की तक। दहले पर ध्यान दीजिए: वह बहुत बड़ा नहीं है, इसलिए उसे बचाना पड़ता है।',
        },
        interaction: { flip: true, drag: true },
        snapshot: K.snap(r, { camera: K.cam.close }),
      },
      {
        id: 'cards-trick',
        chapter: 'cards',
        title: { en: 'Tricks and partners', hi: 'हाथ और साथी' },
        body: {
          en: `Each trick is one card from each player. Here you lead the 10 of Clubs — risky! — but ${partner.name.en} wins the trick with the Ace, so your team keeps the ten.`,
          hi: `हर हाथ में हर खिलाड़ी एक पत्ता चलता है। यहाँ आपने चिड़ी का दहला चला — जोखिम भरा! — लेकिन ${partner.name.hi} ने इक्के से हाथ जीत लिया, तो दहला आपकी टीम के पास रहा।`,
        },
        snapshot: K.snap(trickCards(K, ex, { winner: 2 }), { seats: K.seats({ winners: [0, 2], badges: teamBadges }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ setup
  function setup(): TutorialStep[] {
    const piles: Record<string, CardState> = {}
    G.dealt.forEach((h, p) => Object.assign(piles, stack(h, K.spot(p, 0.15), { yaw: K.FR(p).yaw, gap: 0.005 })))
    const order = range(13).flatMap((r) => [0, 1, 2, 3].map((p) => G.dealt[p][r]))
    const D = K.who(3)
    return [
      {
        id: 'setup-deal',
        chapter: 'setup',
        title: { en: 'Deal all 52 cards', hi: 'सारे 52 पत्ते बाँटिए' },
        body: {
          en: `${D.sub.en} ${D.v('deals', 'deal')} the whole deck, so everyone gets 13 cards. Traditionally they go out in batches of five, then four, then four, starting on the dealer’s left — with you.`,
          hi: `${D.ne.hi} पूरी गड्डी बाँटी, इसलिए सबको 13 पत्ते मिले। परंपरा से पत्ते पाँच, फिर चार, फिर चार के गुच्छों में डीलर की बाईं ओर — यानी आपसे — शुरू करके बाँटे जाते हैं।`,
        },
        snapshot: K.snap(stagger(piles, order, 0.03, { arc: 0.5, duration: 0.35 }), { seats: K.seats({ badges: { 3: { en: 'Dealer', hi: 'डीलर' } } }) }),
        holdSeconds: 1,
      },
      {
        id: 'setup-hands',
        chapter: 'setup',
        title: { en: 'No trump — yet', hi: 'ट्रंप — अभी नहीं' },
        body: {
          en: 'Everyone sorts their hand by suit. In this style of Mendi, called cut hukum, nobody chooses a trump before play. It will be decided during the game. All hands are shown face up here so you can follow along.',
          hi: 'सब अपने पत्ते रंग के हिसाब से जमा लेते हैं। मेंडी के इस तरीके में, जिसे “कट हुकुम” कहते हैं, खेल से पहले कोई ट्रंप नहीं चुनता। वह खेल के दौरान तय होगा। यहाँ सारे हाथ सीधे दिखाए गए हैं ताकि आप साथ-साथ समझ सकें।',
        },
        snapshot: K.snap(hands(G.dealt, Object.fromEntries(tens.map((c) => [c, 'gold' as Highlight]))), { seats: K.seats({ badges: teamBadges }), facts: facts() }),
      },
    ]
  }

  // ------------------------------------------------------------------ rules
  function rules(): TutorialStep[] {
    const h0: CardCode[] = ['S-K', 'S-4', 'H-10', 'D-J', 'D-3']
    const hands0 = (h: CardCode[], hl?: Record<string, Highlight>) => K.hands(K.H({ 0: h }), { highlight: hl })
    const led = (card: CardCode, seat: number): Record<string, CardState> => ({ [card]: { pos: trickSpot(K, seat), yaw: K.FR(seat).yaw, faceUp: true, highlight: 'gold' } })
    const cutEx: Play[] = [
      { seat: 1, card: 'C-K' },
      { seat: 2, card: 'C-7' },
      { seat: 3, card: 'C-A' },
      { seat: 0, card: 'D-3' },
    ]
    return [
      {
        id: 'rule-follow',
        chapter: 'rules',
        title: { en: 'Rule 1 · Follow suit', hi: 'नियम 1 · वही रंग चलिए' },
        body: {
          en: `${K.P(3).en} leads the Queen of Spades. You have Spades, so you must play one — the King wins it, the 4 does not. Only when you have no card of the led suit may you play something else.`,
          hi: `${K.P(3).hi} ने हुकुम की बेगम चली। आपके पास हुकुम है, इसलिए वही चलना होगा — बादशाह जीतेगा, चौका नहीं। जब वह रंग बिल्कुल न हो, तभी कुछ और चल सकते हैं।`,
        },
        snapshot: K.snap({ ...led('S-Q', 3), ...hands0(h0, { 'S-K': 'green', 'S-4': 'green', 'H-10': 'red', 'D-J': 'red', 'D-3': 'red' }) }, { camera: K.focus([0, 3], 1.05), seats: K.seats({ turn: 0 }) }),
      },
      {
        id: 'rule-cut',
        chapter: 'rules',
        title: { en: 'Rule 2 · Cut hukum: the first void names trump', hi: 'नियम 2 · कट हुकुम: पहली बार रंग न होने पर ट्रंप तय' },
        body: {
          en: 'The first time any player cannot follow suit, the card they play decides the trump for the rest of the round. Here Clubs are led and you have none, so you play the 3 of Diamonds — Diamonds become trump, and that little 3 wins the trick.',
          hi: 'जब पहली बार कोई खिलाड़ी वह रंग नहीं चल पाता, तो उसका चला हुआ पत्ता पूरे दौर का ट्रंप तय कर देता है। यहाँ चिड़ी चली और आपके पास चिड़ी नहीं है, तो आपने ईंट की तिक्की चली — ईंट ट्रंप बन गई, और वही छोटी तिक्की हाथ जीत गई।',
        },
        snapshot: K.snap(trickCards(K, cutEx, { winner: 3 }), { seats: K.seats({ winners: [0, 2] }), facts: [{ label: { en: 'Trump', hi: 'ट्रंप' }, value: { en: '♦ Diamonds', hi: '♦ ईंट' }, tone: 'gold' }] }),
        holdSeconds: 1,
      },
      {
        id: 'rule-win',
        chapter: 'rules',
        title: { en: 'Rule 3 · Who wins a trick', hi: 'नियम 3 · हाथ कौन जीतता है' },
        body: {
          en: 'Once trump is set, the highest trump in a trick wins it. With no trump played, the highest card of the suit that was led wins. The winner leads the next trick.',
          hi: 'ट्रंप तय होने के बाद, हाथ में सबसे बड़ा ट्रंप जीतता है। कोई ट्रंप न चला हो, तो जिस रंग से शुरुआत हुई उसका सबसे बड़ा पत्ता जीतता है। जीतने वाला अगले हाथ की शुरुआत करता है।',
        },
        snapshot: K.snap(trickCards(K, cutEx, { winner: 3 }), { seats: K.seats({ winners: [0, 2] }) }),
      },
      {
        id: 'rule-result',
        chapter: 'rules',
        title: { en: 'Rule 4 · Winning the round', hi: 'नियम 4 · दौर कैसे जीतें' },
        body: {
          en: 'At the end, count the tens each team captured. Three or four tens wins. Two each? Then the team with 7 or more tricks wins. Capturing all four tens is called a Mendikot, and winning all 13 tricks is a whitewash — the best results of all.',
          hi: 'आखिर में गिनिए कि किस टीम ने कितने दहले जीते। तीन या चार दहले जीतने वाली टीम जीतती है। दो-दो? तो जिस टीम के 7 या ज़्यादा हाथ हों, वह जीतती है। चारों दहले जीतना “मेंडीकोट” कहलाता है, और सारे 13 हाथ जीतना “वाइटवॉश” — सबसे शानदार जीत।',
        },
        result: { en: 'You know the rules. Now watch a full round at your table.', hi: 'अब आप नियम जानते हैं। चलिए, आपकी मेज़ पर एक पूरा दौर देखते हैं।' },
        snapshot: K.snap(Object.fromEntries(tens.map((c, i) => [c, { ...row(tens, [0, 0, 0.3], { spacing: 0.95 })[c], faceUp: true, highlight: (i < 3 ? 'green' : 'red') as Highlight }])), { camera: K.cam.close }),
      },
    ]
  }

  // ------------------------------------------------------------------ gameplay
  function gameplay(): TutorialStep[] {
    const steps: TutorialStep[] = []
    const piles: CardCode[][] = K.H({})
    let before = G.dealt
    G.tricks.forEach((t) => {
      steps.push(trickStep(t, before, piles.map((x) => [...x])))
      piles[t.winner].push(...t.plays.map((p) => p.card))
      before = t.handsAfter
    })
    return steps
  }

  function trickStep(t: MTrick, before: CardCode[][], piles: CardCode[][]): TutorialStep {
    const lead = K.who(t.leader)
    const w = K.who(t.winner)
    const wi = t.plays.findIndex((p) => p.seat === t.winner)
    const cardsNow: Record<string, CardState> = { ...hands(t.handsAfter) }
    piles.forEach((cs, s) => Object.assign(cardsNow, wonPile(K, s, cs)))
    const tc = trickCards(K, t.plays, { winner: wi, startDelay: 0.2 })
    t.plays.forEach((p) => {
      tc[p.card] = { ...tc[p.card], via: [{ pos: K.slotPos(before[p.seat], p.seat, p.card), faceUp: true, duration: 0.25, wait: tc[p.card].delay ?? 0 }], delay: 0, highlight: isTen(p.card) ? 'red' : tc[p.card].highlight }
    })
    tc[t.plays[wi].card].highlight = 'gold'
    Object.assign(cardsNow, tc)
    const card = cardName(t.plays[wi].card)
    const ours = team(t.winner) === 0
    const parts: L[] = [{ en: `${lead.sub.en} ${lead.v('leads', 'lead')} the ${cardName(t.plays[0].card).en}.`, hi: `${lead.ne.hi} ${cardObl(t.plays[0].card).hi} से शुरुआत की।` }]
    if (t.setTrump) {
      const s = K.who(t.setTrump.seat)
      const su = SUIT_NAME[suitOf(t.setTrump.card)]
      parts.push({
        en: `${s.sub.en} ${s.v('has', 'have')} no ${SUIT_NAME[suitOf(t.plays[0].card)].en} and ${s.v('plays', 'play')} the ${cardName(t.setTrump.card).en} — so ${su.en} are trump from now on!`,
        hi: `${s.pos.hi} पास ${SUIT_NAME[suitOf(t.plays[0].card)].hi} नहीं था, तो ${s.ne.hi} ${cardName(t.setTrump.card).hi} चला — अब से ${su.hi} ट्रंप है!`,
      })
    }
    parts.push({ en: `The ${card.en} wins the trick for ${ours ? 'your team' : `${K.P(1).en}’s team`}.`, hi: `${cardObl(t.plays[wi].card).hi} ने हाथ ${ours ? 'आपकी टीम' : `${K.P(1).hi} की टीम`} को जिताया।` })
    if (t.tens.length) {
      const names = t.tens.map((c) => cardName(c))
      parts.push({
        en: `${names.map((x) => `The ${x.en}`).join(' and ')} ${t.tens.length > 1 ? 'were' : 'was'} in it — ${ours ? 'captured by your team!' : 'captured by the other team.'}`,
        hi: `इसमें ${names.map((x) => x.hi).join(' और ')} ${t.tens.length > 1 ? 'थे' : 'था'} — ${ours ? 'आपकी टीम ने जीत लिया!' : 'दूसरी टीम ले गई।'}`,
      })
    }
    return {
      id: `play-trick-${t.number}`,
      chapter: 'gameplay',
      title: { en: `Trick ${t.number} · ${w.sub.en} ${w.v('wins', 'win')}`, hi: `हाथ ${t.number} · ${w.sub.hi} जीते` },
      body: { en: parts.map((p) => p.en).join(' '), hi: parts.map((p) => p.hi).join(' ') },
      result: t.number < 13 ? { en: `${w.sub.en} ${w.v('leads', 'lead')} next.`, hi: `अगली शुरुआत ${w.sub.hi} करेंगे।` } : undefined,
      snapshot: K.snap(cardsNow, { seats: K.seats({ turn: t.winner, badges: teamBadges }), facts: facts(t) }),
    }
  }

  // ------------------------------------------------------------------ winning
  function winning(): TutorialStep[] {
    const last = G.tricks[12]
    const piles: Record<string, CardState> = {}
    const won: CardCode[][] = K.H({})
    G.tricks.forEach((t) => won[t.winner].push(...t.plays.map((p) => p.card)))
    won.forEach((cs, s) => Object.assign(piles, wonPile(K, s, cs)))
    const winTeam = teamName[G.winner]
    const how: Record<string, L> = {
      whitewash: { en: 'all 13 tricks — a whitewash!', hi: 'सारे 13 हाथ — वाइटवॉश!' },
      mendikot: { en: 'all four tens — a Mendikot!', hi: 'चारों दहले — मेंडीकोट!' },
      tens: { en: `${G.tens[G.winner]} of the 4 tens.`, hi: `4 में से ${G.tens[G.winner]} दहले।` },
      tricks: { en: `two tens each, but ${G.won[G.winner]} tricks.`, hi: `दो-दो दहले, लेकिन ${G.won[G.winner]} हाथ।` },
    }
    const tenCards: Record<string, CardState> = {}
    const ours = G.tricks.flatMap((t) => (team(t.winner) === 0 ? t.tens : []))
    tens.forEach((c, i) => {
      tenCards[c] = { pos: [-1.5 + i, 0, 0.3], yaw: 0, faceUp: true, highlight: ours.includes(c) ? 'green' : 'red', label: ours.includes(c) ? { en: 'Team A', hi: 'टीम A' } : { en: 'Team B', hi: 'टीम B' }, labelTone: ours.includes(c) ? 'green' : 'red', delay: i * 0.15, arc: 0.6 }
    })
    return [
      {
        id: 'win-count',
        chapter: 'winning',
        title: { en: 'Count the tens', hi: 'दहले गिनिए' },
        body: {
          en: `All 13 tricks are done. Each team turns over its tricks and finds its tens: Team A has ${G.tens[0]}, Team B has ${G.tens[1]}. Team A won ${G.won[0]} tricks, Team B won ${G.won[1]}.`,
          hi: `सारे 13 हाथ हो गए। हर टीम अपने हाथ पलटकर दहले ढूँढती है: टीम A के पास ${G.tens[0]}, टीम B के पास ${G.tens[1]}। टीम A ने ${G.won[0]} हाथ जीते, टीम B ने ${G.won[1]}।`,
        },
        snapshot: K.snap({ ...piles, ...tenCards }, { seats: K.seats({ badges: teamBadges }), facts: facts(last) }),
      },
      {
        id: 'win-result',
        chapter: 'winning',
        title: { en: `${winTeam.en} win!`, hi: `${winTeam.hi} जीते!` },
        body: {
          en: `${winTeam.en} win the round with ${how[G.result].en} In a longer game, the losing team deals next, and teams keep count of rounds won; a Mendikot or whitewash counts extra.`,
          hi: `${winTeam.hi} ने दौर जीता — ${how[G.result].hi} लंबे खेल में हारने वाली टीम अगली बार पत्ते बाँटती है, और टीमें जीते हुए दौर गिनती रहती हैं; मेंडीकोट या वाइटवॉश की गिनती ज़्यादा होती है।`,
        },
        snapshot: K.snap(tenCards, { camera: K.cam.close, seats: K.seats({ winners: G.winner === 0 ? [0, 2] : [1, 3] }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ strategy
  function strategy(): TutorialStep[] {
    const tips: { title: L; body: L; cards: CardCode[] }[] = [
      {
        title: { en: 'Tip · Feed tens to your partner', hi: 'सुझाव · दहले साथी को दीजिए' },
        body: {
          en: `When ${partner.name.en} is sure to win a trick and you cannot follow suit, throw a ten onto it. That ten is now safe for your team.`,
          hi: `जब ${partner.name.hi} का हाथ जीतना पक्का हो और आपके पास वह रंग न हो, तो उस पर दहला डाल दीजिए। अब वह दहला आपकी टीम का पक्का है।`,
        },
        cards: ['D-10', 'D-A'],
      },
      {
        title: { en: 'Tip · Choose trump wisely', hi: 'सुझाव · ट्रंप सोच-समझकर बनाइए' },
        body: {
          en: 'When you are the first to run out of a suit, you pick the trump. Play from the suit you hold most of — a long trump suit wins many tricks later.',
          hi: 'जब सबसे पहले आपके पास कोई रंग खत्म हो, तो ट्रंप आप चुनते हैं। उस रंग का पत्ता चलिए जो आपके पास सबसे ज़्यादा है — लंबा ट्रंप बाद में कई हाथ जिताता है।',
        },
        cards: ['S-9', 'S-7', 'S-5', 'S-3'],
      },
      {
        title: { en: 'Tip · Keep your tens hidden', hi: 'सुझाव · दहले छुपाकर रखिए' },
        body: {
          en: 'Do not lead a ten unless the Ace of that suit is already gone or held by your partner. Watch which Aces and Kings have been played.',
          hi: 'जब तक उस रंग का इक्का निकल न चुका हो या आपके साथी के पास न हो, दहले से शुरुआत मत कीजिए। देखते रहिए कि कौन-से इक्के और बादशाह चल चुके हैं।',
        },
        cards: ['C-10', 'C-A', 'C-K'],
      },
    ]
    return tips.map((tp, i) => {
      const r = row(tp.cards, [0, 0, 0.4], { spacing: 0.85 })
      tp.cards.forEach((c, k) => (r[c] = { ...r[c], faceUp: true, delay: k * 0.1, arc: 0.4, highlight: c.endsWith('-10') ? 'gold' : undefined }))
      return { id: `tip-${i}`, chapter: 'strategy' as const, title: tp.title, body: tp.body, snapshot: K.snap(r, { camera: K.cam.close, seats: K.seats({ badges: teamBadges }) }) }
    })
  }
}
