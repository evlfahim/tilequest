import { describe, it, expect } from 'vitest'
import { validateTileset, loadTileset, bitmaskGlyph } from './tileset.ts'
import dfDefault from '../../../data/tilesets/df-default.json' with { type: 'json' }
import rogueClassic from '../../../data/tilesets/rogue-classic.json' with { type: 'json' }
import nethackLike from '../../../data/tilesets/nethack-like.json' with { type: 'json' }

describe('validateTileset', () => {
  it('accepts the bundled df-default tileset', () => {
    const r = validateTileset(dfDefault)
    expect(r.ok).toBe(true)
    expect(r.glyphCoverage).toBe(1)
    expect(r.bitmaskCoverage).toBe(1)
  })
  it('accepts rogue-classic with bitmask disabled', () => {
    const r = validateTileset(rogueClassic)
    expect(r.ok).toBe(true)
    expect(r.bitmaskCoverage).toBe(1)
  })
  it('accepts nethack-like', () => {
    expect(validateTileset(nethackLike).ok).toBe(true)
  })
  it('rejects missing glyphs', () => {
    const r = validateTileset({ name: 'x', palette: ['#fff'], glyphs: { wall: '#' }, bitmask: { enabled: false, bits: [], glyphs: {} } })
    expect(r.ok).toBe(false)
    expect(r.errors.some(e => e.includes('floor'))).toBe(true)
    expect(r.glyphCoverage).toBeCloseTo(1 / 3)
  })
  it('rejects invalid palette colors', () => {
    const r = validateTileset({ name: 'x', palette: ['red'], glyphs: { wall: '#', floor: '.', player: '@' }, bitmask: { enabled: false, bits: [], glyphs: {} } })
    expect(r.paletteIssues.length).toBe(1)
  })
  it('flags bitmask with wrong bit count', () => {
    const r = validateTileset({ name: 'x', palette: ['#fff'], glyphs: { wall: '#', floor: '.', player: '@' }, bitmask: { enabled: true, bits: ['N'], glyphs: {} } })
    expect(r.errors.some(e => e.includes('4 bits'))).toBe(true)
  })
  it('warns when bitmask glyphs are all identical to wall', () => {
    const glyphs: Record<string, string> = {}
    for (let i = 0; i < 16; i++) glyphs[String(i)] = '#'
    const r = validateTileset({ name: 'x', palette: ['#fff'], glyphs: { wall: '#', floor: '.', player: '@' }, bitmask: { enabled: true, bits: ['N','E','S','W'], glyphs } })
    expect(r.warnings.some(w => w.includes('no-op'))).toBe(true)
  })
})

describe('loadTileset', () => {
  it('returns a typed tileset', () => {
    const ts = loadTileset(dfDefault)
    expect(ts.name).toBe('df-default')
    expect(ts.bitmask.enabled).toBe(true)
  })
  it('throws on invalid tileset', () => {
    expect(() => loadTileset({ name: 'x' })).toThrow()
  })
})

describe('bitmaskGlyph', () => {
  it('returns wall glyph when bitmask disabled', () => {
    const ts = loadTileset(rogueClassic)
    expect(bitmaskGlyph(ts, 5)).toBe('#')
  })
  it('returns glyph for mask when enabled', () => {
    const ts = loadTileset(dfDefault)
    expect(bitmaskGlyph(ts, 7)).toBe('#')
  })
})
