/** Sequence board geometry: 10×10 cells, shared by the 3D board and the lessons that place chips on it. */
export const BOARD_SIZE = 4.4
export const BOARD_CELL = (BOARD_SIZE * (2048 - 80)) / 2048 / 10

/** World position of a board cell centre for a board placed at `origin` and drawn at `scale`. */
export function boardCell(origin: [number, number, number], index: number, scale = 1): [number, number, number] {
  const col = index % 10
  const r = Math.floor(index / 10)
  const c = BOARD_CELL * scale
  return [origin[0] - (c * 10) / 2 + c * (col + 0.5), origin[1] + 0.1 * scale, origin[2] - (c * 10) / 2 + c * (r + 0.5)]
}
