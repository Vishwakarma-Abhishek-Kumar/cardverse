/**
 * Procedural card faces. Every card face in CARDVERSE is drawn here on a canvas and cached
 * as a GPU texture, so no image assets are needed and every game shares one card model.
 *
 * Face keys:
 *   'S-A' … 'C-K'          standard playing cards
 *   'JOKER', 'BACK'        joker and the standard back
 *   'C:<color>:<value>'    colour-matching cards (classic)       back: 'CBACK'
 *   'F:L:<color>:<value>'  double-sided cards, Light side
 *   'F:D:<color>:<value>'  double-sided cards, Dark side
 *   'N:<color>:<value>'    no-mercy colour cards                 back: 'NBACK'
 */
import * as THREE from 'three'

export const TEX_W = 320
export const TEX_H = 448
const R = 22

const RED = '#b3192e'
const BLACK = '#17181d'
const IVORY = '#fbf7ee'

export const COLOR_HEX: Record<string, string> = {
  red: '#e0393e',
  yellow: '#f2bd27',
  green: '#2f9e4f',
  blue: '#2563d4',
  pink: '#e8458b',
  teal: '#11a39c',
  orange: '#f07a18',
  purple: '#7a3fd1',
  wild: '#1a1a1f',
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// ---------------------------------------------------------------- suits

export function suitPath(suit: string): Path2D {
  const p = new Path2D()
  if (suit === 'H') {
    p.moveTo(0, 0.95)
    p.bezierCurveTo(0.35, 0.55, 1.05, 0.2, 0.95, -0.3)
    p.bezierCurveTo(0.85, -0.85, 0.15, -0.9, 0, -0.45)
    p.bezierCurveTo(-0.15, -0.9, -0.85, -0.85, -0.95, -0.3)
    p.bezierCurveTo(-1.05, 0.2, -0.35, 0.55, 0, 0.95)
  } else if (suit === 'D') {
    p.moveTo(0, -1)
    p.quadraticCurveTo(0.35, -0.4, 0.75, 0)
    p.quadraticCurveTo(0.35, 0.4, 0, 1)
    p.quadraticCurveTo(-0.35, 0.4, -0.75, 0)
    p.quadraticCurveTo(-0.35, -0.4, 0, -1)
  } else if (suit === 'S') {
    p.moveTo(0, -1)
    p.bezierCurveTo(0.35, -0.55, 1.05, -0.25, 0.95, 0.25)
    p.bezierCurveTo(0.85, 0.7, 0.3, 0.75, 0.08, 0.4)
    p.lineTo(0.28, 0.95)
    p.lineTo(-0.28, 0.95)
    p.lineTo(-0.08, 0.4)
    p.bezierCurveTo(-0.3, 0.75, -0.85, 0.7, -0.95, 0.25)
    p.bezierCurveTo(-1.05, -0.25, -0.35, -0.55, 0, -1)
  } else {
    p.arc(0, -0.48, 0.4, 0, Math.PI * 2)
    p.moveTo(-0.08, 0.12)
    p.arc(-0.5, 0.12, 0.4, 0, Math.PI * 2)
    p.moveTo(0.9, 0.12)
    p.arc(0.5, 0.12, 0.4, 0, Math.PI * 2)
    p.moveTo(0, 0)
    p.lineTo(0.3, 0.95)
    p.lineTo(-0.3, 0.95)
    p.closePath()
  }
  return p
}

export function drawSuit(ctx: CanvasRenderingContext2D, suit: string, x: number, y: number, size: number, flip = false) {
  ctx.save()
  ctx.translate(x, y)
  if (flip) ctx.rotate(Math.PI)
  ctx.scale(size / 2, size / 2)
  ctx.fillStyle = suit === 'H' || suit === 'D' ? RED : BLACK
  ctx.fill(suitPath(suit))
  ctx.restore()
}

// ---------------------------------------------------------------- standard cards

const PIPS: Record<string, [number, number][]> = {
  '2': [[0.5, 0], [0.5, 1]],
  '3': [[0.5, 0], [0.5, 0.5], [0.5, 1]],
  '4': [[0, 0], [1, 0], [0, 1], [1, 1]],
  '5': [[0, 0], [1, 0], [0.5, 0.5], [0, 1], [1, 1]],
  '6': [[0, 0], [1, 0], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '7': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0, 1], [1, 1]],
  '8': [[0, 0], [1, 0], [0.5, 0.25], [0, 0.5], [1, 0.5], [0.5, 0.75], [0, 1], [1, 1]],
  '9': [[0, 0], [1, 0], [0, 1 / 3], [1, 1 / 3], [0.5, 0.5], [0, 2 / 3], [1, 2 / 3], [0, 1], [1, 1]],
  '10': [[0, 0], [1, 0], [0.5, 1 / 6], [0, 1 / 3], [1, 1 / 3], [0, 2 / 3], [1, 2 / 3], [0.5, 5 / 6], [0, 1], [1, 1]],
}

