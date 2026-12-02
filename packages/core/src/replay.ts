// Deterministic replay: seed + profile + tileset hash reproduce the same map and final state.

import { createGame, step, type GameState, type GameInput } from './game.ts'
import type { ProfileName } from './rules.ts'
import type { Tileset } from './tileset.ts'

// FNV-1a 32-bit over a UTF-8-ish string (pure JS, no DOM, no node deps).
export function hashString(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i) & 0xff
    h = Math.imul(h, 0x01000193) >>> 0
    h ^= (s.charCodeAt(i) >> 8) & 0xff
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (typeof v === 'object' && v !== null) {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v as Record<string, unknown>).sort()) {
      out[k] = sortKeys((v as Record<string, unknown>)[k])
    }
    return out
  }
  return v
}

function canonicalTileset(t: Tileset): string {
  return JSON.stringify(sortKeys({
    name: t.name,
    label: t.label,
    palette: t.palette,
    glyphs: t.glyphs,
    bitmask: { enabled: t.bitmask.enabled, bits: t.bitmask.bits, glyphs: t.bitmask.glyphs },
  }))
}

export function tilesetHash(tileset: Tileset): string {
  return hashString(canonicalTileset(tileset))
}

export function stateHash(state: GameState): string {
  const tiles = Array.from(state.map.tiles).join(',')
  const canonical = JSON.stringify({
    seed: state.seed,
    profile: state.profile,
    bitmask: state.bitmask,
    tilesetHash: tilesetHash(state.tileset),
    width: state.map.width,
    height: state.map.height,
    tiles,
    player: state.map.player,
  })
  return hashString(canonical)
}

export interface ReplayResult {
  state: GameState
  hash: string
  tilesetHash: string
  steps: number
}

export function replay(
  seed: string | number,
  profile: ProfileName | string,
  tileset: Tileset,
  inputs: GameInput[] = [],
): ReplayResult {
  let state = createGame(seed, profile, tileset)
  for (const input of inputs) state = step(state, input)
  return { state, hash: stateHash(state), tilesetHash: tilesetHash(state.tileset), steps: inputs.length }
}
