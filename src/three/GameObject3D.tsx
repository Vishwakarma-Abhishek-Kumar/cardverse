import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import type { ObjectCast, ObjectState } from '../engine/types'
import { getBoardTexture, getDiscTexture } from './cardTextures'
import { useSettings } from '../store/settings'
import { HIGHLIGHT_COLOR } from './Card3D'
import { BOARD_SIZE } from '../engine/board'

export { BOARD_SIZE, BOARD_CELL, boardCell } from '../engine/board'

const CHIP_R = 0.16
const CHIP_H = 0.034

const chipGeo = new THREE.CylinderGeometry(CHIP_R, CHIP_R, CHIP_H, 32)
const tokenGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32)
const dealerGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.05, 40)
const ringGeo = new THREE.TorusGeometry(0.26, 0.025, 12, 48)

function ChipStack({ color, count }: { color: string; count: number }) {
  const tex = useMemo(() => getDiscTexture('chip', color), [color])
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }),
    ],
    [color, tex],
  )
  const n = Math.max(1, Math.min(24, count))
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh
          key={i}
          geometry={chipGeo}
          material={mats}
          position={[(i % 3 === 1 ? 0.006 : 0), CHIP_H / 2 + i * CHIP_H, (i % 4 === 2 ? 0.006 : 0)]}
          rotation-y={i * 0.7}
          castShadow
        />
      ))}
    </group>
  )
}

function GameObject3DImpl({ cast, state, instant }: { cast: ObjectCast; state: ObjectState; instant: boolean }) {
  const g = useRef<THREE.Group>(null!)
  const glowRef = useRef<THREE.MeshBasicMaterial>(null)
  const reduced = useSettings((s) => s.reducedMotion)
  const lang = useSettings((s) => s.lang)
  const color = state.color ?? cast.color ?? '#c0392b'

  useLayoutEffect(() => {
    const o = g.current
    const scale = state.scale ?? 1
    if (instant || reduced) {
      o.position.set(...state.pos)
      o.rotation.y = state.yaw ?? 0
      o.scale.setScalar(scale)
      o.visible = !state.hidden
      return
    }
    const proxy = { t: 0 }
    const s0 = { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }
    const arc = state.arc ?? 0
    const tl = gsap.timeline({ delay: state.delay ?? 0 })
    if (!state.hidden) tl.call(() => void (o.visible = true))
    tl.to(proxy, {
      t: 1,
      duration: state.duration ?? 0.6,
      ease: 'power2.inOut',
      onStart: () => {
        Object.assign(s0, { x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.rotation.y, scale: o.scale.x })
      },
      onUpdate: () => {
        const t = proxy.t
        o.position.set(
          s0.x + (state.pos[0] - s0.x) * t,
          s0.y + (state.pos[1] - s0.y) * t + arc * 4 * t * (1 - t),
          s0.z + (state.pos[2] - s0.z) * t,
        )
        o.rotation.y = s0.yaw + ((state.yaw ?? 0) - s0.yaw) * t
        o.scale.setScalar(s0.scale + (scale - s0.scale) * t)
      },
    })
    if (state.hidden) tl.call(() => void (o.visible = false))
    return () => {
      tl.kill()
    }
  }, [state, instant, reduced])

  useFrame(() => {
    const m = glowRef.current
    if (!m) return
    if (state.highlight || cast.kind === 'ring') {
      m.visible = true
      m.color.set(state.highlight ? HIGHLIGHT_COLOR[state.highlight] : color)
      m.opacity = 0.55 + Math.sin(performance.now() / 260) * 0.3
    } else m.visible = false
  })

  let body: React.ReactNode = null
  if (cast.kind === 'chips') body = <ChipStack color={color} count={state.count ?? 1} />
  else if (cast.kind === 'token') body = <Token color={color} />
  else if (cast.kind === 'dealer') body = <Dealer />
  else if (cast.kind === 'board') body = <Board layout={cast.data as string[]} />

  return (
    <group ref={g} visible={!state.hidden}>
      {body}
      {(cast.kind === 'token' || cast.kind === 'chips' || cast.kind === 'ring' || cast.kind === 'dealer') && (
        <mesh geometry={ringGeo} rotation-x={-Math.PI / 2} position-y={0.02}>
          <meshBasicMaterial ref={glowRef} transparent toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} visible={false} />
        </mesh>
      )}
      {state.label && !state.hidden && (
        <Html position={[0, cast.kind === 'chips' ? 0.25 + (state.count ?? 1) * CHIP_H : 0.45, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`cv-label cv-label-${state.labelTone ?? 'gold'}`} lang={lang}>
            {state.label[lang]}
          </div>
        </Html>
      )}
    </group>
  )
}

function Token({ color }: { color: string }) {
  const tex = useMemo(() => getDiscTexture('token', color), [color])
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
      new THREE.MeshStandardMaterial({ color, roughness: 0.35 }),
    ],
    [color, tex],
  )
  return <mesh geometry={tokenGeo} material={mats} position-y={0.025} castShadow />
}

function Dealer() {
  const tex = useMemo(() => getDiscTexture('dealer', '#fff'), [])
  const mats = useMemo(
    () => [
      new THREE.MeshStandardMaterial({ color: '#e9e4d8', roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: '#e9e4d8' }),
    ],
    [tex],
  )
  return <mesh geometry={dealerGeo} material={mats} position-y={0.025} castShadow />
}

function Board({ layout }: { layout: string[] }) {
  const tex = useMemo(() => getBoardTexture(layout), [layout])
  return (
    <group>
      <mesh position-y={0.04} receiveShadow castShadow>
        <boxGeometry args={[BOARD_SIZE + 0.12, 0.08, BOARD_SIZE + 0.12]} />
        <meshStandardMaterial color="#0d2a20" roughness={0.6} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.081} receiveShadow>
        <planeGeometry args={[BOARD_SIZE, BOARD_SIZE]} />
        <meshStandardMaterial map={tex} roughness={0.55} />
      </mesh>
    </group>
  )
}

export const GameObject3D = memo(GameObject3DImpl)
