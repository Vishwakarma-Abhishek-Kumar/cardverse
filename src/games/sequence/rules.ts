/**
 * Sequence-style board game: play a card, put a chip on a matching board space, connect five.
 * The board layout here is CARDVERSE's own (a fixed shuffle), not any published board.
 */
import { createDeck, rankOf, rng, shuffle, suitOf, type CardCode } from '../shared/standard'

export const FREE = 'FREE'
const CORNERS = [0, 9, 90, 99]

/** Two of every non-Jack card on the 96 non-corner spaces, plus four free corners. */
export const BOARD: string[] = (() => {
  const faces = createDeck().filter((c) => rankOf(c) !== 'J')
  const spaces = shuffle([...faces, ...faces], rng(2026))
  const out: string[] = []
  let k = 0
  for (let i = 0; i < 100; i++) out.push(CORNERS.includes(i) ? FREE : spaces[k++])
  return out
})()

export const isTwoEyed = (c: CardCode) => rankOf(c) === 'J' && (suitOf(c) === 'D' || suitOf(c) === 'C')
export const isOneEyed = (c: CardCode) => rankOf(c) === 'J' && (suitOf(c) === 'S' || suitOf(c) === 'H')

/** Every run of five spaces: rows, columns and both diagonals. */
export const LINES: number[][] = (() => {
  const out: number[][] = []
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 10; c++)
      for (const [dr, dc] of dirs) {
        const cells = [0, 1, 2, 3, 4].map((k) => [r + dr * k, c + dc * k])
        if (cells.every(([rr, cc]) => rr >= 0 && rr < 10 && cc >= 0 && cc < 10)) out.push(cells.map(([rr, cc]) => rr * 10 + cc))
      }
  return out
})()

export const faceOf = (id: string) => id.split('#')[0] as CardCode

export const teamOf = (players: number, seat: number) => (players === 4 ? seat % 2 : seat)
export const teamCount = (players: number) => (players === 4 ? 2 : players)
export const sequencesToWin = (players: number) => (teamCount(players) === 2 ? 2 : 1)

export interface STurn {
  number: number
  player: number
  card: string
  kind: 'place' | 'wild' | 'remove'
  cell: number
  /** Dead cards swapped for new ones before playing. */
  dead: string[]
  /** New sequences completed by this move (cell lists). */
  made: number[][]
  /** The card drawn at the end of the turn. */
  drew?: string
  chipsAfter: number[]
  handsAfter: string[][]
  sequencesAfter: { team: number; cells: number[] }[]
  drawAfter: string[]
  discardAfter: string[]
}

export interface SGame {
  players: number
  dealt: string[][]
  drawStart: string[]
  turns: STurn[]
  winner: number
}

