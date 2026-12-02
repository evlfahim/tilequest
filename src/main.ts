import './style.css'
import {
  generateMap, computeFov, applyMove, getProfile, bitmaskGlyph,
  scoreFidelity, formatFidelityReport, TILE, tileAt,
  type MapData, type ProfileName, type Tileset,
} from '../packages/core/src/index.ts'
import dfDefault from '../data/tilesets/df-default.json' with { type: 'json' }
import rogueClassic from '../data/tilesets/rogue-classic.json' with { type: 'json' }
import nethackLike from '../data/tilesets/nethack-like.json' with { type: 'json' }

const TILESETS: Record<string, Tileset> = {
  'df-default': dfDefault as Tileset,
  'rogue-classic': rogueClassic as Tileset,
  'nethack-like': nethackLike as Tileset,
}
const PROFILES: ProfileName[] = ['rogue', 'nethack', 'df']

interface AppState {
  seed: string
  profile: ProfileName
  tilesetName: string
  bitmask: boolean
  map: MapData
}

const state: AppState = {
  seed: '1',
  profile: 'nethack',
  tilesetName: 'df-default',
  bitmask: true,
  map: generateMap('1'),
}

function wallMask(map: MapData, x: number, y: number): number {
  const bits = ['N', 'E', 'S', 'W']
  let mask = 0
  const dirs: [number, number, number][] = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]]
  for (const [dx, dy, bit] of dirs) {
    if (tileAt(map, x + dx, y + dy) === TILE.WALL) mask |= bit
  }
  void bits
  return mask
}

