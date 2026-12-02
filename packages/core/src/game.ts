// Game orchestration: createGame / step / renderModel. Pure TypeScript, no DOM.

import { generateMap, TILE, tileAt, type MapData } from './map.ts'
import { applyMove, computeFov, getProfile, type ProfileName } from './rules.ts'
import { bitmaskGlyph, type Tileset } from './tileset.ts'
import { scoreFidelity, formatFidelityReport, type FidelityReport } from './fidelity.ts'

export interface GameState {
  seed: string
  profile: ProfileName
  tileset: Tileset
  bitmask: boolean
  map: MapData
}

export type GameInput =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'regenerate'; seed?: string }
  | { type: 'setProfile'; profile: ProfileName }
  | { type: 'setBitmask'; value: boolean }
  | { type: 'setTileset'; tileset: Tileset }

export function createGame(seed: string | number, profile: ProfileName | string, tileset: Tileset): GameState {
  const p = getProfile(profile)
  return {
    seed: String(seed),
    profile: p.name,
    tileset,
    bitmask: true,
    map: generateMap(seed),
  }
}

export function step(state: GameState, input: GameInput): GameState {
  switch (input.type) {
    case 'move': {
      const profile = getProfile(state.profile)
      const { map, result } = applyMove(state.map, input.dx, input.dy, profile)
      if (!result.moved) return state
      return { ...state, map }
    }
    case 'regenerate': {
      const seed = input.seed !== undefined ? String(input.seed) : state.seed
      return { ...state, seed, map: generateMap(seed) }
    }
    case 'setProfile': {
      const p = getProfile(input.profile)
      return { ...state, profile: p.name }
    }
    case 'setBitmask':
      return { ...state, bitmask: input.value }
    case 'setTileset':
      return { ...state, tileset: input.tileset }
  }
}

export function wallMask(map: MapData, x: number, y: number): number {
  let mask = 0
  if (tileAt(map, x, y - 1) === TILE.WALL) mask |= 1
  if (tileAt(map, x + 1, y) === TILE.WALL) mask |= 2
  if (tileAt(map, x, y + 1) === TILE.WALL) mask |= 4
  if (tileAt(map, x - 1, y) === TILE.WALL) mask |= 8
  return mask
}

export interface CellModel {
  x: number
  y: number
  tile: number
  visible: boolean
  glyph: string
  color: string
  background: string
  alpha: number
}

export interface RenderModel {
  width: number
  height: number
  cells: CellModel[]
  player: { x: number; y: number }
  seed: string
  profile: ProfileName
  tilesetName: string
  bitmask: boolean
  fidelity: FidelityReport
  reportText: string
}

export function renderModel(state: GameState): RenderModel {
  const profile = getProfile(state.profile)
  const tileset = state.tileset
  const fov = computeFov(state.map, profile)
  const palette = tileset.palette
  const wallColor = palette[1] ?? '#c0c0c0'
  const floorColor = palette[2] ?? '#ffffff'
  const playerColor = palette[3] ?? '#ffff00'
  const cells: CellModel[] = []
  for (let y = 0; y < state.map.height; y++) {
    for (let x = 0; x < state.map.width; x++) {
      const i = y * state.map.width + x
      const t = state.map.tiles[i]
      const visible = fov[i] === 1
      if (!visible) {
        cells.push({ x, y, tile: t, visible: false, glyph: '', color: '#0b0b10', background: '#0b0b10', alpha: 1 })
        continue
      }
      if (t === TILE.WALL) {
        const mask = wallMask(state.map, x, y)
        const glyph = state.bitmask && tileset.bitmask.enabled ? bitmaskGlyph(tileset, mask) : tileset.glyphs.wall
        cells.push({ x, y, tile: t, visible: true, glyph, color: wallColor, background: '#1a1a24', alpha: 1 })
      } else if (t === TILE.PLAYER) {
        cells.push({ x, y, tile: t, visible: true, glyph: tileset.glyphs.player, color: playerColor, background: '#1a1a24', alpha: 1 })
      } else {
        cells.push({ x, y, tile: t, visible: true, glyph: tileset.glyphs.floor, color: floorColor, background: '#101018', alpha: 0.55 })
      }
    }
  }
  const fidelity = scoreFidelity(tileset, state.profile)
  return {
    width: state.map.width,
    height: state.map.height,
    cells,
    player: { ...state.map.player },
    seed: state.seed,
    profile: state.profile,
    tilesetName: tileset.name,
    bitmask: state.bitmask,
    fidelity,
    reportText: formatFidelityReport(fidelity),
  }
}