export function simulate(players: number, seed: number): SGame {
  const rand = rng(seed)
  const ids = createDeck().flatMap((c) => [`${c}#a`, `${c}#b`])
  let draw = shuffle(ids, rand)
  const n = players
  const handSize = n === 2 ? 7 : 6
  const hands: string[][] = Array.from({ length: n }, () => [])
  for (let r = 0; r < handSize; r++) for (let p = 0; p < n; p++) hands[p].push(draw.shift()!)
  const dealt = hands.map((h) => [...h])
  const drawStart = [...draw]
  const discard: string[] = []
  const chips: number[] = Array(100).fill(-1)
  const sequences: { team: number; cells: number[] }[] = []
  const locked = new Set<number>()
  const turns: STurn[] = []
  const need = sequencesToWin(n)

  const owns = (team: number, cell: number) => CORNERS.includes(cell) || chips[cell] === team
  const empty = (cell: number) => !CORNERS.includes(cell) && chips[cell] === -1
  const takeOne = () => draw.shift()

  /** How good is a chip for `team` at `cell` (as if placed). */
  const value = (team: number, cell: number) => {
    let v = rand() * 0.01
    for (const line of LINES) {
      if (!line.includes(cell)) continue
      const theirs = line.filter((c) => !CORNERS.includes(c) && chips[c] !== -1 && chips[c] !== team).length
      const mine = line.filter((c) => owns(team, c)).length
      if (theirs === 0) v += [1, 3, 9, 40, 400][mine]
      if (mine === 0 && theirs >= 3) v += theirs === 4 ? 300 : 25
    }
    return v
  }
  const threat = (team: number, cell: number) => {
    // Value of removing an opponent chip: how much of their best line it breaks.
    let v = 0
    for (const line of LINES) {
      if (!line.includes(cell)) continue
      const theirs = line.filter((c) => !CORNERS.includes(c) && chips[c] === chips[cell] || CORNERS.includes(c)).length
      const mine = line.filter((c) => !CORNERS.includes(c) && chips[c] === team).length
      if (mine === 0) v += [0, 0, 2, 8, 60, 500][theirs]
    }
    return v
  }

  let current = 0
  let winner = -1
  while (winner < 0 && turns.length < 400 && hands[current].length) {
    const p = current
    const team = teamOf(n, p)
    const dead: string[] = []
    // Swap at most one dead card per turn.
    const deadCard = hands[p].find((id) => {
      const f = faceOf(id)
      return rankOf(f) !== 'J' && !BOARD.some((b, i) => b === f && empty(i))
    })
    if (deadCard) {
      hands[p] = hands[p].filter((x) => x !== deadCard)
      discard.push(deadCard)
      dead.push(deadCard)
      const r = takeOne()
      if (r) hands[p].push(r)
    }
    type Move = { card: string; kind: STurn['kind']; cell: number; score: number }
    const moves: Move[] = []
    for (const id of hands[p]) {
      const f = faceOf(id)
      if (isTwoEyed(f)) {
        for (let i = 0; i < 100; i++) if (empty(i)) moves.push({ card: id, kind: 'wild', cell: i, score: value(team, i) - 60 })
      } else if (isOneEyed(f)) {
        for (let i = 0; i < 100; i++)
          if (!CORNERS.includes(i) && chips[i] !== -1 && chips[i] !== team && !locked.has(i)) moves.push({ card: id, kind: 'remove', cell: i, score: threat(team, i) - 70 })
      } else {
        BOARD.forEach((b, i) => b === f && empty(i) && moves.push({ card: id, kind: 'place', cell: i, score: value(team, i) }))
      }
    }
    if (!moves.length) break
    const m = moves.sort((a, b) => b.score - a.score)[0]
    hands[p] = hands[p].filter((x) => x !== m.card)
    discard.push(m.card)
    const made: number[][] = []
    if (m.kind === 'remove') chips[m.cell] = -1
    else {
      chips[m.cell] = team
      for (const line of LINES) {
        if (!line.includes(m.cell) || !line.every((c) => owns(team, c))) continue
        // A new sequence may share at most one space with each of the team's earlier ones.
        const ok = [...sequences, ...made.map((cells) => ({ team, cells }))]
          .filter((s) => s.team === team)
          .every((s) => s.cells.filter((c) => line.includes(c)).length <= 1)
        if (ok) {
          made.push(line)
          line.forEach((c) => locked.add(c))
        }
      }
      made.forEach((cells) => sequences.push({ team, cells }))
    }
    const drew = takeOne()
    if (drew) hands[p].push(drew)
    if (sequences.filter((s) => s.team === team).length >= need) winner = team
    turns.push({
      number: turns.length + 1,
      player: p,
      card: m.card,
      kind: m.kind,
      cell: m.cell,
      dead,
      made,
      drew,
      chipsAfter: [...chips],
      handsAfter: hands.map((h) => [...h]),
      sequencesAfter: sequences.map((s) => ({ team: s.team, cells: [...s.cells] })),
      drawAfter: [...draw],
      discardAfter: [...discard],
    })
    current = (current + 1) % n
    if (!draw.length && hands.every((h) => !h.length)) break
  }
  return { players: n, dealt, drawStart, turns, winner }
}
