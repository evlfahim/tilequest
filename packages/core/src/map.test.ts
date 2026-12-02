import { describe, it, expect } from 'vitest'
import { createRng, hashSeed, generateMap, tileAt, TILE } from './index.ts'

describe('rng', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng(42), b = createRng(42)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })
  it('differs across seeds', () => {
    const a = createRng(1), b = createRng(2)
    const seqA = Array.from({ length: 10 }, () => a())
    const seqB = Array.from({ length: 10 }, () => b())
    expect(seqA).not.toEqual(seqB)
  })
  it('hashSeed is stable', () => {
    expect(hashSeed('tilequest')).toBe(hashSeed('tilequest'))
  })
})

describe('generateMap', () => {
  it('is deterministic for the same seed', () => {
    const m1 = generateMap('seed-1'), m2 = generateMap('seed-1')
    expect(m1.width).toBe(m2.width)
    expect(Array.from(m1.tiles)).toEqual(Array.from(m2.tiles))
    expect(m1.player).toEqual(m2.player)
  })
  it('produces different maps for different seeds', () => {
    const m1 = generateMap('seed-1'), m2 = generateMap('seed-2')
    expect(Array.from(m1.tiles)).not.toEqual(Array.from(m2.tiles))
  })
  it('places the player on a floor tile', () => {
    const m = generateMap('seed-1')
    expect(tileAt(m, m.player.x, m.player.y)).toBe(TILE.PLAYER)
  })
  it('has at least one room and non-wall floor', () => {
    const m = generateMap('seed-1')
    expect(m.rooms.length).toBeGreaterThan(0)
    expect(Array.from(m.tiles).some(t => t === TILE.FLOOR)).toBe(true)
  })
})
