import { useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { GAMES } from '../../data/games'
import { cardGeometry } from '../../three/geometry'
import { getFaceTexture } from '../../three/cardTextures'
import { CARD_H, CARD_T } from '../../engine/layout'
import { easeInOut, easeOut, signatureFace, span, story } from './storyState'

/**
 * The opening scene: one small deck per game, dealt into a fan like a hand of cards held up to
 * the viewer. Decks breathe and lift under the pointer. Scrolling peels the cards off one by one
 * into a slow spiral (helix) that wraps around the screen.
 */
const DECKS = GAMES.length
const GAP = 0.012
/** Landscape: one arc of eight. Portrait: two arcs of four. */
const FAN = {
  wide: { pivotY: -5.4, radius: 6.6, step: 0.15, scale: 1.08, y: 0.1 },
  tall: { pivotY: -4.2, radius: 4.8, step: 0.215, scale: 1.05, y: 0.9, row: 1.75 },
}

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
const SUITS = ['S', 'H', 'D', 'C']

interface CardSpec {
  face: string
  deck: number
  layer: number
}

function buildCards(layers: number): CardSpec[] {
  const out: CardSpec[] = []
  let pick = 7
  for (let deck = 0; deck < DECKS; deck++)
    for (let layer = 0; layer < layers; layer++) {
      pick = (pick * 31 + 17) % 52
      const top = layer === layers - 1
      out.push({ deck, layer, face: top ? signatureFace(GAMES[deck]) : `${SUITS[pick % 4]}-${RANKS[pick % 13]}` })
    }
  return out
}

const eul = new THREE.Euler()
const qA = new THREE.Quaternion()
const qB = new THREE.Quaternion()
const vA = new THREE.Vector3()
const vB = new THREE.Vector3()
const normal = new THREE.Vector3()
const Z = new THREE.Vector3(0, 0, 1)

/** Spiral pose: a slow helix of face-out cards. */
function helixPose(order: number, n: number, time: number, out: THREE.Vector3, q: THREE.Quaternion) {
  const f = order / n
  const a = f * Math.PI * 2 * 2.15 + time * 0.12
  const r = 3.35
  out.set(Math.cos(a) * r, 2.7 - f * 5.6, Math.sin(a) * r - 1.4)
  q.setFromEuler(eul.set(Math.sin(a * 1.7) * 0.18, Math.PI / 2 - a, Math.cos(a) * 0.12))
}

/** Fan angle and pivot of a deck; `spread` widens the fan as the page scrolls. */
function fanSlot(k: number, portrait: boolean, spread: number) {
  if (portrait) {
    const f = FAN.tall
    const row = Math.floor(k / 4)
    const i = (k % 4) - 1.5
    return { angle: i * f.step * (1 + spread * 0.25), pivotY: f.pivotY + f.y - row * f.row, radius: f.radius, scale: f.scale }
  }
  const f = FAN.wide
  return { angle: (k - (DECKS - 1) / 2) * f.step * (1 + spread * 0.3), pivotY: f.pivotY + f.y, radius: f.radius, scale: f.scale }
}

/** World-space box around the fan, labels included: half width, top and bottom. */
function fanBox(portrait: boolean) {
  const v = new THREE.Vector3()
  let halfW = 0
  let top = -Infinity
  let bottom = Infinity
  for (let k = 0; k < DECKS; k++) {
    const s = fanSlot(k, portrait, 0)
    deckCenter(k, portrait, v)
    const half = (CARD_H / 2) * s.scale
    halfW = Math.max(halfW, Math.abs(v.x) + half * 0.9)
    top = Math.max(top, v.y + half + 0.1)
    // label under the card
    bottom = Math.min(bottom, v.y - half - (portrait ? 0.35 : 0.42))
  }
  return { halfW: halfW + 0.15, top, bottom }
}

/** Centre of a deck's top card. */
export function deckCenter(k: number, portrait: boolean, out: THREE.Vector3, spread = 0) {
  const s = fanSlot(k, portrait, spread)
  return out.set(Math.sin(s.angle) * s.radius, s.pivotY + Math.cos(s.angle) * s.radius + spread * 1.1, 0.4 - Math.abs(s.angle) * 0.9)
}

/** Fan boxes for landscape and portrait, computed once. */
const BOX = [fanBox(false), fanBox(true)]

function Cards({ layers, portrait, labels }: { layers: number; portrait: boolean; labels: RefObject<(HTMLElement | null)[]> }) {
  const specs = useMemo(() => buildCards(layers), [layers])
  const refs = useRef<THREE.Group[]>([])
  const geo = cardGeometry()
  const back = useMemo(() => getFaceTexture('NOIR'), [])
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const look = useRef(new THREE.Vector3(0, 0, 0))
  const clock = useRef(0)
  const lift = useRef<number[]>(Array(DECKS).fill(0))

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    clock.current += d
    const t = clock.current
    story.value = story.reduced ? story.target : story.value + (story.target - story.value) * Math.min(1, d * 6)
    const spread = 0.35 * easeInOut(span(story.value, 0, 0.18))
    // 0 → 1 as the cards leave the fan for the spiral.
    const helix = span(story.value, 0.1, 0.62)
    const spin = story.reduced ? 0 : t

    for (let k = 0; k < DECKS; k++) lift.current[k] += ((story.hover === k ? 1 : 0) - lift.current[k]) * Math.min(1, d * 10)

    for (let i = 0; i < specs.length; i++) {
      const g = refs.current[i]
      if (!g) continue
      const s = specs[i]
      const slot = fanSlot(s.deck, portrait, spread)
      const up = lift.current[s.deck]
      // Fan pose: upright, tilted along the arc, leaning back slightly.
      deckCenter(s.deck, portrait, vA, spread)
      qA.setFromEuler(eul.set(-0.16 - up * 0.1, slot.angle * -0.35, -slot.angle))
      normal.copy(Z).applyQuaternion(qA)
      vA.addScaledVector(normal, (s.layer - (layers - 1)) * GAP * slot.scale)
      // Lift along the fan's radial direction, and breathe gently.
      vA.x += Math.sin(slot.angle) * up * 0.32
      vA.y += Math.cos(slot.angle) * up * 0.32 + (story.reduced ? 0 : Math.sin(t * 0.9 + s.deck * 0.8) * 0.035)
      vA.z += up * 0.25

      // Opening deal: every card flies from one face-down pile into its deck.
      const start = 0.25 + s.deck * 0.1 + s.layer * 0.035
      const deal = story.reduced ? 1 : easeOut(Math.min(1, Math.max(0, (t - start) / 0.85)))
      if (deal < 1) {
        vB.set(0, -2.4, 2.2 - i * 0.001)
        qB.setFromEuler(eul.set(-1.1, Math.PI, 0))
        vA.lerpVectors(vB, vA, deal)
        vA.y += Math.sin(Math.PI * deal) * 0.9
        qA.copy(qB.slerp(qA, deal))
      }
      // Scroll: peel off one after another into the spiral.
      const peel = easeInOut(span(helix * 1.55 - (i / specs.length) * 0.55, 0, 1))
      let scale = slot.scale * (1 + up * 0.06)
      if (peel > 0) {
        helixPose(i, specs.length, spin, vB, qB)
        vA.lerp(vB, peel)
        qA.slerp(qB, peel)
        scale = THREE.MathUtils.lerp(scale, 1, peel)
      }
      g.position.copy(vA)
      g.quaternion.copy(qA)
      g.scale.setScalar(scale)
    }

    // Camera: fit the whole fan — width AND height — into the top part of the screen, leaving
    // the lower part for the headline. The pointer adds a little parallax.
    const persp = camera as THREE.PerspectiveCamera
    const tanH = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2))
    const aspect = size.width / size.height
    const box = BOX[portrait ? 1 : 0]
    // Share of the half-screen above centre the fan may use (the rest is header room / headline).
    const room = portrait ? 0.8 : 0.88
    const fitW = box.halfW / (tanH * aspect)
    const fitH = (box.top - box.bottom) / (room * tanH)
    const camZ = Math.max(fitW, fitH) + 0.3
    // Aim so the fan's top sits just under the header.
    const fanLook = box.top - room * camZ * tanH
    const par = story.reduced ? 0 : 1
    if (story.dive >= 0) {
      deckCenter(story.dive, portrait, vA, spread)
      camera.position.lerp(vB.set(vA.x, vA.y + 0.2, vA.z + 1.5), Math.min(1, d * 5))
      look.current.lerp(vA, Math.min(1, d * 6))
    } else {
      // Look below the fan so the decks sit in the top half and the headline below them.
      // In the spiral, back off and look at its middle.
      const h = easeInOut(helix)
      const lookY = THREE.MathUtils.lerp(fanLook, 0.1, h)
      const z = THREE.MathUtils.lerp(camZ, portrait ? 10.5 : 8.2, h)
      camera.position.lerp(vB.set(story.px * 0.4 * par, lookY + 0.35 + story.py * 0.22 * par, z), Math.min(1, d * 4))
      look.current.lerp(vA.set(0, lookY, 0), Math.min(1, d * 4))
    }
    camera.lookAt(look.current)

    // Labels sit under each deck, following it on screen.
    const els = labels.current
    if (els) {
      for (let k = 0; k < DECKS; k++) {
        const el = els[k]
        if (!el) continue
        const slot = fanSlot(k, portrait, spread)
        deckCenter(k, portrait, vA, spread)
        const drop = (CARD_H / 2) * slot.scale + 0.08
        vA.x -= Math.sin(slot.angle) * drop
        vA.y -= Math.cos(slot.angle) * drop
        vA.project(camera)
        const x = (vA.x * 0.5 + 0.5) * size.width
        const y = (-vA.y * 0.5 + 0.5) * size.height
        const dealt = story.reduced ? 1 : Math.min(1, Math.max(0, (t - (0.9 + k * 0.1)) / 0.4))
        el.style.transform = `translate(-50%, 0) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(-slot.angle * 0.5 * (180 / Math.PI)).toFixed(1)}deg)`
        const away = 1 - span(story.value, 0.04, 0.14)
        el.style.opacity = String(dealt * away)
        el.style.pointerEvents = away > 0.5 ? 'auto' : 'none'
        el.tabIndex = away > 0.5 ? 0 : -1
      }
    }
  })

  return (
    <>
      {specs.map((s, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el!)} position={[0, -2.4, 2.2]}>
          <mesh geometry={geo.edge} material={geo.edgeMat} />
          <mesh geometry={geo.face} position-z={CARD_T / 2 + 0.0005}>
            <meshStandardMaterial map={getFaceTexture(s.face)} roughness={0.4} />
          </mesh>
          <mesh geometry={geo.face} position-z={-CARD_T / 2 - 0.0005} rotation-y={Math.PI}>
            <meshStandardMaterial map={back} roughness={0.32} metalness={0.15} />
          </mesh>
        </group>
      ))}
    </>
  )
}

