import { describe, it, expect } from 'vitest'
import { scoreFidelity, formatFidelityReport } from './fidelity.ts'
import { PROFILES } from './rules.ts'

const goodTileset = {
  name: 'test',
  label: 'Test',
  palette: ['#000000', '#ffffff'],
  glyphs: { wall: '#', floor: '.', player: '@' },
  bitmask: {
    enabled: true,
    bits: ['N', 'E', 'S', 'W'],
    glyphs: Object.fromEntries(Array.from({ length: 16 }, (_, i) => [String(i), '#'])),
  },
}

describe('scoreFidelity', () => {
  it('scores a good tileset and matching profile highly', () => {
    const r = scoreFidelity(goodTileset, 'rogue')
    expect(r.tileset.glyphCoverage).toBe(1)
    expect(r.tileset.bitmaskCoverage).toBe(1)
    expect(r.tileset.paletteScore).toBe(1)
    expect(r.port.score).toBe(1)
    expect(r.overall).toBeGreaterThan(0.9)
  })

  it('penalizes missing glyphs', () => {
    const bad = { ...goodTileset, glyphs: { wall: '#', floor: '.' } }
    const r = scoreFidelity(bad, 'rogue')
    expect(r.tileset.glyphCoverage).toBeLessThan(1)
    expect(r.overall).toBeLessThan(0.9)
  })

  it('penalizes invalid palette colors', () => {
    const bad = { ...goodTileset, palette: ['#000000', 'not-a-color'] }
    const r = scoreFidelity(bad, 'rogue')
    expect(r.tileset.paletteScore).toBe(0.5)
  })

  it('reports port-rule checks for each profile', () => {
    for (const name of Object.keys(PROFILES)) {
      const r = scoreFidelity(goodTileset, name)
      expect(r.port.checks).toHaveLength(4)
      expect(r.port.score).toBe(1)
    }
  })

  it('flags bitmask correctness when glyphs are missing', () => {
    const bad = { ...goodTileset, bitmask: { enabled: true, bits: ['N','E','S','W'], glyphs: { '0': '#' } } }
    const r = scoreFidelity(bad, 'rogue')
    expect(r.tileset.bitmaskCorrectness).toBeLessThan(1)
  })

  it('formats a readable report', () => {
    const r = scoreFidelity(goodTileset, 'nethack')
    const text = formatFidelityReport(r)
    expect(text).toContain('Tileset: test')
    expect(text).toContain('Port profile: nethack')
    expect(text).toContain('Overall fidelity')
  })
})

describe('incomplete tileset fixture', () => {
  it('scores an incomplete tileset below a complete one', async () => {
    const { readFileSync } = await import('node:fs')
    const { fileURLToPath } = await import('node:url')
    const { dirname, join } = await import('node:path')
    const here = dirname(fileURLToPath(import.meta.url))
    const raw = JSON.parse(readFileSync(join(here, '..', '..', '..', 'data', 'tilesets', 'incomplete-demo.json'), 'utf8'))
    const r = scoreFidelity(raw, 'rogue')
    expect(r.tileset.ok).toBe(false)
    expect(r.tileset.errors.length).toBeGreaterThan(0)
    expect(r.tileset.glyphCoverage).toBeLessThan(1)
    expect(r.tileset.bitmaskCoverage).toBeLessThan(1)
    expect(r.tileset.paletteScore).toBeLessThan(1)
    const good = scoreFidelity(goodTileset, 'rogue')
    expect(r.overall).toBeLessThan(good.overall)
  })
})