function cardBase(ctx: CanvasRenderingContext2D, fill = IVORY) {
  ctx.clearRect(0, 0, TEX_W, TEX_H)
  roundRect(ctx, 0, 0, TEX_W, TEX_H, R)
  ctx.fillStyle = fill
  ctx.fill()
}

function corner(ctx: CanvasRenderingContext2D, text: string, suit: string | null, color: string) {
  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(TEX_W, TEX_H)
      ctx.rotate(Math.PI)
    }
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.font = `bold ${text.length > 1 ? 46 : 54}px Georgia, 'Times New Roman', serif`
    ctx.fillText(text, 36, 16)
    if (suit) drawSuit(ctx, suit, 36, 96, 34)
    ctx.restore()
  }
}

function drawStandard(ctx: CanvasRenderingContext2D, suit: string, rank: string) {
  cardBase(ctx)
  const color = suit === 'H' || suit === 'D' ? RED : BLACK
  corner(ctx, rank, suit, color)

  if (rank === 'A') {
    drawSuit(ctx, suit, TEX_W / 2, TEX_H / 2, suit === 'S' ? 150 : 120)
    ctx.strokeStyle = 'rgba(180,150,90,0.55)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(TEX_W / 2, TEX_H / 2, 96, 0, Math.PI * 2)
    ctx.stroke()
    return
  }
  if (rank === 'J' || rank === 'Q' || rank === 'K') {
    drawCourt(ctx, suit, rank, color)
    return
  }
  const left = 98
  const right = TEX_W - 98
  const top = 82
  const bottom = TEX_H - 82
  for (const [px, py] of PIPS[rank]) {
    const x = left + (right - left) * px
    const y = top + (bottom - top) * py
    drawSuit(ctx, suit, x, y, 58, py > 0.5)
  }
}