/** Full-screen scene behind the opening copy. The canvas is transparent: the maroon base, glow
 *  and rangoli are drawn in CSS underneath it. */
export default function DeckScene({ labels, portrait, lowPower }: { labels: RefObject<(HTMLElement | null)[]>; portrait: boolean; lowPower: boolean }) {
  return (
    <Canvas
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      camera={{ position: [0, 0.4, portrait ? 8.6 : 7.2], fov: portrait ? 46 : 34, near: 0.1, far: 60 }}
      gl={{ antialias: !lowPower, powerPreference: 'high-performance', alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.08
        gl.setClearColor(0x000000, 0)
      }}
      aria-hidden
    >
      <ambientLight intensity={0.5} color="#ffe2c4" />
      <spotLight position={[0, 6, 6]} angle={0.6} penumbra={0.9} intensity={90} decay={2} color="#ffe0b5" />
      {/* diya glow from below the fan */}
      <pointLight position={[0, -2.6, 2.6]} intensity={22} color="#ffa531" />
      <pointLight position={[-5, 2, -1]} intensity={18} color="#ff3d5a" />
      <pointLight position={[5, 1, 1]} intensity={12} color="#ffb347" />
      <Environment resolution={64}>
        <Lightformer intensity={1.2} position={[0, 3, 5]} scale={[6, 3, 1]} color="#fff1e0" />
        <Lightformer intensity={0.9} position={[-5, 0, 0]} rotation-y={Math.PI / 2} scale={[4, 4, 1]} color="#ff7a1a" />
      </Environment>
      <Cards layers={lowPower ? 3 : 6} portrait={portrait} labels={labels} />
    </Canvas>
  )
}
