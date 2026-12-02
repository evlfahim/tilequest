import { describe, it, expect } from 'vitest'
import { generateMap, TILE, type MapData } from './map.ts'
import { getProfile, canMove, applyMove, computeFov, PROFILES } from './rules.ts'

function makeMap(width: number, height: number, walls: [number, number][], player: { x: number; y: number }): MapData {
  const tiles = new Uint8Array(width * height).fill(TILE.FLOOR)
  for (const [x, y] of walls) tiles[y * width + x] = TILE.WALL
  tiles[player.y * width + player.x] = TILE.PLAYER
  return { width, height, tiles, rooms: [], player: { ...player } }
}

describe('profiles', () => {
  it('defines rogue, nethack, df', () => {
    expect(Object.keys(PROFILES).sort()).toEqual(['df', 'nethack', 'rogue'])
  })
  it('throws on unknown profile', () => {
    expect(() => getProfile('nope')).toThrow()
  })
})

describe('diagonal movement rules', () => {
  it('rogue blocks diagonal when an orthogonal neighbor is wall', () => {
    // player at (2,2), wall at (3,2); diagonal to (3,3) blocked
    const map = makeMap(5, 5, [[3, 2]], { x: 2, y: 2 })
    const rogue = getProfile('rogue')
    expect(canMove(map, 2, 2, 1, 1, rogue)).toBe(false)
  })
  it('nethack allows diagonal when any orthogonal neighbor is open', () => {
    const map = makeMap(5, 5, [[3, 2]], { x: 2, y: 2 })
    const nethack = getProfile('nethack')
    expect(canMove(map, 2, 2, 1, 1, nethack)).toBe(true)
  })
  it('df disallows diagonals entirely', () => {
    const map = makeMap(5, 5, [], { x: 2, y: 2 })
    const df = getProfile('df')
    expect(canMove(map, 2, 2, 1, 1, df)).toBe(false)
    expect(canMove(map, 2, 2, 1, 0, df)).toBe(true)
  })
})

describe('wall sliding', () => {
  it('nethack slides diagonally into a wall', () => {
    // wall at (3,2) and (2,3); diagonal (3,3) open but both orthogonals blocked? use one blocked
    const map = makeMap(5, 5, [[3, 2]], { x: 2, y: 2 })
    const nethack = getProfile('nethack')
    // diagonal (1,1): target (3,3) open, any-orthogonal open (0,1) open -> moves diagonally, no slide
    const r1 = applyMove(map, 1, 1, nethack)
    expect(r1.result.moved).toBe(true)
    expect(r1.result.slid).toBe(false)
  })
  it('nethack slides when diagonal blocked by both orthogonals', () => {
    const map = makeMap(5, 5, [[3, 3]], { x: 2, y: 2 })
    const nethack = getProfile('nethack')
    // diagonal (1,1): target (3,3) is wall -> blocked; orthogonal (3,2) open -> slide along x
    const r = applyMove(map, 1, 1, nethack)
    expect(r.result.moved).toBe(true)
    expect(r.result.slid).toBe(true)
    expect(r.map.player).toEqual({ x: 3, y: 2 })
  })
  it('rogue does not slide', () => {
    const map = makeMap(5, 5, [[3, 2], [2, 3]], { x: 2, y: 2 })
    const rogue = getProfile('rogue')
    const r = applyMove(map, 1, 1, rogue)
    expect(r.result.moved).toBe(false)
  })
})

describe('FOV', () => {
  it('radius FOV sees player and blocks at walls', () => {
    const map = makeMap(7, 7, [[4, 3]], { x: 2, y: 3 })
    const rogue = getProfile('rogue')
    const fov = computeFov(map, rogue)
    expect(fov[3 * 7 + 2]).toBe(1)
    expect(fov[3 * 7 + 3]).toBe(1) // adjacent
    expect(fov[3 * 7 + 5]).toBe(0) // behind wall
  })
  it('deterministic on generated map', () => {
    const map = generateMap('seed-fov')
    const nethack = getProfile('nethack')
    const a = computeFov(map, nethack)
    const b = computeFov(map, nethack)
    expect(Array.from(a)).toEqual(Array.from(b))
    expect(a.reduce((s, v) => s + v, 0)).toBeGreaterThan(0)
  })
})