function drawCourt(ctx: CanvasRenderingContext2D, suit: string, rank: string, color: string) {
  const fx = 66
  const fy = 62
  const fw = TEX_W - fx * 2
  const fh = TEX_H - fy * 2
  const grad = ctx.createLinearGradient(0, fy, 0, fy + fh)
  grad.addColorStop(0, '#f6ead0')
  grad.addColorStop(0.5, '#fffaf0')
  grad.addColorStop(1, '#f6ead0')
  roundRect(ctx, fx, fy, fw, fh, 10)
  ctx.fillStyle = grad
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = color
  ctx.stroke()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#c9a45c'
  roundRect(ctx, fx + 7, fy + 7, fw - 14, fh - 14, 7)
  ctx.stroke()

  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(TEX_W, TEX_H)
      ctx.rotate(Math.PI)
    }
    ctx.beginPath()
    ctx.rect(fx, fy, fw, fh / 2)
    ctx.clip()
    const cx = TEX_W / 2
    // headwear
    ctx.fillStyle = '#d4a63c'
    ctx.strokeStyle = '#7a5a18'
    ctx.lineWidth = 2
    ctx.beginPath()
    if (rank === 'K') {
      ctx.moveTo(cx - 46, fy + 70)
      ctx.lineTo(cx - 50, fy + 26)
      ctx.lineTo(cx - 25, fy + 48)
      ctx.lineTo(cx, fy + 18)
      ctx.lineTo(cx + 25, fy + 48)
      ctx.lineTo(cx + 50, fy + 26)
      ctx.lineTo(cx + 46, fy + 70)
      ctx.closePath()
    } else if (rank === 'Q') {
      ctx.moveTo(cx - 44, fy + 70)
      ctx.quadraticCurveTo(cx - 40, fy + 30, cx, fy + 26)
      ctx.quadraticCurveTo(cx + 40, fy + 30, cx + 44, fy + 70)
      ctx.closePath()
    } else {
      ctx.moveTo(cx - 44, fy + 72)
      ctx.quadraticCurveTo(cx - 30, fy + 34, cx + 10, fy + 36)
      ctx.quadraticCurveTo(cx + 48, fy + 40, cx + 44, fy + 72)
      ctx.closePath()
    }
    ctx.fill()
    ctx.stroke()
    if (rank === 'Q') {
      for (const dx of [-24, 0, 24]) {
        ctx.beginPath()
        ctx.arc(cx + dx, fy + 46, 5, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill()
      }
    }
    if (rank === 'J') {
      ctx.beginPath()
      ctx.moveTo(cx + 30, fy + 40)
      ctx.quadraticCurveTo(cx + 70, fy + 10, cx + 60, fy + 60)
      ctx.strokeStyle = color
      ctx.lineWidth = 4
      ctx.stroke()
    }
    // face
    ctx.beginPath()
    ctx.ellipse(cx, fy + 100, 30, 34, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#f2d2b0'
    ctx.fill()
    ctx.strokeStyle = '#8a6a4a'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#3a2a1a'
    ctx.beginPath()
    ctx.arc(cx - 11, fy + 96, 3, 0, Math.PI * 2)
    ctx.arc(cx + 11, fy + 96, 3, 0, Math.PI * 2)
    ctx.fill()
    if (rank === 'K') {
      ctx.beginPath()
      ctx.moveTo(cx - 24, fy + 112)
      ctx.quadraticCurveTo(cx, fy + 150, cx + 24, fy + 112)
      ctx.fillStyle = '#6b4a2a'
      ctx.fill()
    }
    // robe
    ctx.beginPath()
    ctx.moveTo(cx - 70, fy + fh / 2)
    ctx.quadraticCurveTo(cx - 60, fy + 136, cx, fy + 132)
    ctx.quadraticCurveTo(cx + 60, fy + 136, cx + 70, fy + fh / 2)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
    ctx.fillStyle = '#d4a63c'
    ctx.fillRect(cx - 6, fy + 134, 12, fh / 2 - 72)
    drawSuit(ctx, suit, cx - 44, fy + 40, 26)
    ctx.restore()
  }
  // centre divider and letter
  ctx.strokeStyle = '#c9a45c'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(fx + 10, TEX_H / 2)
  ctx.lineTo(fx + fw - 10, TEX_H / 2)
  ctx.stroke()
}

function drawJoker(ctx: CanvasRenderingContext2D) {
  cardBase(ctx)
  ctx.fillStyle = '#6b1fa3'
  ctx.font = "bold 30px Georgia, 'Times New Roman', serif"
  ctx.textAlign = 'center'
  const letters = 'JOKER'
  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(TEX_W, TEX_H)
      ctx.rotate(Math.PI)
    }
    letters.split('').forEach((ch, i) => ctx.fillText(ch, 30, 44 + i * 30))
    ctx.restore()
  }
  const cx = TEX_W / 2
  const cy = TEX_H / 2
  const cols = ['#e0393e', '#2563d4', '#f2bd27']
  cols.forEach((c, i) => {
    const a = -Math.PI / 2 + (i - 1) * 0.75
    ctx.beginPath()
    ctx.moveTo(cx - 40, cy - 10)
    ctx.quadraticCurveTo(cx + Math.cos(a) * 60, cy - 70 + Math.sin(a) * 30, cx + Math.cos(a) * 95, cy - 40 + Math.sin(a) * 70)
    ctx.quadraticCurveTo(cx + Math.cos(a) * 30, cy - 30, cx + 40, cy - 10)
    ctx.closePath()
    ctx.fillStyle = c
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx + Math.cos(a) * 95, cy - 40 + Math.sin(a) * 70, 10, 0, Math.PI * 2)
    ctx.fillStyle = '#d4a63c'
    ctx.fill()
  })
  ctx.beginPath()
  ctx.ellipse(cx, cy + 25, 42, 46, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#f2d2b0'
  ctx.fill()
  ctx.fillStyle = '#17181d'
  ctx.beginPath()
  ctx.arc(cx - 14, cy + 16, 4, 0, Math.PI * 2)
  ctx.arc(cx + 14, cy + 16, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, cy + 34, 18, 0.15 * Math.PI, 0.85 * Math.PI)
  ctx.strokeStyle = '#b3192e'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.font = "bold 40px Georgia, serif"
  ctx.fillStyle = '#6b1fa3'
  ctx.fillText('★', cx, cy + 130)
}

