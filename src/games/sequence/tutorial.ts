/** Sequence lesson: the board, the Jacks, and a full game at the learner's table. */
import type { L } from '../../i18n/types'
import type { CardCast, CardState, Highlight, ObjectCast, ObjectState, TutorialDefinition, TutorialStep, Vec3 } from '../../engine/types'
import { TABLE_Y, row, stack, stagger } from '../../engine/layout'
import { boardCell } from '../../engine/board'
import type { TableConfig } from '../../engine/table'
import { createKit, namesList, range, tidyHindi } from '../shared/kit'
import { cardName, createDeck, type CardCode } from '../shared/standard'
import { BOARD, faceOf, isOneEyed, isTwoEyed, sequencesToWin, simulate, teamCount, teamOf, type SGame, type STurn } from './rules'
import { quiz } from './quiz'

const ORIGIN: Vec3 = [0, TABLE_Y, 0]
const SCALE = 0.85
const DRAW_AT: Vec3 = [-2.6, 0, -1.2]
const DISC_AT: Vec3 = [2.6, 0, -1.2]
const TEAM_COLOR = ['#2f6fdb', '#2f9e4f', '#e0393e']
const TEAM_NAME: L[] = [
  { en: 'Blue', hi: 'नीली' },
  { en: 'Green', hi: 'हरी' },
  { en: 'Red', hi: 'लाल' },
]

const cell = (i: number) => boardCell(ORIGIN, i, SCALE)

function demo(n: number): SGame {
  let fallback: SGame | null = null
  for (let seed = 1; seed < 300; seed++) {
    const g = simulate(n, seed)
    if (g.winner < 0) continue
    const jacks = g.turns.some((t) => t.kind === 'remove') && g.turns.some((t) => t.kind === 'wild')
    if (jacks && g.winner === teamOf(n, 0) && g.turns.length <= 120) return g
    if (jacks) fallback ??= g
  }
  return fallback ?? simulate(n, 1)
}

