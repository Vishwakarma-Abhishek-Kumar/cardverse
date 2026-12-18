import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import type { CardState, Snapshot, TutorialDefinition, TutorialStep } from '../engine/types'
import { Card3D } from './Card3D'
import { GameObject3D } from './GameObject3D'
import { Avatar, Arrow } from './Seats'
import { CameraRig } from './CameraRig'
import { TableEnvironment } from './TableEnvironment'
import { useScene } from '../store/scene'

interface Props {
  def: TutorialDefinition
  step: TutorialStep
  previous: TutorialStep | null
  replayToken: number
}

/**
 * Renders a snapshot. When the step changes the renderer animates from what is on screen to
 * the new snapshot. Replay snaps back to the previous step's snapshot, then animates again.
 */
export default function TableScene({ def, step, previous, replayToken }: Props) {
  const [view, setView] = useState<{ snap: Snapshot; instant: boolean }>({ snap: step.snapshot, instant: true })
  const [dpr, setDpr] = useState(1.5)
  const setSelected = useScene((s) => s.setSelected)

  useEffect(() => {
    setView({ snap: step.snapshot, instant: false })
    setSelected(null)
  }, [step, setSelected])

  useEffect(() => {
    if (!replayToken) return
    setView({ snap: previous?.snapshot ?? step.snapshot, instant: true })
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setView({ snap: step.snapshot, instant: false })),
    )
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayToken])

  const snap = view.snap
  const interaction = step.interaction ?? {}

  // Cards a snapshot leaves out are hidden where they last were, so steps may stay terse.
  const last = useRef<Record<string, CardState>>({})
  const cardStates = useMemo(() => {
    const out: Record<string, CardState> = {}
    for (const c of def.cards) {
      const s = snap.cards[c.id]
      if (s) out[c.id] = s
      else {
        const prev = last.current[c.id]
        out[c.id] = prev
          ? prev.hidden
            ? prev
            : { pos: prev.pos, yaw: prev.yaw, faceUp: prev.faceUp, hidden: true, duration: 0.3 }
          : { pos: [0, -1, 0], yaw: 0, faceUp: false, hidden: true }
      }
    }
    last.current = out
    return out
  }, [snap, def.cards])

  return (
    <Canvas
      shadows
      dpr={dpr}
      camera={{ position: snap.camera.pos, fov: 42, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
      onPointerMissed={() => setSelected(null)}
      aria-label="3D card table"
    >
      <color attach="background" args={['#0b0a0d']} />
      <fog attach="fog" args={['#0b0a0d', 14, 30]} />
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))} />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <TableEnvironment theme={def.table} mood={snap.mood} />
      </Suspense>
      <CameraRig spec={snap.camera} instant={view.instant} />

      {def.cards.map((c) => {
        const s = cardStates[c.id]
        return (
          <Card3D
            key={c.id}
            cast={c}
            state={s}
            instant={view.instant}
            canFlip={interaction.flip}
            canDrag={interaction.drag}
          />
        )
      })}
      {def.objects?.map((o) => {
        const s = snap.objects?.[o.id]
        if (!s) return null
        return <GameObject3D key={o.id} cast={o} state={s} instant={view.instant} />
      })}
      {snap.seats?.map((seat, i) => <Avatar key={i} seat={seat} index={i} />)}
      {snap.arrows?.map((a, i) => <Arrow key={`${step.id}-${i}`} spec={a} />)}
    </Canvas>
  )
}