/** "The Deck" back: near-black ground, fine vermilion engraving, a cut-diamond medallion. */
function drawNoirBack(ctx: CanvasRenderingContext2D) {
  cardBase(ctx, '#121015')
  const cx = TEX_W / 2
  const cy = TEX_H / 2
  ctx.strokeStyle = '#ff4a1c'
  ctx.lineWidth = 2
  roundRect(ctx, 18, 18, TEX_W - 36, TEX_H - 36, 12)
  ctx.stroke()
  ctx.globalAlpha = 0.35
  roundRect(ctx, 28, 28, TEX_W - 56, TEX_H - 56, 8)
  ctx.stroke()
  ctx.save()
  roundRect(ctx, 28, 28, TEX_W - 56, TEX_H - 56, 8)
  ctx.clip()
  ctx.globalAlpha = 0.14
  ctx.lineWidth = 1.2
  for (let r = 20; r < 340; r += 14) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  ctx.globalAlpha = 1
  const d = (k: number) => {
    ctx.beginPath()
    ctx.moveTo(cx, cy - k * 1.45)
    ctx.lineTo(cx + k, cy)
    ctx.lineTo(cx, cy + k * 1.45)
    ctx.lineTo(cx - k, cy)
    ctx.closePath()
  }
  d(54)
  ctx.fillStyle = '#121015'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.stroke()
  d(30)
  ctx.fillStyle = '#ff4a1c'
  ctx.fill()
}

/** Dark-ink outline around every face: the Mela signature, and it separates cards on the felt. */
function inkOutline(ctx: CanvasRenderingContext2D) {
  roundRect(ctx, 3, 3, TEX_W - 6, TEX_H - 6, R - 2)
  ctx.lineWidth = 6
  ctx.strokeStyle = 'rgba(11,10,13,0.85)'
  ctx.stroke()
}

// ---------------------------------------------------------------- colour cards

interface ColorStyle {
  border: string
  accent?: string
}

function quadrantDisc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, cols: string[]) {
  cols.forEach((c, i) => {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.arc(x, y, r, (i * Math.PI) / 2 - Math.PI / 2, ((i + 1) * Math.PI) / 2 - Math.PI / 2)
    ctx.closePath()
    ctx.fillStyle = c
    ctx.fill()
  })
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = r * 0.08
  ctx.stroke()
}

function arrowsGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = s * 0.16
  ctx.lineCap = 'round'
  for (const rot of [0, Math.PI]) {
    ctx.save()
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.arc(0, 0, s * 0.55, Math.PI * 1.1, Math.PI * 1.85)
    ctx.stroke()
    const ax = Math.cos(Math.PI * 1.85) * s * 0.55
    const ay = Math.sin(Math.PI * 1.85) * s * 0.55
    ctx.beginPath()
    ctx.moveTo(ax + s * 0.22, ay + s * 0.02)
    ctx.lineTo(ax - s * 0.1, ay - s * 0.2)
    ctx.lineTo(ax - s * 0.08, ay + s * 0.2)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function skipGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = s * 0.16
  ctx.beginPath()
  ctx.arc(x, y, s * 0.5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(x - s * 0.35, y + s * 0.35)
  ctx.lineTo(x + s * 0.35, y - s * 0.35)
  ctx.stroke()
  ctx.restore()
}

function stackGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ;[-1, 0, 1].forEach((i) => {
    ctx.save()
    ctx.rotate(i * 0.25)
    roundRect(ctx, -s * 0.28, -s * 0.42, s * 0.56, s * 0.84, s * 0.08)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = s * 0.05
    ctx.stroke()
    ctx.restore()
  })
  ctx.restore()
}

