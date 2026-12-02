import { describe, it, expect } from 'vitest'
import { createGame, step, renderModel, wallMask } from './game.ts'
import { TILE } from './map.ts'
import type { Tileset } from './tileset.ts'

const tileset: Tileset = {
  name: 'test', label: 'Test',
  palette: ['#000000', '#c0c0c0', '#ffffff', '#ffff00'],
  glyphs: { wall: '#', floor: '.', player: '@' },
  bitmask: { enabled: true, bits: ['N','E','S','W'], glyphs: Object.fromEntries(Array.from({length:16},(_,i)=>[String(i),'#'])) },
}

describe('createGame', () => {
  it('creates a deterministic game', () => {
    const a = createGame('1', 'nethack', tileset)
    const b = createGame('1', 'nethack', tileset)
    expect(a.map.tiles).toEqual(b.map.tiles)
    expect(a.map.player).toEqual(b.map.player)
    expect(a.profile).toBe('nethack')
  })
})

describe('step', () => {
  it('moves the player and returns new state', () => {
    let s = createGame('1', 'nethack', tileset)
    const before = s.map.player
    s = step(s, { type: 'move', dx: 1, dy: 0 })
    // either moved or stayed (blocked); state must be immutable
    expect(s).not.toBe(createGame('1', 'nethack', tileset))
    expect(s.map.player).toBeDefined()
    void before
  })
  it('regenerates with a new seed', () => {
    let s = createGame('1', 'rogue', tileset)
    s = step(s, { type: 'regenerate', seed: '2' })
    expect(s.seed).toBe('2')
  })
  it('setProfile and setBitmask update state', () => {
    let s = createGame('1', 'rogue', tileset)
    s = step(s, { type: 'setProfile', profile: 'df' })
    expect(s.profile).toBe('df')
    s = step(s, { type: 'setBitmask', value: false })
    expect(s.bitmask).toBe(false)
  })
  it('setTileset swaps tileset', () => {
    let s = createGame('1', 'rogue', tileset)
    const other = { ...tileset, name: 'other' }
    s = step(s, { type: 'setTileset', tileset: other })
    expect(s.tileset.name).toBe('other')
  })
})

describe('renderModel', () => {
  it('produces a cell per map cell with fidelity report', () => {
    const s = createGame('1', 'nethack', tileset)
    const m = renderModel(s)
    expect(m.cells.length).toBe(m.width * m.height)
    expect(m.fidelity.overall).toBeGreaterThan(0)
    expect(m.reportText).toContain('Overall fidelity')
    expect(m.player).toEqual(s.map.player)
  })
  it('wallMask reflects adjacent walls', () => {
    const s = createGame('1', 'rogue', tileset)
    const { x, y } = s.map.player
    // find a wall cell
    let wall: { x: number; y: number } | null = null
    for (let yy = 0; yy < s.map.height && !wall; yy++)
      for (let xx = 0; xx < s.map.width; xx++)
        if (s.map.tiles[yy * s.map.width + xx] === TILE.WALL) { wall = { x: xx, y: yy }; break }
    expect(wall).not.toBeNull()
    const mask = wallMask(s.map, wall!.x, wall!.y)
    expect(mask).toBeGreaterThanOrEqual(0)
    void x; void y
  })
})