function render() {
  const profile = getProfile(state.profile)
  const tileset = TILESETS[state.tilesetName]
  const fov = computeFov(state.map, profile)
  const canvas = document.getElementById('map') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const cell = 18
  canvas.width = state.map.width * cell
  canvas.height = state.map.height * cell
  ctx.fillStyle = '#0b0b10'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.font = `${cell - 2}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const palette = tileset.palette
  const wallColor = palette[1] ?? '#c0c0c0'
  const floorColor = palette[2] ?? '#ffffff'
  const playerColor = palette[3] ?? '#ffff00'
  for (let y = 0; y < state.map.height; y++) {
    for (let x = 0; x < state.map.width; x++) {
      const i = y * state.map.width + x
      const t = state.map.tiles[i]
      const visible = fov[i] === 1
      const px = x * cell, py = y * cell
      if (!visible) {
        ctx.fillStyle = '#0b0b10'
        ctx.fillRect(px, py, cell, cell)
        continue
      }
      if (t === TILE.WALL) {
        ctx.fillStyle = '#1a1a24'
        ctx.fillRect(px, py, cell, cell)
        const mask = wallMask(state.map, x, y)
        const glyph = state.bitmask && tileset.bitmask.enabled ? bitmaskGlyph(tileset, mask) : tileset.glyphs.wall
        ctx.fillStyle = wallColor
        ctx.fillText(glyph, px + cell / 2, py + cell / 2 + 1)
      } else if (t === TILE.PLAYER) {
        ctx.fillStyle = '#1a1a24'
        ctx.fillRect(px, py, cell, cell)
        ctx.fillStyle = playerColor
        ctx.fillText(tileset.glyphs.player, px + cell / 2, py + cell / 2 + 1)
      } else {
        ctx.fillStyle = '#101018'
        ctx.fillRect(px, py, cell, cell)
        ctx.fillStyle = floorColor
        ctx.globalAlpha = 0.55
        ctx.fillText(tileset.glyphs.floor, px + cell / 2, py + cell / 2 + 1)
        ctx.globalAlpha = 1
      }
    }
  }
  renderScore()
}

function renderScore() {
  const tileset = TILESETS[state.tilesetName]
  const report = scoreFidelity(tileset, state.profile)
  const el = document.getElementById('score')!
  const val = (n: number) => `${(n * 100).toFixed(0)}%`
  el.innerHTML = `
    <div class="score-overall">${(report.overall * 100).toFixed(1)}%</div>
    <div class="score-label">overall fidelity</div>
    <table class="score-table">
      <tr><td>glyph coverage</td><td>${val(report.tileset.glyphCoverage)}</td></tr>
      <tr><td>bitmask coverage</td><td>${val(report.tileset.bitmaskCoverage)}</td></tr>
      <tr><td>bitmask correctness</td><td>${val(report.tileset.bitmaskCorrectness)}</td></tr>
      <tr><td>palette</td><td>${val(report.tileset.paletteScore)}</td></tr>
      <tr><td>port rules</td><td>${val(report.port.score)}</td></tr>
    </table>
    <ul class="checks">${report.port.checks.map(c => `<li class="${c.pass ? 'pass' : 'fail'}">${c.pass ? '✓' : '✗'} ${c.name}</li>`).join('')}</ul>
    ${report.tileset.errors.length ? `<div class="err">${report.tileset.errors.join('; ')}</div>` : ''}
    ${report.tileset.warnings.length ? `<div class="warn">${report.tileset.warnings.join('; ')}</div>` : ''}
  `
  const fmt = document.getElementById('report-text')
  if (fmt) fmt.textContent = formatFidelityReport(report)
}

function regenerate() {
  state.map = generateMap(state.seed)
  render()
}

function move(dx: number, dy: number) {
  const profile = getProfile(state.profile)
  const { map, result } = applyMove(state.map, dx, dy, profile)
  if (result.moved) {
    state.map = map
    render()
  }
}

function build() {
  const app = document.getElementById('app')!
  app.innerHTML = `
    <header>
      <h1>TileQuest</h1>
      <p class="tagline">CP437 tileset fidelity × source-port rules</p>
    </header>
    <main>
      <section class="panel controls">
        <h2>Settings</h2>
        <label>Seed <input id="seed" type="text" value="${state.seed}" /></label>
        <button id="regen">New map</button>
        <label>Tileset
          <select id="tileset">${Object.keys(TILESETS).map(n => `<option value="${n}" ${n === state.tilesetName ? 'selected' : ''}>${(TILESETS[n] as any).label ?? n}</option>`).join('')}</select>
        </label>
        <label>Profile
          <select id="profile">${PROFILES.map(p => `<option value="${p}" ${p === state.profile ? 'selected' : ''}>${getProfile(p).label}</option>`).join('')}</select>
        </label>
        <label class="toggle"><input id="bitmask" type="checkbox" ${state.bitmask ? 'checked' : ''} /> Wall bitmasking</label>
        <div class="hint">Move: arrows / WASD · R: regenerate</div>
      </section>
      <section class="panel map-panel">
        <canvas id="map"></canvas>
      </section>
      <section class="panel score-panel">
        <h2>Fidelity</h2>
        <div id="score"></div>
        <details><summary>Full report</summary><pre id="report-text"></pre></details>
      </section>
    </main>
  `
  document.getElementById('regen')!.addEventListener('click', () => {
    state.seed = (document.getElementById('seed') as HTMLInputElement).value || '1'
    regenerate()
  })
  document.getElementById('seed')!.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') { state.seed = (e.target as HTMLInputElement).value || '1'; regenerate() } })
  document.getElementById('tileset')!.addEventListener('change', e => { state.tilesetName = (e.target as HTMLSelectElement).value; render() })
  document.getElementById('profile')!.addEventListener('change', e => { state.profile = (e.target as HTMLSelectElement).value as ProfileName; render() })
  document.getElementById('bitmask')!.addEventListener('change', e => { state.bitmask = (e.target as HTMLInputElement).checked; render() })
  window.addEventListener('keydown', e => {
    const tag = (e.target as HTMLElement)?.tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    const k = e.key
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); move(0, -1) }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); move(0, 1) }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); move(-1, 0) }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); move(1, 0) }
    else if (k === 'r' || k === 'R') { state.seed = (document.getElementById('seed') as HTMLInputElement).value || '1'; regenerate() }
  })
  render()
}

build()
