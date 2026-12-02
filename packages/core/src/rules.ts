import { TILE, tileAt, type MapData } from './map.ts'

export type ProfileName = 'rogue' | 'nethack' | 'df'

export interface RuleProfile {
  name: ProfileName
  label: string
  diagonals: boolean
  diagonalRule: 'both-orthogonal-open' | 'any-orthogonal-open' | 'none'
  wallSlide: boolean
  fovRadius: number
  fovMode: 'radius' | 'shadowcast'
}

export const PROFILES: Record<ProfileName, RuleProfile> = {
  rogue: {
    name: 'rogue',
    label: 'Rogue-like',
    diagonals: true,
    diagonalRule: 'both-orthogonal-open',
    wallSlide: false,
    fovRadius: 8,
    fovMode: 'radius',
  },
  nethack: {
    name: 'nethack',
    label: 'NetHack-like',
    diagonals: true,
    diagonalRule: 'any-orthogonal-open',
    wallSlide: true,
    fovRadius: 8,
    fovMode: 'radius',
  },
  df: {
    name: 'df',
    label: 'Dwarf Fortress-like',
    diagonals: false,
    diagonalRule: 'none',
    wallSlide: true,
    fovRadius: 6,
    fovMode: 'shadowcast',
  },
}

export function getProfile(name: ProfileName | string): RuleProfile {
  const p = PROFILES[name as ProfileName]
  if (!p) throw new Error(`Unknown rule profile: ${name}`)
  return p
}

export function isWalkable(map: MapData, x: number, y: number): boolean {
  const t = tileAt(map, x, y)
  return t === TILE.FLOOR || t === TILE.PLAYER
}

function orthogonalOpen(map: MapData, x: number, y: number, dx: number, dy: number): boolean {
  return isWalkable(map, x + dx, y + dy)
}

export function canMove(map: MapData, x: number, y: number, dx: number, dy: number, profile: RuleProfile): boolean {
  if (dx === 0 && dy === 0) return false
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return false
  const diagonal = dx !== 0 && dy !== 0
  if (diagonal && !profile.diagonals) return false
  if (!isWalkable(map, x + dx, y + dy)) return false
  if (diagonal && profile.diagonalRule === 'both-orthogonal-open') {
    return orthogonalOpen(map, x, y, dx, 0) && orthogonalOpen(map, x, y, 0, dy)
  }
  if (diagonal && profile.diagonalRule === 'any-orthogonal-open') {
    return orthogonalOpen(map, x, y, dx, 0) || orthogonalOpen(map, x, y, 0, dy)
  }
  return true
}

export interface MoveResult {
  moved: boolean
  dx: number
  dy: number
  slid: boolean
}

export function applyMove(map: MapData, dx: number, dy: number, profile: RuleProfile): { map: MapData; result: MoveResult } {
  const { x, y } = map.player
  if (canMove(map, x, y, dx, dy, profile)) {
    const tiles = new Uint8Array(map.tiles)
    tiles[y * map.width + x] = TILE.FLOOR
    tiles[(y + dy) * map.width + (x + dx)] = TILE.PLAYER
    return { map: { ...map, tiles, player: { x: x + dx, y: y + dy } }, result: { moved: true, dx, dy, slid: false } }
  }
  // Wall slide: diagonal blocked, try sliding along one axis
  if (profile.wallSlide && dx !== 0 && dy !== 0 && canMove(map, x, y, dx, 0, profile)) {
    const tiles = new Uint8Array(map.tiles)
    tiles[y * map.width + x] = TILE.FLOOR
    tiles[y * map.width + (x + dx)] = TILE.PLAYER
    return { map: { ...map, tiles, player: { x: x + dx, y } }, result: { moved: true, dx, dy: 0, slid: true } }
  }
  if (profile.wallSlide && dx !== 0 && dy !== 0 && canMove(map, x, y, 0, dy, profile)) {
    const tiles = new Uint8Array(map.tiles)
    tiles[y * map.width + x] = TILE.FLOOR
    tiles[(y + dy) * map.width + x] = TILE.PLAYER
    return { map: { ...map, tiles, player: { x, y: y + dy } }, result: { moved: true, dx: 0, dy, slid: true } }
  }
  return { map, result: { moved: false, dx: 0, dy: 0, slid: false } }
}

function lineOfSight(map: MapData, x0: number, y0: number, x1: number, y1: number): boolean {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let err = dx - dy
  let x = x0, y = y0
  while (!(x === x1 && y === y1)) {
    const e2 = 2 * err
    if (e2 > -dy) { err -= dy; x += sx }
    if (e2 < dx) { err += dx; y += sy }
    if (x === x1 && y === y1) break
    if (tileAt(map, x, y) === TILE.WALL) return false
  }
  return true
}

export function computeFov(map: MapData, profile: RuleProfile): Uint8Array {
  const visible = new Uint8Array(map.width * map.height)
  const { x: px, y: py } = map.player
  const r = profile.fovRadius
  for (let y = Math.max(0, py - r); y <= Math.min(map.height - 1, py + r); y++) {
    for (let x = Math.max(0, px - r); x <= Math.min(map.width - 1, px + r); x++) {
      const d = Math.max(Math.abs(x - px), Math.abs(y - py))
      if (d > r) continue
      if (x === px && y === py) { visible[y * map.width + x] = 1; continue }
      if (lineOfSight(map, px, py, x, y)) visible[y * map.width + x] = 1
    }
  }
  return visible
}
