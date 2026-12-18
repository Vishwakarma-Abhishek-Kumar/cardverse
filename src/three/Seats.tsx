import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { ArrowSpec, SeatState } from '../engine/types'
import { useSettings } from '../store/settings'

const SKIN = ['#e9bf98', '#c98e64', '#a86b45', '#f1cfae', '#8d5a3b', '#d9a77f']

function AvatarImpl({ seat, index }: { seat: SeatState; index: number }) {
  const lang = useSettings((s) => s.lang)
  const halo = useRef<THREE.MeshBasicMaterial>(null!)
  const g = useRef<THREE.Group>(null!)
  const yaw = Math.atan2(-seat.pos[0], -seat.pos[2])
  const active = seat.status === 'turn'

  useFrame((_, dt) => {
    const t = performance.now() / 1000
    halo.current.opacity = active ? 0.55 + Math.sin(t * 4) * 0.25 : 0
    const targetY = seat.status === 'out' ? -0.35 : 0
    g.current.position.y += (targetY - g.current.position.y) * Math.min(1, dt * 4)
    // idle breathing
    g.current.scale.y = 1 + Math.sin(t * 1.6 + index) * 0.012
  })

  const badgeTone =
    seat.status === 'loser'
      ? 'cv-seat-loser'
      : seat.status === 'winner' || seat.status === 'safe'
        ? 'cv-seat-safe'
        : seat.status === 'turn'
          ? 'cv-seat-turn'
          : ''

  if (seat.hidden) return null
  return (
    <group position={seat.pos} rotation-y={yaw}>
      <group ref={g}>
        <mesh position={[0, -0.15, 0]} castShadow>
          <capsuleGeometry args={[0.36, 0.55, 8, 20]} />
          <meshStandardMaterial color={seat.color} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.16, 16]} />
          <meshStandardMaterial color={SKIN[index % SKIN.length]} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial color={SKIN[index % SKIN.length]} roughness={0.55} />
        </mesh>
        {/* hair cap */}
        <mesh position={[0, 0.8, -0.03]} rotation-x={-0.25}>
          <sphereGeometry args={[0.262, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
          <meshStandardMaterial color="#1c1410" roughness={0.8} />
        </mesh>
        {/* eyes look at the table */}
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[x, 0.73, 0.22]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshBasicMaterial color="#1a1208" />
          </mesh>
        ))}
        <mesh position={[0, 1.12, 0]} rotation-x={-Math.PI / 2}>
          <torusGeometry args={[0.2, 0.025, 10, 40]} />
          <meshBasicMaterial ref={halo} color="#ff4a1c" transparent opacity={0} toneMapped={false} />
        </mesh>
        <Html position={[0, 1.38, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`cv-seat ${badgeTone}`} lang={lang}>
            <span className="cv-seat-name">{seat.name[lang]}</span>
            {seat.badge && <span className="cv-seat-badge">{seat.badge[lang]}</span>}
            {seat.info && <span className="cv-seat-info">{seat.info[lang]}</span>}
          </div>
        </Html>
      </group>
    </group>
  )
}

export const Avatar = memo(AvatarImpl)

function ArrowImpl({ spec }: { spec: ArrowSpec }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null!)
  const { tube, head, headPos, headQuat } = useMemo(() => {
    const a = new THREE.Vector3(...spec.from)
    const b = new THREE.Vector3(...spec.to)
    const mid = a.clone().lerp(b, 0.5)
    mid.y += spec.height ?? Math.max(0.6, a.distanceTo(b) * 0.28)
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b)
    const tube = new THREE.TubeGeometry(curve, 48, 0.035, 8, false)
    const head = new THREE.ConeGeometry(0.11, 0.26, 16)
    const tangent = curve.getTangent(1)
    const headQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent)
    return { tube, head, headPos: b, headQuat }
  }, [spec])
  useFrame(() => {
    mat.current.opacity = 0.65 + Math.sin(performance.now() / 220) * 0.25
  })
  return (
    <group>
      <mesh geometry={tube}>
        <meshBasicMaterial ref={mat} color={spec.color ?? '#ff4a1c'} transparent toneMapped={false} />
      </mesh>
      <mesh geometry={head} position={headPos} quaternion={headQuat}>
        <meshBasicMaterial color={spec.color ?? '#ff4a1c'} toneMapped={false} />
      </mesh>
    </group>
  )
}

export const Arrow = memo(ArrowImpl)
