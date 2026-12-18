import { useEffect, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import type { OrbitControls as OrbitImpl } from 'three-stdlib'
import type { CameraSpec } from '../engine/types'
import { useScene } from '../store/scene'
import { useSettings } from '../store/settings'

/** Orbit controls + smooth flights to each step's camera. */
export function CameraRig({ spec, instant }: { spec: CameraSpec; instant: boolean }) {
  const controls = useRef<OrbitImpl>(null!)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const enabled = useScene((s) => s.controlsEnabled)
  const reset = useScene((s) => s.cameraReset)
  const zoom = useScene((s) => s.zoom)
  const reduced = useSettings((s) => s.reducedMotion)
  const tween = useRef<gsap.core.Tween | null>(null)
  const first = useRef(true)

  // Portrait screens need the camera further back to fit the table.
  const aspectBoost = size.width / size.height < 1 ? 1.55 : size.width / size.height < 1.3 ? 1.2 : 1

  const fly = (to: CameraSpec, snap = false) => {
    const c = controls.current
    if (!c) return
    tween.current?.kill()
    const target = new THREE.Vector3(...to.target)
    const pos = new THREE.Vector3(...to.pos).sub(target).multiplyScalar(aspectBoost).add(target)
    // First arrival: swoop down from high above the table (the end of the homepage dive).
    const intro = first.current && !reduced
    first.current = false
    if ((snap && !intro) || reduced) {
      camera.position.copy(pos)
      c.target.copy(target)
      c.update()
      return
    }
    if (intro) {
      camera.position.set(pos.x * 0.15, pos.y + 13, pos.z * 0.15 + 0.5)
      c.target.copy(target)
      c.update()
    }
    const from = { p: camera.position.clone(), t: c.target.clone() }
    const proxy = { k: 0 }
    tween.current = gsap.to(proxy, {
      k: 1,
      duration: intro ? 2.4 : 1.4,
      ease: intro ? 'power3.out' : 'power3.inOut',
      onUpdate: () => {
        camera.position.lerpVectors(from.p, pos, proxy.k)
        c.target.lerpVectors(from.t, target, proxy.k)
        c.update()
      },
    })
  }

  useEffect(() => {
    fly(spec, instant)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.pos[0], spec.pos[1], spec.pos[2], spec.target[0], spec.target[1], spec.target[2], aspectBoost])

  useEffect(() => {
    if (reset) fly(spec)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reset])

  useEffect(() => {
    if (!zoom.n) return
    const c = controls.current
    const offset = camera.position.clone().sub(c.target)
    const len = THREE.MathUtils.clamp(offset.length() * zoom.factor, c.minDistance, c.maxDistance)
    const dest = c.target.clone().add(offset.setLength(len))
    tween.current?.kill()
    tween.current = gsap.to(camera.position, {
      x: dest.x,
      y: dest.y,
      z: dest.z,
      duration: reduced ? 0 : 0.45,
      ease: 'power2.out',
      onUpdate: () => c.update(),
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom.n])

  return (
    <OrbitControls
      ref={controls as never}
      makeDefault
      enabled={enabled}
      enableDamping
      dampingFactor={0.08}
      minDistance={2.5}
      maxDistance={18}
      maxPolarAngle={Math.PI * 0.46}
      enablePan
      panSpeed={0.6}
      onStart={() => tween.current?.kill()}
    />
  )
}
