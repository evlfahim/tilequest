import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createGame, step, renderModel } from '../packages/core/src/game.ts'
import { replay, stateHash, tilesetHash } from '../packages/core/src/replay.ts'
import { loadTileset } from '../packages/core/src/tileset.ts'
import { scoreFidelity } from '../packages/core/src/fidelity.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..')

function loadRealTileset(name: string) {
  const raw = JSON.parse(readFileSync(join(repoRoot, 'data', 'tilesets', `${name}.json`), 'utf8'))
  return loadTileset(raw)
}

describe('end-to-end smoke', () => {
  it('createGame -> step -> renderModel -> replay agrees', () => {
    const tileset = loadRealTileset('df-default')
    let state = createGame('smoke-seed', 'nethack', tileset)
    expect(state.map.width).toBeGreaterThan(0)
    expect(state.map.height).toBeGreaterThan(0)

    const inputs = [
      { type: 'move', dx: 1, dy: 0 } as const,
      { type: 'move', dx: 0, dy: 1 } as const,
      { type: 'move', dx: -1, dy: 0 } as const,
    ]
    for (const i of inputs) state = step(state, i)

    const model = renderModel(state)
    expect(model.cells.length).toBe(state.map.width * state.map.height)
    expect(model.player).toEqual(state.map.player)
    expect(model.seed).toBe('smoke-seed')
    expect(model.profile).toBe('nethack')
    expect(model.tilesetName).toBe('df-default')
    expect(model.reportText.length).toBeGreaterThan(0)
    expect(model.fidelity.overall).toBeGreaterThanOrEqual(0)
    expect(model.fidelity.overall).toBeLessThanOrEqual(1)

    // visible cells carry glyphs; player cell is visible
    const visible = model.cells.filter(c => c.visible)
    expect(visible.length).toBeGreaterThan(0)
    const playerCell = model.cells.find(c => c.x === model.player.x && c.y === model.player.y)
    expect(playerCell?.visible).toBe(true)
    expect(playerCell?.glyph).toBe(tileset.glyphs.player)

    const r = replay('smoke-seed', 'nethack', tileset, inputs)
    expect(r.hash).toBe(stateHash(state))
    expect(r.tilesetHash).toBe(tilesetHash(tileset))
    expect(r.steps).toBe(3)
  })

  it('replay is deterministic across runs', () => {
    const tileset = loadRealTileset('rogue-classic')
    const inputs = [{ type: 'move', dx: 1, dy: 1 } as const]
    const a = replay('42', 'rogue', tileset, inputs)
    const b = replay('42', 'rogue', tileset, inputs)
    expect(a.hash).toBe(b.hash)
    expect(a.state.map.tiles).toEqual(b.state.map.tiles)
  })

  it('fidelity report differentiates across tilesets', () => {
    const good = loadRealTileset('df-default')
    const bad = loadRealTileset('df-default')
    bad.glyphs.floor = '' // break glyph coverage
    const goodScore = scoreFidelity(good, 'nethack').overall
    const badScore = scoreFidelity(bad, 'nethack').overall
    expect(badScore).toBeLessThan(goodScore)
  })
})
