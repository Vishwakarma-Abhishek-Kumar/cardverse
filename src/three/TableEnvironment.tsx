import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import type { TableTheme } from '../engine/types'
import { getWoodTexture } from './cardTextures'

function tableShape(w: number, d: number, shape: TableTheme['shape']) {
  const s = new THREE.Shape()
  if (shape === 'oval') {
    s.absellipse(0, 0, w / 2, d / 2, 0, Math.PI * 2, false, 0)
    return s
  }
  const r = Math.min(w, d) * 0.22
  const x = -w / 2
  const y = -d / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + d - r)
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d)
  s.lineTo(x + r, y + d)
  s.quadraticCurveTo(x, y + d, x, y + d - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

/** Felt texture: subtle noise + vignette so the surface reads as cloth, not plastic. */
function useFeltTexture() {
  return useMemo(() => {
    const S = 512
    const c = document.createElement('canvas')
    c.width = S
    c.height = S
    const ctx = c.getContext('2d')!
    const img = ctx.createImageData(S, S)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 205 + Math.random() * 50
      img.data[i] = v
      img.data[i + 1] = v
      img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S * 0.72)
    g.addColorStop(0, 'rgba(255,255,255,0.0)')
    g.addColorStop(1, 'rgba(0,0,0,0.5)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
}

export function TableEnvironment({ theme, mood = 'default' }: { theme: TableTheme; mood?: 'default' | 'dark' }) {
  const [w, d] = theme.size
  const felt = useFeltTexture()
  const wood = getWoodTexture()
  const topGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(tableShape(w, d, theme.shape), 48)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + d / 2) / d)
    return g
  }, [w, d, theme.shape])
  const rimGeo = useMemo(() => {
    const outer = tableShape(w + 0.7, d + 0.7, theme.shape)
    outer.holes.push(tableShape(w, d, theme.shape) as unknown as THREE.Path)
    const g = new THREE.ExtrudeGeometry(outer, { depth: 0.16, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 48 })
    return g
  }, [w, d, theme.shape])
  const baseGeo = useMemo(
    () => new THREE.ExtrudeGeometry(tableShape(w + 0.6, d + 0.6, theme.shape), { depth: 0.35, bevelEnabled: false, curveSegments: 48 }),
    [w, d, theme.shape],
  )

  const feltMat = useRef<THREE.MeshStandardMaterial>(null!)
  const key = useRef<THREE.SpotLight>(null!)
  const ambient = useRef<THREE.HemisphereLight>(null!)
  const target = useMemo(() => {
    const dark = mood === 'dark'
    return {
      felt: new THREE.Color(dark ? '#1a0f2e' : theme.felt),
      key: new THREE.Color(dark ? '#b7a6ff' : '#ffe9d6'),
      amb: dark ? 0.2 : 0.42,
    }
  }, [mood, theme.felt])

  useEffect(() => {
    feltMat.current.color.copy(target.felt)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2.2)
    feltMat.current.color.lerp(target.felt, k)
    key.current.color.lerp(target.key, k)
    ambient.current.intensity += (target.amb - ambient.current.intensity) * k
  })

  return (
    <>
      <hemisphereLight ref={ambient} args={['#ffeedd', '#140e0b', 0.42]} />
      <spotLight
        ref={key}
        position={[1.5, 9, 3.5]}
        angle={0.62}
        penumbra={0.75}
        intensity={150}
        decay={2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-6, 4, -4]} intensity={0.5} color="#ff4a1c" />
      <Environment resolution={128}>
        <Lightformer intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} color="#ffe8c8" />
        <Lightformer intensity={0.8} position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#ffd9a0" />
        <Lightformer intensity={0.6} position={[6, 2, -2]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#ff7a52" />
      </Environment>

      <group>
        {/* playing surface */}
        <mesh geometry={topGeo} rotation-x={-Math.PI / 2} receiveShadow>
          <meshStandardMaterial ref={feltMat} map={felt} roughness={0.95} />
        </mesh>
        {/* rim */}
        <mesh geometry={rimGeo} rotation-x={-Math.PI / 2} position-y={-0.12} castShadow receiveShadow>
          <meshStandardMaterial
            map={theme.surface === 'wood' ? wood : undefined}
            color={theme.surface === 'wood' ? '#ffffff' : theme.rim}
            roughness={theme.surface === 'wood' ? 0.45 : 0.35}
            metalness={theme.surface === 'wood' ? 0.05 : 0.15}
          />
        </mesh>
        <mesh geometry={baseGeo} rotation-x={-Math.PI / 2} position-y={-0.5}>
          <meshStandardMaterial color="#140d09" roughness={0.8} />
        </mesh>
        {/* inlay line */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.002}>
          <ringGeometry args={[Math.min(w, d) * 0.3, Math.min(w, d) * 0.3 + 0.02, 96]} />
          <meshBasicMaterial color="#ff4a1c" transparent opacity={0.55} toneMapped={false} />
        </mesh>
      </group>
      {/* floor */}
      <mesh rotation-x={-Math.PI / 2} position-y={-2.4} receiveShadow>
        <circleGeometry args={[30, 48]} />
        <meshStandardMaterial color="#0b0a0d" roughness={1} />
      </mesh>
      <ContactShadows position={[0, -2.39, 0]} scale={18} blur={2.5} opacity={0.7} far={4} />
    </>
  )
}
