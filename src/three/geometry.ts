/** Shared geometries and materials: built once, reused by every card on every table. */
import * as THREE from 'three'
import { CARD_H, CARD_T, CARD_W } from '../engine/layout'

function roundedShape(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r)
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r)
  s.quadraticCurveTo(x, y, x + r, y)
  return s
}

function faceGeometry(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 6)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h)
  }
  uv.needsUpdate = true
  return g
}

let cached: ReturnType<typeof build> | null = null

function build() {
  const r = 0.04
  const face = faceGeometry(CARD_W, CARD_H, r)
  const edge = new THREE.ExtrudeGeometry(roundedShape(CARD_W, CARD_H, r), {
    depth: CARD_T,
    bevelEnabled: false,
    curveSegments: 6,
  })
  edge.translate(0, 0, -CARD_T / 2)
  const outline = faceGeometry(CARD_W + 0.09, CARD_H + 0.09, r + 0.04)
  const edgeMat = new THREE.MeshStandardMaterial({ color: '#d9d2c5', roughness: 0.6 })
  return { face, edge, outline, edgeMat }
}

export function cardGeometry() {
  if (!cached) cached = build()
  return cached
}
