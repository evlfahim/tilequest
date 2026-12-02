import { describe, it, expect } from 'vitest'
import { replay, stateHash, tilesetHash, hashString } from './replay.ts'
import { createGame, step } from './game.ts'
import type { Tileset } from './tileset.ts'

const tileset: Tileset = {
  name: 'test',
  label: 'Test',
  palette: ['#000000', '#ffffff', '#888888', '#ffff00'],
  glyphs: { wall: '#', floor: '.', player: '@' },
  bitmask: { enabled: true, bits: ['N', 'E', 'S', 'W'], glyphs: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [String(i), '#'])) },
}

describe('replay', () => {
  it('reproduces the same map and final state for identical seed/profile/tileset', () => {
    const inputs = [
      { type: 'move', dx: 1, dy: 0 } as const,
      { type: 'move', dx: 0, dy: 1 } as const,
      { type: 'move', dx: -1, dy: 0 } as const,
    ]
    const a = replay('seed-1', 'nethack', tileset, inputs)
    const b = replay('seed-1', 'nethack', tileset, inputs)
    expect(a.hash).toBe(b.hash)
    expect(a.tilesetHash).toBe(b.tilesetHash)
    expect(a.state.map.tiles).toEqual(b.state.map.tiles)
    expect(a.state.map.player).toEqual(b.state.map.player)
  })

  it('differs across seeds', () => {
    const a = replay('seed-1', 'rogue', tileset, [])
    const b = replay('seed-2', 'rogue', tileset, [])
    expect(a.hash).not.toBe(b.hash)
  })

  it('differs across profiles', () => {
    const a = replay('seed-1', 'rogue', tileset, [])
    const b = replay('seed-1', 'df', tileset, [])
    expect(a.hash).not.toBe(b.hash)
  })

  it('differs across tilesets', () => {
    const other = { ...tileset, name: 'other' }
    const a = replay('seed-1', 'rogue', tileset, [])
    const b = replay('seed-1', 'rogue', other, [])
    expect(a.tilesetHash).not.toBe(b.tilesetHash)
    expect(a.hash).not.toBe(b.hash)
  })

  it('hash is stable and deterministic', () => {
    expect(hashString('hello')).toBe(hashString('hello'))
    expect(hashString('hello')).not.toBe(hashString('world'))
  })

  it('stateHash matches replay hash for the same final state', () => {
    const inputs = [{ type: 'move', dx: 1, dy: 0 } as const]
    const r = replay('seed-9', 'nethack', tileset, inputs)
    let s = createGame('seed-9', 'nethack', tileset)
    for (const i of inputs) s = step(s, i)
    expect(stateHash(s)).toBe(r.hash)
  })

  it('tilesetHash ignores key order', () => {
    const reordered: Tileset = {
      bitmask: { glyphs: { ...tileset.bitmask.glyphs }, bits: [...tileset.bitmask.bits], enabled: true },
      glyphs: { player: '@', floor: '.', wall: '#' },
      palette: [...tileset.palette],
      label: 'Test',
      name: 'test',
    }
    expect(tilesetHash(reordered)).toBe(tilesetHash(tileset))
  })
})