function text(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, fill: string, stroke?: string) {
  ctx.font = `900 ${size}px 'Arial Black', Arial, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (stroke) {
    ctx.lineWidth = size * 0.12
    ctx.strokeStyle = stroke
    ctx.lineJoin = 'round'
    ctx.strokeText(t, x, y)
  }
  ctx.fillStyle = fill
  ctx.fillText(t, x, y)
}

/** Draw the glyph for a colour-card value at (x,y) with size s. */
function glyph(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, s: number, ink: string, wildCols: string[]) {
  const plus = value.match(/^(?:wild)?(?:draw|wild)?(\d+)$/)
  if (/^\d$/.test(value)) {
    text(ctx, value, x, y, s * 1.15, ink, s > 60 ? '#00000055' : undefined)
    if (value === '6' || value === '9') {
      ctx.fillStyle = ink
      ctx.fillRect(x - s * 0.28, y + s * 0.5, s * 0.56, s * 0.07)
    }
    return
  }
  switch (value) {
    case 'skip':
      return skipGlyph(ctx, x, y, s, ink)
    case 'skipall':
      skipGlyph(ctx, x, y - s * 0.1, s * 0.8, ink)
      return text(ctx, 'ALL', x, y + s * 0.52, s * 0.3, ink)
    case 'reverse':
      return arrowsGlyph(ctx, x, y, s, ink)
    case 'flip':
      arrowsGlyph(ctx, x, y - s * 0.1, s * 0.75, ink)
      return text(ctx, 'FLIP', x, y + s * 0.5, s * 0.3, ink)
    case 'discardall':
      stackGlyph(ctx, x, y - s * 0.1, s * 0.8, ink)
      return text(ctx, 'ALL', x, y + s * 0.5, s * 0.3, ink)
    case 'wild':
      return quadrantDisc(ctx, x, y, s * 0.55, wildCols)
    case 'roulette':
      quadrantDisc(ctx, x, y, s * 0.55, wildCols)
      return text(ctx, '?', x, y, s * 0.6, '#fff', '#000')
    case 'wildcolor':
      quadrantDisc(ctx, x, y, s * 0.55, wildCols)
      return text(ctx, '+?', x, y, s * 0.42, '#fff', '#000')
    case 'wildrev4':
      quadrantDisc(ctx, x, y, s * 0.55, wildCols)
      arrowsGlyph(ctx, x, y, s * 0.5, '#fff')
      return text(ctx, '+4', x, y + s * 0.42, s * 0.34, '#fff', '#000')
  }
  if (value.startsWith('wild') && plus) {
    quadrantDisc(ctx, x, y, s * 0.55, wildCols)
    return text(ctx, `+${plus[1]}`, x, y, s * 0.46, '#fff', '#000')
  }
  if (plus) return text(ctx, `+${plus[1]}`, x, y, s * 0.62, ink, s > 60 ? '#00000055' : undefined)
  text(ctx, value.toUpperCase().slice(0, 4), x, y, s * 0.35, ink)
}

function drawColorCard(ctx: CanvasRenderingContext2D, color: string, value: string, style: ColorStyle, wildCols: string[]) {
  cardBase(ctx, style.border)
  const bg = COLOR_HEX[color] ?? '#444'
  const inset = 16
  roundRect(ctx, inset, inset, TEX_W - inset * 2, TEX_H - inset * 2, 14)
  ctx.fillStyle = bg
  ctx.fill()
  if (style.accent) {
    ctx.strokeStyle = style.accent
    ctx.lineWidth = 5
    roundRect(ctx, inset + 6, inset + 6, TEX_W - (inset + 6) * 2, TEX_H - (inset + 6) * 2, 10)
    ctx.stroke()
  }
  // soft diagonal sheen
  const sheen = ctx.createLinearGradient(0, 0, TEX_W, TEX_H)
  sheen.addColorStop(0, 'rgba(255,255,255,0.18)')
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)')
  sheen.addColorStop(1, 'rgba(0,0,0,0.15)')
  roundRect(ctx, inset, inset, TEX_W - inset * 2, TEX_H - inset * 2, 14)
  ctx.fillStyle = sheen
  ctx.fill()
  // central ring window
  const cx = TEX_W / 2
  const cy = TEX_H / 2
  ctx.beginPath()
  ctx.arc(cx, cy, 104, 0, Math.PI * 2)
  ctx.fillStyle = color === 'wild' ? '#26262c' : 'rgba(255,255,255,0.95)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cx, cy, 90, 0, Math.PI * 2)
  ctx.fillStyle = color === 'wild' ? '#111' : bg
  ctx.fill()
  const ink = '#fff'
  glyph(ctx, value, cx, cy, 120, ink, wildCols)
  // corners
  for (const flip of [false, true]) {
    ctx.save()
    if (flip) {
      ctx.translate(TEX_W, TEX_H)
      ctx.rotate(Math.PI)
    }
    glyph(ctx, value, 52, 56, 46, ink, wildCols)
    ctx.restore()
  }
}

function drawColorBack(ctx: CanvasRenderingContext2D, ring: string[], label: string, base = '#141418') {
  cardBase(ctx, base)
  const cx = TEX_W / 2
  const cy = TEX_H / 2
  ring.forEach((c, i) => {
    ctx.beginPath()
    ctx.arc(cx, cy, 120, (i * Math.PI * 2) / ring.length, ((i + 1) * Math.PI * 2) / ring.length)
    ctx.lineWidth = 26
    ctx.strokeStyle = c
    ctx.stroke()
  })
  ctx.beginPath()
  ctx.arc(cx, cy, 98, 0, Math.PI * 2)
  ctx.fillStyle = '#0c0c0f'
  ctx.fill()
  text(ctx, 'CV', cx, cy - 8, 74, '#f3ead8')
  ctx.font = "bold 20px Arial, sans-serif"
  ctx.fillStyle = '#d4af6a'
  ctx.textAlign = 'center'
  ctx.fillText(label, cx, cy + 48)
}

// ---------------------------------------------------------------- dispatcher

export function drawFace(ctx: CanvasRenderingContext2D, key: string) {
  ctx.save()
  if (key === 'BACK' || key === 'NOIR') drawNoirBack(ctx)
  else if (key === 'JOKER') drawJoker(ctx)
  else if (key === 'CBACK') drawColorBack(ctx, ['#e0393e', '#f2bd27', '#2f9e4f', '#2563d4'], 'COLOR')
  else if (key === 'NBACK') drawColorBack(ctx, ['#e0393e', '#17181d', '#e0393e', '#17181d'], 'NO MERCY', '#1d0a0a')
  else if (key.startsWith('C:')) {
    const [, color, value] = key.split(':')
    drawColorCard(ctx, color, value, { border: '#fdfdfb' }, ['#e0393e', '#2563d4', '#2f9e4f', '#f2bd27'])
  } else if (key.startsWith('F:')) {
    const [, side, color, value] = key.split(':')
    const dark = side === 'D'
    drawColorCard(
      ctx,
      color,
      value,
      dark ? { border: '#121214', accent: '#ffffff22' } : { border: '#fdfdfb' },
      dark ? ['#e8458b', '#11a39c', '#f07a18', '#7a3fd1'] : ['#e0393e', '#2563d4', '#2f9e4f', '#f2bd27'],
    )
  } else if (key.startsWith('N:')) {
    const [, color, value] = key.split(':')
    drawColorCard(ctx, color, value, { border: '#141414', accent: '#e0393e' }, ['#e0393e', '#2563d4', '#2f9e4f', '#f2bd27'])
  } else {
    const [suit, rank] = key.split('-')
    drawStandard(ctx, suit, rank)
  }
  inkOutline(ctx)
  ctx.restore()
}

const cache = new Map<string, THREE.CanvasTexture>()

/** Cached GPU texture for a face key. */
export function getFaceTexture(key: string): THREE.CanvasTexture {
  const hit = cache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = TEX_W
  canvas.height = TEX_H
  const ctx = canvas.getContext('2d')!
  drawFace(ctx, key)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  cache.set(key, tex)
  return tex
}

/** Data URL for a face (used by the 2D fallback and DOM thumbnails). */
const urlCache = new Map<string, string>()
export function getFaceDataUrl(key: string): string {
  const hit = urlCache.get(key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = TEX_W / 2
  canvas.height = TEX_H / 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(0.5, 0.5)
  drawFace(ctx, key)
  const url = canvas.toDataURL('image/png')
  urlCache.set(key, url)
  return url
}

/** Generic round texture used for chips, tokens and the dealer button. */
const discCache = new Map<string, THREE.CanvasTexture>()
export function getDiscTexture(kind: 'chip' | 'token' | 'dealer', color: string): THREE.CanvasTexture {
  const key = `${kind}:${color}`
  const hit = discCache.get(key)
  if (hit) return hit
  const S = 256
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d')!
  const c = S / 2
  ctx.beginPath()
  ctx.arc(c, c, c, 0, Math.PI * 2)
  ctx.fillStyle = kind === 'dealer' ? '#f7f3ea' : color
  ctx.fill()
  if (kind === 'chip') {
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.arc(c, c, c - 14, (i * Math.PI) / 4, (i * Math.PI) / 4 + 0.32)
      ctx.lineWidth = 26
      ctx.strokeStyle = '#f7f3ea'
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(c, c, c * 0.55, 0, Math.PI * 2)
    ctx.lineWidth = 4
    ctx.setLineDash([10, 8])
    ctx.strokeStyle = '#f7f3ea'
    ctx.stroke()
    ctx.setLineDash([])
  } else if (kind === 'token') {
    ctx.beginPath()
    ctx.arc(c, c, c * 0.72, 0, Math.PI * 2)
    ctx.lineWidth = 10
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(c, c, c * 0.35, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(c, c, c - 10, 0, Math.PI * 2)
    ctx.lineWidth = 6
    ctx.strokeStyle = '#17181d'
    ctx.stroke()
    text(ctx, 'D', c, c - 8, 120, '#17181d')
    ctx.font = 'bold 26px Arial, sans-serif'
    ctx.fillStyle = '#17181d'
    ctx.fillText('DEALER', c, c + 72)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  discCache.set(key, tex)
  return tex
}

/** Sequence-style board: 10×10 grid of miniature card faces. 'FREE' marks corner spaces. */
export function getBoardTexture(layout: string[]): THREE.CanvasTexture {
  const S = 2048
  const canvas = document.createElement('canvas')
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#123a2c'
  ctx.fillRect(0, 0, S, S)
  const pad = 40
  const cell = (S - pad * 2) / 10
  layout.forEach((key, i) => {
    const col = i % 10
    const rowI = Math.floor(i / 10)
    const x = pad + col * cell
    const y = pad + rowI * cell
    ctx.save()
    roundRect(ctx, x + 6, y + 6, cell - 12, cell - 12, 12)
    ctx.fillStyle = key === 'FREE' ? '#1d1d22' : IVORY
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = '#c9a45c'
    ctx.stroke()
    if (key === 'FREE') {
      ctx.fillStyle = '#d4af6a'
      ctx.font = 'bold 90px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('★', x + cell / 2, y + cell / 2 - 10)
      ctx.font = 'bold 26px Arial, sans-serif'
      ctx.fillText('FREE', x + cell / 2, y + cell - 34)
    } else {
      const [suit, rank] = key.split('-')
      const color = suit === 'H' || suit === 'D' ? RED : BLACK
      ctx.fillStyle = color
      ctx.font = `bold ${rank.length > 1 ? 64 : 74}px Georgia, serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(rank, x + cell / 2, y + cell * 0.36)
      drawSuit(ctx, suit, x + cell / 2, y + cell * 0.72, 54)
    }
    ctx.restore()
  })
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

/** Wood grain for the table rim. */
let woodTex: THREE.CanvasTexture | null = null
export function getWoodTexture(): THREE.CanvasTexture {
  if (woodTex) return woodTex
  const W = 1024
  const H = 256
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#5a3418')
  g.addColorStop(1, '#3e220f')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * H
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= W; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.01 + i * 1.7) * 3 + Math.sin(x * 0.043 + i) * 1.5)
    }
    ctx.strokeStyle = `rgba(${i % 3 ? '30,15,5' : '120,72,36'},${0.12 + (i % 5) * 0.03})`
    ctx.lineWidth = 1 + (i % 4)
    ctx.stroke()
  }
  woodTex = new THREE.CanvasTexture(canvas)
  woodTex.colorSpace = THREE.SRGBColorSpace
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping
  return woodTex
}
