/**
 * The tutorial engine's data model.
 *
 * A tutorial is a list of steps. Every step carries a complete, absolute Snapshot of the
 * table (where every card and object is, which way it faces, what is highlighted, where the
 * camera looks). The renderer animates from whatever is on screen to the snapshot, so steps
 * can be visited in any order: forward, backward, replayed or jumped to.
 *
 * Game rules never touch this file's consumers directly: each game has pure rules code that
 * produces game states, and a tutorial builder that turns those states into snapshots.
 */
import type { L } from '../i18n/types'

export type Vec3 = [number, number, number]

export type Highlight = 'gold' | 'green' | 'red' | 'blue' | 'suspect' | 'danger'
export type Tone = 'gold' | 'green' | 'red' | 'neutral'

export interface Pose {
  pos: Vec3
  /** Rotation around the vertical axis, radians. 0 = card top points to -Z (away from the south seat). */
  yaw: number
  /** Lift the card's top edge off the table (radians). 0 = flat. ~1.2 = standing, facing +Z of its yaw frame. */
  tilt?: number
  /** true = the card's face (front texture) is visible from above. */
  faceUp: boolean
  scale?: number
}

export interface Waypoint extends Partial<Omit<Pose, 'pos'>> {
  pos: Vec3
  /** Seconds to travel to this waypoint. */
  duration?: number
  /** Seconds to wait after arriving. */
  wait?: number
  /** Height of the travel arc to this waypoint. */
  arc?: number
}

export interface CardState extends Pose {
  hidden?: boolean
  highlight?: Highlight
  /** Seconds before this card starts moving. */
  delay?: number
  /** Seconds for the final travel segment. */
  duration?: number
  /** Arc height for the final travel segment. */
  arc?: number
  /** Intermediate points visited (in order) before the final pose. */
  via?: Waypoint[]
  label?: L
  labelTone?: Tone
}

export type ObjectKind =
  | 'chips' // stack of poker chips; count = number of chips, color = chip colour
  | 'token' // flat game token (Sequence chip)
  | 'dealer' // dealer button
  | 'board' // Sequence board; data = string[100] of card faces ('FREE' for corners)
  | 'ring' // glowing ring marker
  | 'label' // floating text label only

export interface ObjectCast {
  id: string
  kind: ObjectKind
  color?: string
  data?: unknown
}

export interface ObjectState {
  pos: Vec3
  yaw?: number
  color?: string
  count?: number
  hidden?: boolean
  highlight?: Highlight
  label?: L
  labelTone?: Tone
  delay?: number
  duration?: number
  arc?: number
  scale?: number
}

export interface SeatState {
  name: L
  pos: Vec3
  color: string
  status?: 'turn' | 'safe' | 'out' | 'winner' | 'loser' | 'idle'
  badge?: L
  info?: L
  hidden?: boolean
}

export interface ArrowSpec {
  from: Vec3
  to: Vec3
  color?: string
  height?: number
}

export interface CameraSpec {
  pos: Vec3
  target: Vec3
}

export interface Scoreboard {
  title: L
  columns: L[]
  rows: { label: L; values: (string | L)[]; highlight?: boolean }[]
}

export interface Fact {
  label: L
  value: L
  tone?: Tone
}

export interface Snapshot {
  cards: Record<string, CardState>
  objects?: Record<string, ObjectState>
  seats?: SeatState[]
  arrows?: ArrowSpec[]
  camera: CameraSpec
  /** Table atmosphere. 'dark' is used e.g. for the Dark side of UNO Flip. */
  mood?: 'default' | 'dark'
  scoreboard?: Scoreboard
  facts?: Fact[]
}

export type ChapterId =
  | 'intro'
  | 'cards'
  | 'setup'
  | 'rules'
  | 'gameplay'
  | 'winning'
  | 'strategy'
  | 'quiz'

export const CHAPTERS: ChapterId[] = [
  'intro',
  'cards',
  'setup',
  'rules',
  'gameplay',
  'winning',
  'strategy',
  'quiz',
]

export interface TutorialStep {
  id: string
  chapter: ChapterId
  title: L
  body: L
  why?: L
  result?: L
  tip?: L
  snapshot: Snapshot
  /** Lets the learner flip / drag cards in this step. */
  interaction?: { flip?: boolean; drag?: boolean }
  /** Extra reading time in auto-play, seconds. */
  holdSeconds?: number
}

export interface QuizQuestion {
  id: string
  question: L
  options: L[]
  correct: number
  explanation: L
}

export interface CardCast {
  id: string
  /** Texture key of the front, e.g. 'S-A', 'C:red:7', 'F:L:blue:3'. */
  face: string
  /** Texture key of the back. Defaults to 'BACK'. Double-sided games give a real face here. */
  back?: string
  name?: L
  role?: L
}

export interface TableTheme {
  surface: 'wood' | 'felt'
  felt: string
  rim: string
  size: [number, number]
  shape: 'rect' | 'oval'
}

export interface TutorialDefinition {
  /** How many people sit at the table this lesson was built for. */
  seatCount?: number
  gameId: string
  table: TableTheme
  cards: CardCast[]
  objects?: ObjectCast[]
  steps: TutorialStep[]
  quiz: QuizQuestion[]
}