export function buildSequence(table: TableConfig): TutorialDefinition {
  const n = table.names.length
  const K = createKit(table, { size: 8 })
  const G = demo(n)
  const teams = teamCount(n)
  const need = sequencesToWin(n)
  const ids = createDeck().flatMap((c) => [`${c}#a`, `${c}#b`])
  const cast: CardCast[] = ids.map((id) => ({
    id,
    face: faceOf(id),
    name: cardName(faceOf(id)),
    role: isTwoEyed(faceOf(id))
      ? { en: 'Two-eyed Jack: wild — place a chip on any empty space.', hi: 'दो आँखों वाला गुलाम: वाइल्ड — किसी भी खाली जगह चिप रखिए।' }
      : isOneEyed(faceOf(id))
        ? { en: 'One-eyed Jack: remove an opponent’s chip.', hi: 'एक आँख वाला गुलाम: विरोधी की एक चिप हटाइए।' }
        : undefined,
  }))
  const objects: ObjectCast[] = [{ id: 'board', kind: 'board', data: BOARD }, ...range(100).map((i) => ({ id: `t-${i}`, kind: 'token' as const }))]
  const teamOfSeat = (s: number) => teamOf(n, s)
  const teamLabel = (t: number): L =>
    n === 4
      ? { en: `${TEAM_NAME[t].en} team`, hi: `${TEAM_NAME[t].hi} टीम` }
      : { en: `${TEAM_NAME[t].en} chips`, hi: `${TEAM_NAME[t].hi} चिप्स` }
  const badges = Object.fromEntries(range(n).map((s) => [s, teamLabel(teamOfSeat(s))]))

  const board = (chips: number[], hl: Record<number, Highlight> = {}, fresh?: number): Record<string, ObjectState> => {
    const out: Record<string, ObjectState> = { board: { pos: ORIGIN, scale: SCALE } }
    range(100).forEach((i) => {
      const t = chips[i]
      out[`t-${i}`] =
        t >= 0
          ? { pos: cell(i), color: TEAM_COLOR[t], highlight: hl[i], arc: i === fresh ? 0.6 : 0, delay: i === fresh ? 0.5 : 0, scale: SCALE }
          : { pos: [cell(i)[0], cell(i)[1] + 0.6, cell(i)[2]], hidden: true, scale: SCALE }
    })
    return out
  }
  const ring = (cells: number[], tone: Highlight = 'gold'): Record<number, Highlight> => Object.fromEntries(cells.map((c) => [c, tone]))
  const emptyChips = Array(100).fill(-1)
  const piles = (drawIds: string[], discard: string[]): Record<string, CardState> => {
    const out = stack(drawIds, DRAW_AT, { gap: 0.003 })
    discard.forEach((id, i) => (out[id] = { pos: [DISC_AT[0], TABLE_Y + i * 0.003, DISC_AT[2]], yaw: (i % 5) * 0.06 - 0.12, faceUp: true }))
    return out
  }
  /** Example chips for rule pictures. */
  const sample = (pairs: [number, number][]) => {
    const c = [...emptyChips]
    pairs.forEach(([i, t]) => (c[i] = t))
    return c
  }

  const steps: TutorialStep[] = [...intro(), ...cards(), ...setup(), ...rules(), ...gameplay(), ...winning(), ...strategy()]
  steps.push({
    id: 'quiz',
    chapter: 'quiz',
    title: { en: 'Knowledge check', hi: 'ज्ञान की परख' },
    body: {
      en: 'A few quick questions about the board, the Jacks and sequences. Pick an answer to see why it is right or wrong.',
      hi: 'बोर्ड, गुलामों और सीक्वेंस पर कुछ छोटे सवाल। जवाब चुनिए और जानिए कि वह सही है या गलत — और क्यों।',
    },
    snapshot: K.snap({}, { camera: K.cam.top, objects: board(emptyChips), seats: K.seats({ badges }) }),
  })

  return {
    gameId: 'sequence',
    seatCount: n,
    table: { surface: 'felt', felt: '#1b2f45', rim: '#2a1d16', ...K.geo.theme },
    cards: cast,
    objects,
    steps: tidyHindi(steps),
    quiz,
  }

  // ------------------------------------------------------------------ intro
  function intro(): TutorialStep[] {
    const line = [33, 34, 35, 36, 37]
    return [
      {
        id: 'intro-welcome',
        chapter: 'intro',
        title: { en: 'Welcome to Sequence', hi: 'सीक्वेंस में आपका स्वागत है' },
        body: {
          en: 'Sequence mixes cards and a board. Every card in your hand is a space on the board: play the card and claim the space with a chip. Get five chips in a row and you have a sequence.',
          hi: 'सीक्वेंस में ताश और बोर्ड दोनों हैं। आपके हाथ का हर पत्ता बोर्ड पर एक खाना है: पत्ता चलिए और उस खाने पर अपनी चिप रख दीजिए। एक लाइन में पाँच चिप्स हो गईं, तो सीक्वेंस बन गया।',
        },
        snapshot: K.snap({}, { camera: K.cam.low, objects: board(emptyChips), seats: K.seats() }),
      },
      {
        id: 'intro-objective',
        chapter: 'intro',
        title: { en: 'The objective', hi: 'खेल का लक्ष्य' },
        body: {
          en: `A sequence is five of your chips in a straight line — across, down or diagonally. At your table, the first ${n === 3 ? 'player' : n === 4 ? 'team' : 'player'} to make ${need === 2 ? 'two sequences' : 'one sequence'} wins.`,
          hi: `सीक्वेंस यानी आपकी पाँच चिप्स एक सीधी लाइन में — आड़ी, खड़ी या तिरछी। आपकी मेज़ पर जो ${n === 4 ? 'टीम' : 'खिलाड़ी'} सबसे पहले ${need === 2 ? 'दो सीक्वेंस' : 'एक सीक्वेंस'} बनाए, वही जीतता है।`,
        },
        snapshot: K.snap({}, { camera: K.cam.top, objects: board(sample(line.map((c) => [c, 0])), ring(line, 'green')) }),
      },
      {
        id: 'intro-players',
        chapter: 'intro',
        title: { en: n === 4 ? 'Teams' : 'Players and chips', hi: n === 4 ? 'टीमें' : 'खिलाड़ी और चिप्स' },
        body:
          n === 4
            ? {
                en: `With four players you play in two teams, partners sitting opposite: you and ${K.P(2).en} (blue) against ${K.P(1).en} and ${K.P(3).en} (green). Partners share chips — any blue chip counts for both of you. You may not tell your partner what you hold.`,
                hi: `चार खिलाड़ी हों तो दो टीमें बनती हैं, साथी आमने-सामने: आप और ${K.P(2).hi} (नीली) बनाम ${K.P(1).hi} और ${K.P(3).hi} (हरी)। साथियों की चिप्स साझा होती हैं — हर नीली चिप आप दोनों की है। अपने साथी को अपने पत्ते बताना मना है।`,
              }
            : {
                en: `Sequence is played by 2 to 12 players; this lesson covers ${n}: ${namesList(K.ps.map((p) => p.subLower)).en}. Everyone has their own colour of chips. Play goes clockwise, starting with you.`,
                hi: `सीक्वेंस 2 से 12 खिलाड़ी खेल सकते हैं; यह पाठ ${n} खिलाड़ियों का है: ${namesList(K.ps.map((p) => p.subLower)).hi}। हर किसी की चिप्स का अपना रंग है। खेल घड़ी की दिशा में आपसे शुरू होता है।`,
              },
        snapshot: K.snap({}, { objects: board(emptyChips), seats: K.seats({ badges }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ cards
  function cards(): TutorialStep[] {
    const face: CardCode = BOARD[11] as CardCode
    const both = BOARD.map((b, i) => (b === face ? i : -1)).filter((i) => i >= 0)
    const twin = `${face}#a`
    const jacks = ['D-J#a', 'C-J#a', 'S-J#a', 'H-J#a']
    const jr = row(jacks, [0, 0, 2.2], { spacing: 0.9 })
    jacks.forEach((id, i) => (jr[id] = { ...jr[id], faceUp: true, delay: i * 0.12, arc: 0.4, highlight: i < 2 ? 'green' : 'red', label: i === 0 ? { en: 'Two eyes: wild', hi: 'दो आँखें: वाइल्ड' } : i === 2 ? { en: 'One eye: remove', hi: 'एक आँख: हटाओ' } : undefined, labelTone: i < 2 ? 'green' : 'red' }))
    return [
      {
        id: 'cards-board',
        chapter: 'cards',
        title: { en: 'Every card appears twice', hi: 'हर पत्ता दो बार' },
        body: fmtCard(
          {
            en: 'The game uses two ordinary decks (104 cards). Every card except the Jacks is printed twice on the board — so the {c} gives you a choice of two spaces. The four corners are free spaces that count for everyone.',
            hi: 'खेल में दो आम गड्डियाँ (104 पत्ते) लगती हैं। गुलामों को छोड़कर हर पत्ता बोर्ड पर दो बार छपा है — इसलिए {c} से आपके पास दो खानों का विकल्प होता है। चारों कोने “फ़्री” खाने हैं, जो सबके लिए गिने जाते हैं।',
          },
          face,
        ),
        snapshot: K.snap({ [twin]: { pos: [0, TABLE_Y, 2.2], yaw: 0, faceUp: true, highlight: 'gold', arc: 0.5 } }, {
          camera: K.cam.top,
          objects: board(sample([...both.map((c) => [c, 0] as [number, number])]), { ...ring(both), 0: 'green', 9: 'green', 90: 'green', 99: 'green' }),
        }),
      },
      {
        id: 'cards-jacks',
        chapter: 'cards',
        title: { en: 'The Jacks are special', hi: 'गुलाम खास हैं' },
        body: {
          en: 'Jacks are not on the board. The two-eyed Jacks (Diamonds and Clubs) are wild: put a chip on any empty space. The one-eyed Jacks (Spades and Hearts) remove one opponent chip from the board.',
          hi: 'गुलाम बोर्ड पर नहीं हैं। दो आँखों वाले गुलाम (ईंट और चिड़ी) वाइल्ड हैं: किसी भी खाली खाने पर चिप रखिए। एक आँख वाले गुलाम (हुकुम और पान) बोर्ड से विरोधी की एक चिप हटा देते हैं।',
        },
        interaction: { flip: true },
        snapshot: K.snap(jr, { camera: { pos: [0, 4.2, 6.2], target: [0, 0, 1.6] }, objects: board(emptyChips) }),
      },
    ]
  }

  // ------------------------------------------------------------------ setup
  function setup(): TutorialStep[] {
    const piles0: Record<string, CardState> = {}
    G.dealt.forEach((h, p) => Object.assign(piles0, stack(h, K.spot(p, 0.15), { yaw: K.FR(p).yaw, gap: 0.006 })))
    const order = range(G.dealt[0].length).flatMap((r) => range(n).map((p) => G.dealt[p][r]))
    return [
      {
        id: 'setup-deal',
        chapter: 'setup',
        title: { en: `Deal ${G.dealt[0].length} cards each`, hi: `हर किसी को ${G.dealt[0].length} पत्ते` },
        body: {
          en: `Shuffle both decks together. With ${n} players everyone gets ${G.dealt[0].length} cards. The rest form the draw pile beside the board.`,
          hi: `दोनों गड्डियाँ मिलाकर फेंटिए। ${n} खिलाड़ी हों तो हर किसी को ${G.dealt[0].length} पत्ते मिलते हैं। बाकी पत्ते बोर्ड के पास खींचने का ढेर बनते हैं।`,
        },
        snapshot: K.snap({ ...piles(G.drawStart, []), ...stagger(piles0, order, 0.06, { arc: 0.5, duration: 0.4 }) }, { objects: board(emptyChips), seats: K.seats({ badges }) }),
        holdSeconds: 1,
      },
      {
        id: 'setup-hands',
        chapter: 'setup',
        title: { en: 'Pick up your cards', hi: 'अपने पत्ते उठाइए' },
        body: {
          en: 'Everyone picks up their hand. In a real game your cards are secret; here all hands are shown face up so you can follow every decision.',
          hi: 'सब अपने पत्ते उठा लेते हैं। असली खेल में आपके पत्ते छिपे रहते हैं; यहाँ सारे हाथ सीधे दिखाए गए हैं ताकि आप हर फ़ैसला समझ सकें।',
        },
        snapshot: K.snap({ ...piles(G.drawStart, []), ...K.hands(G.dealt) }, { objects: board(emptyChips), seats: K.seats({ badges, turn: 0 }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ rules
  function rules(): TutorialStep[] {
    const f = BOARD[45] as CardCode
    const spots = BOARD.map((b, i) => (b === f ? i : -1)).filter((i) => i >= 0)
    const diag = [11, 22, 33, 44, 55]
    const corner = [0, 1, 2, 3, 4]
    const opp = [61, 62, 63, 64]
    return [
      {
        id: 'rule-turn',
        chapter: 'rules',
        title: { en: 'Rule 1 · Play, place, draw', hi: 'नियम 1 · चलिए, रखिए, खींचिए' },
        body: fmtCard(
          {
            en: 'On your turn, play one card face up on the discard pile and put a chip on one of its two spaces — here the {c}. Then draw a card. Forgetting to draw before the next player draws means you lose that card!',
            hi: 'अपनी बारी में एक पत्ता सीधा फेंके गए ढेर पर रखिए और उसके दो खानों में से किसी एक पर चिप रखिए — यहाँ {c}। फिर एक पत्ता खींचिए। अगर अगला खिलाड़ी खींचने से पहले आप भूल गए, तो वह पत्ता गया!',
          },
          f,
        ),
        snapshot: K.snap({ [`${f}#a`]: { pos: [DISC_AT[0], TABLE_Y, DISC_AT[2]], yaw: 0, faceUp: true, highlight: 'gold', arc: 0.6 } }, {
          camera: K.cam.top,
          objects: board(sample([[spots[0], 0]]), ring(spots), spots[0]),
        }),
      },
      {
        id: 'rule-sequence',
        chapter: 'rules',
        title: { en: 'Rule 2 · Five in a row', hi: 'नियम 2 · लाइन में पाँच' },
        body: {
          en: 'Five chips of your colour in a straight line make a sequence — across, down or diagonal. A free corner counts as one of your five. Chips in a finished sequence are locked and can never be removed.',
          hi: 'आपके रंग की पाँच चिप्स एक सीधी लाइन में सीक्वेंस बनाती हैं — आड़ी, खड़ी या तिरछी। फ़्री कोना आपकी पाँच में से एक गिना जाता है। पूरे हुए सीक्वेंस की चिप्स पक्की हो जाती हैं और कभी हटाई नहीं जा सकतीं।',
        },
        snapshot: K.snap({}, { camera: K.cam.top, objects: board(sample([...diag.map((c) => [c, 0] as [number, number]), ...corner.slice(1).map((c) => [c, 1] as [number, number])]), { ...ring(diag, 'green'), ...ring(corner, 'gold') }) }),
      },
      {
        id: 'rule-jacks',
        chapter: 'rules',
        title: { en: 'Rule 3 · Using the Jacks', hi: 'नियम 3 · गुलामों का इस्तेमाल' },
        body: {
          en: 'A one-eyed Jack removes one opponent chip that is not part of a finished sequence — perfect for breaking up four in a row. You cannot place a chip with it on the same turn. A two-eyed Jack fills any empty space, even to complete your own line.',
          hi: 'एक आँख वाला गुलाम विरोधी की ऐसी एक चिप हटाता है जो किसी पूरे सीक्वेंस का हिस्सा न हो — चार लगातार चिप्स तोड़ने के लिए बढ़िया। उसी बारी में उससे चिप नहीं रख सकते। दो आँखों वाला गुलाम कोई भी खाली खाना भरता है, अपनी लाइन पूरी करने के लिए भी।',
        },
        snapshot: K.snap({ 'S-J#a': { pos: [DISC_AT[0], TABLE_Y, DISC_AT[2]], yaw: 0, faceUp: true, highlight: 'red', arc: 0.6 } }, {
          camera: K.cam.top,
          objects: board(sample(opp.map((c) => [c, 1] as [number, number])), { ...ring(opp, 'red'), 62: 'gold' }),
        }),
      },
      {
        id: 'rule-dead',
        chapter: 'rules',
        title: { en: 'Rule 4 · Dead cards', hi: 'नियम 4 · बेकार पत्ते' },
        body: {
          en: 'If both spaces for a card in your hand are already covered, the card is dead. Once per turn you may place it on the discard pile, say so, and draw a replacement before you play.',
          hi: 'अगर आपके किसी पत्ते के दोनों खाने पहले से भरे हैं, तो वह पत्ता बेकार है। हर बारी में एक बार आप उसे फेंके गए ढेर पर रखकर, बताकर, चलने से पहले उसकी जगह नया पत्ता खींच सकते हैं।',
        },
        result: { en: 'You know the rules. Now watch a full game at your table.', hi: 'अब आप नियम जानते हैं। चलिए, आपकी मेज़ पर एक पूरा खेल देखते हैं।' },
        snapshot: K.snap({ [`${f}#b`]: { pos: [DISC_AT[0], TABLE_Y, DISC_AT[2]], yaw: 0, faceUp: true, highlight: 'red', arc: 0.6 } }, {
          camera: K.cam.top,
          objects: board(sample([[spots[0], 1], [spots[1], 2 % teams]]), ring(spots, 'red')),
        }),
      },
    ]
  }

  // ------------------------------------------------------------------ gameplay
  function gameplay(): TutorialStep[] {
    const T = G.turns
    const shown = new Set<number>()
    range(Math.min(6, T.length)).forEach((i) => shown.add(i))
    T.forEach((t, i) => (t.made.length || t.kind !== 'place' || t.dead.length) && shown.add(i))
    range(2).forEach((k) => T.length - 1 - k >= 0 && shown.add(T.length - 1 - k))
    const order = [...shown].sort((a, b) => a - b)
    const steps: TutorialStep[] = []
    let prev = -1
    for (const i of order) {
      if (i > prev + 1) steps.push(skip(T[i - 1], i - prev - 1))
      steps.push(turn(T[i], i))
      prev = i
    }
    return steps
  }

  function seqHl(t: STurn): Record<number, Highlight> {
    return Object.fromEntries(t.sequencesAfter.flatMap((s) => s.cells.filter((c) => t.chipsAfter[c] >= 0).map((c) => [c, 'green' as Highlight])))
  }

  function counts(t: STurn) {
    return range(teams).map((tm) => ({ label: teamLabel(tm), value: { en: `${t.sequencesAfter.filter((s) => s.team === tm).length} of ${need}`, hi: `${need} में से ${t.sequencesAfter.filter((s) => s.team === tm).length}` } }))
  }

  function skip(t: STurn, k: number): TutorialStep {
    return {
      id: `play-skip-${t.number}`,
      chapter: 'gameplay',
      title: { en: `${k} turns later…`, hi: `${k} चालों बाद…` },
      body: {
        en: `We skip ahead ${k} turns. Look how the board has filled up: everyone builds their own lines while blocking the others.`,
        hi: `हम ${k} चालें आगे बढ़ जाते हैं। देखिए बोर्ड कैसे भर गया है: हर कोई अपनी लाइनें बनाते हुए दूसरों को रोक रहा है।`,
      },
      snapshot: K.snap({ ...piles(t.drawAfter, t.discardAfter), ...K.hands(t.handsAfter) }, {
        camera: K.cam.overview,
        objects: board(t.chipsAfter, seqHl(t)),
        seats: K.seats({ badges }),
        facts: counts(t),
      }),
    }
  }

  function turn(t: STurn, i: number): TutorialStep {
    const p = K.who(t.player)
    const before = i === 0 ? G.dealt : G.turns[i - 1].handsAfter
    const f = faceOf(t.card) as CardCode
    const cards: Record<string, CardState> = { ...piles(t.drawAfter, t.discardAfter), ...K.hands(t.handsAfter) }
    const handBefore = before[t.player].includes(t.card) ? before[t.player] : [...before[t.player], t.card]
    cards[t.card] = { ...cards[t.card], highlight: 'gold', via: [{ pos: K.slotPos(handBefore, t.player, t.card, 0.4), faceUp: true, duration: 0.3, wait: 0.1 }] }
    const parts: L[] = []
    t.dead.forEach((d) => parts.push({ en: `${p.sub.en} ${p.v('swaps', 'swap')} a dead card (${cardName(faceOf(d) as CardCode).en}) for a new one.`, hi: `${p.ne.hi} एक बेकार पत्ता (${cardName(faceOf(d) as CardCode).hi}) बदलकर नया लिया।` }))
    if (t.kind === 'place') parts.push({ en: `${p.sub.en} ${p.v('plays', 'play')} the ${cardName(f).en} and ${p.v('claims', 'claim')} its space.`, hi: `${p.ne.hi} ${cardName(f).hi} चला और उसके खाने पर चिप रख दी।` })
    if (t.kind === 'wild') parts.push({ en: `${p.sub.en} ${p.v('plays', 'play')} a two-eyed Jack — wild! — and ${p.v('puts', 'put')} a chip exactly where it helps most.`, hi: `${p.ne.hi} दो आँखों वाला गुलाम चला — वाइल्ड! — और चिप ठीक वहाँ रखी जहाँ सबसे ज़्यादा फ़ायदा था।` })
    if (t.kind === 'remove') parts.push({ en: `${p.sub.en} ${p.v('plays', 'play')} a one-eyed Jack and ${p.v('removes', 'remove')} an opponent’s chip to break up their line.`, hi: `${p.ne.hi} एक आँख वाला गुलाम चलकर विरोधी की एक चिप हटा दी, ताकि उसकी लाइन टूट जाए।` })
    if (t.made.length) parts.push({ en: `Five in a row — that is a sequence${t.made.length > 1 ? ' (two at once!)' : ''}!`, hi: `लाइन में पाँच — सीक्वेंस बन गया${t.made.length > 1 ? ' (एक साथ दो!)' : ''}!` })
    if (t.drew) parts.push({ en: `${p.sub.en} ${p.v('draws', 'draw')} a card to end the turn.`, hi: `बारी खत्म करने के लिए ${p.ne.hi} एक पत्ता खींचा।` })
    const prevChips = i === 0 ? emptyChips : G.turns[i - 1].chipsAfter
    const hl = { ...seqHl(t), ...(t.kind === 'remove' ? {} : { [t.cell]: (t.made.length ? 'green' : 'gold') as Highlight }) }
    const objs = board(t.chipsAfter, hl, t.kind === 'remove' ? undefined : t.cell)
    if (t.kind === 'remove') objs[`t-${t.cell}`] = { pos: [cell(t.cell)[0], cell(t.cell)[1] + 0.8, cell(t.cell)[2]], hidden: true, color: TEAM_COLOR[prevChips[t.cell]], delay: 0.5, scale: SCALE }
    const won = G.winner >= 0 && i === G.turns.length - 1
    return {
      id: `play-turn-${t.number}`,
      chapter: 'gameplay',
      title: { en: `Turn ${t.number} · ${p.sub.en}`, hi: `चाल ${t.number} · ${p.sub.hi}` },
      body: { en: parts.map((x) => x.en).join(' '), hi: parts.map((x) => x.hi).join(' ') },
      result: won ? { en: `${teamLabel(G.winner).en} ${need === 2 ? 'have their second sequence' : 'have a sequence'} — game over!`, hi: `${teamLabel(G.winner).hi} का ${need === 2 ? 'दूसरा सीक्वेंस' : 'सीक्वेंस'} पूरा — खेल खत्म!` } : undefined,
      snapshot: K.snap(cards, {
        camera: K.cam.overview,
        objects: objs,
        seats: K.seats({ turn: t.player, badges, winners: won ? range(n).filter((s) => teamOfSeat(s) === G.winner) : undefined }),
        facts: counts(t),
      }),
    }
  }

  // ------------------------------------------------------------------ winning
  function winning(): TutorialStep[] {
    const last = G.turns[G.turns.length - 1]
    const winners = range(n).filter((s) => teamOfSeat(s) === G.winner)
    return [
      {
        id: 'win-how',
        chapter: 'winning',
        title: { en: `${need === 2 ? 'Two sequences' : 'One sequence'} wins`, hi: `${need === 2 ? 'दो सीक्वेंस' : 'एक सीक्वेंस'} से जीत` },
        body: {
          en: `With ${teams} ${n === 4 ? 'teams' : 'players'}, you need ${need === 2 ? 'two sequences' : 'one sequence'} to win${need === 2 ? '. Your two sequences may share one chip, so a line of nine can count as two' : ''}. ${namesList(winners.map((s) => K.who(s).subLower)).en.replace(/^./, (c) => c.toUpperCase())} won this game.`,
          hi: `${teams} ${n === 4 ? 'टीमें' : 'खिलाड़ी'} हों तो जीत के लिए ${need === 2 ? 'दो सीक्वेंस' : 'एक सीक्वेंस'} चाहिए${need === 2 ? '। आपके दो सीक्वेंस एक चिप साझा कर सकते हैं, इसलिए नौ की लाइन दो गिनी जा सकती है' : ''}। यह खेल ${namesList(winners.map((s) => K.who(s).subLower)).hi} ने जीता।`,
        },
        snapshot: K.snap({}, { camera: K.cam.top, objects: board(last.chipsAfter, seqHl(last)), seats: K.seats({ winners, badges }) }),
      },
      {
        id: 'win-bigger',
        chapter: 'winning',
        title: { en: 'Bigger groups', hi: 'बड़े समूह' },
        body: {
          en: 'Up to 12 can play, always split into two or three equal teams with team-mates sitting apart. Two teams need two sequences; three teams need just one.',
          hi: '12 तक खिलाड़ी खेल सकते हैं, हमेशा दो या तीन बराबर टीमों में, और एक टीम के साथी अलग-अलग बैठते हैं। दो टीमें हों तो दो सीक्वेंस चाहिए; तीन हों तो सिर्फ़ एक।',
        },
        snapshot: K.snap({}, { objects: board(last.chipsAfter, seqHl(last)), seats: K.seats({ badges }) }),
      },
    ]
  }

  // ------------------------------------------------------------------ strategy
  function strategy(): TutorialStep[] {
    const centre = [44, 45, 54, 55]
    const four = [70, 71, 72, 73]
    return [
      {
        id: 'tip-0',
        chapter: 'strategy',
        title: { en: 'Tip · Use the corners', hi: 'सुझाव · कोनों का इस्तेमाल' },
        body: {
          en: 'Lines through a free corner need only four chips. Early on, build toward the corners and the centre, where one chip helps many lines.',
          hi: 'फ़्री कोने से गुज़रने वाली लाइन को सिर्फ़ चार चिप्स चाहिए। शुरुआत में कोनों और बीच की ओर बढ़िए, जहाँ एक चिप कई लाइनों में काम आती है।',
        },
        snapshot: K.snap({}, { camera: K.cam.top, objects: board(emptyChips, { 0: 'green', 9: 'green', 90: 'green', 99: 'green', ...ring(centre) }) }),
      },
      {
        id: 'tip-1',
        chapter: 'strategy',
        title: { en: 'Tip · Block four in a row', hi: 'सुझाव · चार लगातार को रोकिए' },
        body: {
          en: 'Whenever an opponent has four in a row with an open end, block it — with a chip on the gap, or a one-eyed Jack if you have one.',
          hi: 'जब भी विरोधी की चार लगातार चिप्स हों और एक सिरा खुला हो, उसे रोकिए — खाली जगह पर चिप रखकर, या एक आँख वाला गुलाम हो तो उससे।',
        },
        snapshot: K.snap({}, { camera: K.cam.top, objects: board(sample([...four.map((c) => [c, 1] as [number, number]), [74, 0]]), { ...ring(four, 'red'), 74: 'gold' }) }),
      },
      {
        id: 'tip-2',
        chapter: 'strategy',
        title: { en: 'Tip · Save your Jacks', hi: 'सुझाव · गुलाम बचाकर रखिए' },
        body: {
          en: 'A two-eyed Jack can finish a sequence anywhere, and a one-eyed Jack can stop one. Do not spend them early on ordinary spaces.',
          hi: 'दो आँखों वाला गुलाम कहीं भी सीक्वेंस पूरा कर सकता है, और एक आँख वाला उसे रोक सकता है। उन्हें शुरुआत में आम खानों पर खर्च मत कीजिए।',
        },
        snapshot: K.snap(Object.fromEntries(['C-J#a', 'H-J#a'].map((id, i) => [id, { pos: [-0.5 + i, TABLE_Y, 2.2] as Vec3, yaw: 0, faceUp: true, highlight: (i ? 'red' : 'green') as Highlight, arc: 0.5 }])), { camera: { pos: [0, 4.2, 6.2], target: [0, 0, 1.6] }, objects: board(emptyChips) }),
      },
    ]
  }
}

function fmtCard(t: L, c: CardCode): L {
  return { en: t.en.replace('{c}', cardName(c).en), hi: t.hi.replace('{c}', cardName(c).hi) }
}

