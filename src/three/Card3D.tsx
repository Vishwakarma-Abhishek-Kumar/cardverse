import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import type { CardCast, CardState, Highlight, Waypoint } from '../engine/types'
import { CARD_T } from '../engine/layout'
import { cardGeometry } from './geometry'
import { getFaceTexture } from './cardTextures'
import { useScene } from '../store/scene'
import { useSettings } from '../store/settings'

export const HIGHLIGHT_COLOR: Record<Highlight, string> = {
  gold: '#ffb703',
  green: '#3ddc84',
  red: '#ff3b5c',
  blue: '#4cc9f0',
  suspect: '#ff8c1a',
  danger: '#ff1f4b',
}

const PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const TMP = new THREE.Vector3()
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

interface Props {
  cast: CardCast
  state: CardState
  instant: boolean
  canFlip?: boolean
  canDrag?: boolean
}

interface Segment {
  pos: [number, number, number]
  yaw?: number
  tilt?: number
  faceUp?: boolean
  scale?: number
  duration: number
  wait: number
  arc: number
}

function Card3DImpl({ cast, state, instant, canFlip, canDrag }: Props) {
  const outer = useRef<THREE.Group>(null!)
  const hover = useRef<THREE.Group>(null!)
  const lay = useRef<THREE.Group>(null!)
  const flip = useRef<THREE.Group>(null!)
  const glow = useRef<THREE.MeshBasicMaterial>(null!)
  const tl = useRef<gsap.core.Timeline | null>(null)
  const drag = useRef<{ down: boolean; moved: boolean; start: THREE.Vector3; offset: THREE.Vector3 }>({
    down: false,
    moved: false,
    start: new THREE.Vector3(),
    offset: new THREE.Vector3(),
  })
  const [hovered, setHovered] = useState(false)
  const [lifted, setLifted] = useState(false)
  const reduced = useSettings((s) => s.reducedMotion)
  const lang = useSettings((s) => s.lang)
  const setHoveredId = useScene((s) => s.setHovered)
  const setSelected = useScene((s) => s.setSelected)
  const setControlsEnabled = useScene((s) => s.setControlsEnabled)
  const selected = useScene((s) => s.selected === cast.id)

  const geo = cardGeometry()
  const front = useMemo(() => getFaceTexture(cast.face), [cast.face])
  const back = useMemo(() => getFaceTexture(cast.back ?? 'BACK'), [cast.back])

  // Animate to the target state whenever it changes.
  useLayoutEffect(() => {
    const o = outer.current
    const l = lay.current
    const f = flip.current
    tl.current?.kill()

    const apply = (s: Partial<Segment> & { pos: Segment['pos'] }) => {
      o.position.set(...s.pos)
      if (s.yaw !== undefined) o.rotation.y = s.yaw
      if (s.tilt !== undefined) l.rotation.x = -Math.PI / 2 + s.tilt
      if (s.faceUp !== undefined) f.rotation.y = s.faceUp ? 0 : Math.PI
      if (s.scale !== undefined) o.scale.setScalar(s.scale)
    }

    const final: Segment = {
      pos: state.pos,
      yaw: state.yaw,
      tilt: state.tilt ?? 0,
      faceUp: state.faceUp,
      scale: state.scale ?? 1,
      duration: state.duration ?? 0.6,
      wait: 0,
      arc: state.arc ?? 0,
    }

    if (instant) {
      apply(final)
      o.visible = !state.hidden
      return
    }

    const segments: Segment[] = reduced
      ? [{ ...final, duration: 0.15, arc: 0 }]
      : [
          ...(state.via ?? []).map(
            (w: Waypoint): Segment => ({
              pos: w.pos,
              yaw: w.yaw,
              tilt: w.tilt,
              faceUp: w.faceUp,
              scale: w.scale,
              duration: w.duration ?? 0.5,
              wait: w.wait ?? 0,
              arc: w.arc ?? 0,
            }),
          ),
          final,
        ]

    const timeline = gsap.timeline({ delay: reduced ? 0 : (state.delay ?? 0) })
    if (!state.hidden) timeline.call(() => void (o.visible = true))
    for (const seg of segments) {
      const proxy = { t: 0 }
      let s0 = { x: 0, y: 0, z: 0, yaw: 0, tilt: 0, flip: 0, scale: 1 }
      let target = { yaw: 0, tilt: 0, flip: 0, scale: 1 }
      let arc = seg.arc
      timeline.to(proxy, {
        t: 1,
        duration: seg.duration,
        ease: 'power2.inOut',
        onStart: () => {
          s0 = {
            x: o.position.x,
            y: o.position.y,
            z: o.position.z,
            yaw: o.rotation.y,
            tilt: l.rotation.x + Math.PI / 2,
            flip: f.rotation.y,
            scale: o.scale.x,
          }
          const flipTo = seg.faceUp === undefined ? s0.flip : seg.faceUp ? 0 : Math.PI
          target = {
            yaw: seg.yaw === undefined ? s0.yaw : s0.yaw + wrap(seg.yaw - s0.yaw),
            tilt: seg.tilt ?? s0.tilt,
            flip: flipTo,
            scale: seg.scale ?? s0.scale,
          }
          // A card needs room to turn over without passing through the table.
          if (Math.abs(flipTo - s0.flip) > 0.1 && arc < 0.3) arc = 0.3
        },
        onUpdate: () => {
          const t = proxy.t
          o.position.set(
            s0.x + (seg.pos[0] - s0.x) * t,
            s0.y + (seg.pos[1] - s0.y) * t + arc * 4 * t * (1 - t),
            s0.z + (seg.pos[2] - s0.z) * t,
          )
          o.rotation.y = s0.yaw + (target.yaw - s0.yaw) * t
          l.rotation.x = -Math.PI / 2 + s0.tilt + (target.tilt - s0.tilt) * t
          f.rotation.y = s0.flip + (target.flip - s0.flip) * t
          o.scale.setScalar(s0.scale + (target.scale - s0.scale) * t)
        },
      })
      if (seg.wait) timeline.to({}, { duration: seg.wait })
    }
    if (state.hidden) timeline.call(() => void (o.visible = false))
    tl.current = timeline
    return () => {
      timeline.kill()
    }
  }, [state, instant, reduced])

  useFrame((_, dt) => {
    const h = hover.current
    const targetY = lifted ? 0.3 : hovered || selected ? 0.07 : 0
    h.position.y += (targetY - h.position.y) * Math.min(1, dt * 12)
    const m = glow.current
    if (state.highlight || selected) {
      const t = performance.now() / 1000
      const speed = state.highlight === 'danger' ? 5 : state.highlight === 'suspect' ? 1.8 : 3
      const base = state.highlight === 'suspect' ? 0.35 : 0.65
      m.opacity = base + Math.sin(t * speed) * 0.25
      m.color.set(HIGHLIGHT_COLOR[state.highlight ?? 'gold'])
      m.visible = true
    } else m.visible = false
  })

  const interactive = canFlip || canDrag

  const onDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    const d = drag.current
    d.down = true
    d.moved = false
    if (e.ray.intersectPlane(PLANE, TMP)) {
      d.start.copy(TMP)
      d.offset.set(outer.current.position.x - TMP.x, 0, outer.current.position.z - TMP.z)
    }
    if (interactive) (e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current
    if (!d.down || !canDrag) return
    if (!e.ray.intersectPlane(PLANE, TMP)) return
    if (!d.moved && TMP.distanceTo(d.start) > 0.06) {
      d.moved = true
      tl.current?.kill()
      setLifted(true)
      setControlsEnabled(false)
    }
    if (d.moved) {
      e.stopPropagation()
      outer.current.position.x = TMP.x + d.offset.x
      outer.current.position.z = TMP.z + d.offset.z
    }
  }
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current
    if (!d.down) return
    e.stopPropagation()
    d.down = false
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    if (d.moved) {
      setLifted(false)
      setControlsEnabled(true)
      return
    }
    setSelected(cast.id)
    if (canFlip) {
      const f = flip.current
      const to = f.rotation.y > Math.PI / 2 ? 0 : Math.PI
      tl.current?.kill()
      const h = hover.current
      gsap
        .timeline()
        .to(h.position, { y: 0.35, duration: 0.18, ease: 'power2.out' })
        .to(f.rotation, { y: to, duration: 0.35, ease: 'power2.inOut' }, 0.05)
        .to(h.position, { y: 0, duration: 0.2, ease: 'power2.in' })
    }
  }

  return (
    <group ref={outer} visible={!state.hidden}>
      <group ref={hover}>
        <group ref={lay} rotation-x={-Math.PI / 2}>
          <mesh geometry={geo.outline} position-z={-CARD_T * 0.8} renderOrder={-1}>
            <meshBasicMaterial
              ref={glow}
              transparent
              depthWrite={false}
              toneMapped={false}
              blending={THREE.AdditiveBlending}
              visible={false}
            />
          </mesh>
          <group ref={flip}>
            <mesh
              geometry={geo.edge}
              material={geo.edgeMat}
              castShadow
              onPointerOver={(e) => {
                e.stopPropagation()
                setHovered(true)
                setHoveredId(cast.id)
                document.body.style.cursor = interactive ? 'grab' : 'pointer'
              }}
              onPointerOut={() => {
                setHovered(false)
                setHoveredId(null)
                document.body.style.cursor = ''
              }}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
            />
            <mesh geometry={geo.face} position-z={CARD_T / 2 + 0.0004}>
              <meshStandardMaterial map={front} roughness={0.42} metalness={0.02} />
            </mesh>
            <mesh geometry={geo.face} position-z={-CARD_T / 2 - 0.0004} rotation-y={Math.PI}>
              <meshStandardMaterial map={back} roughness={0.42} metalness={0.02} />
            </mesh>
          </group>
        </group>
        {state.label && !state.hidden && (
          <Html position={[0, 0.55, 0]} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`cv-label cv-label-${state.labelTone ?? 'gold'}`} lang={lang}>
              {state.label[lang]}
            </div>
          </Html>
        )}
      </group>
    </group>
  )
}

export const Card3D = memo(Card3DImpl)
