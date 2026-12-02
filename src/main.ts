import './style.css'
import {
  createGame, step, renderModel, type GameState, type ProfileName, type Tileset,
} from '../packages/core/src/index.ts'
import dfDefault from '../data/tilesets/df-default.json' with { type: 'json' }
import rogueClassic from '../data/tilesets/rogue-classic.json' with { type: 'json' }
import nethackLike from '../data/tilesets/nethack-like.json' with { type: 'json' }

const TILESETS: Record<string, Tileset> = {
  'df-default': dfDefault as Tileset,
  'rogue-classic': rogueClassic as Tileset,
  'nethack-like': nethackLike as Tileset,
}
const PROFILE_NAMES: ProfileName[] = ['rogue', 'nethack', 'df']
const PROFILE_LABELS: Record<ProfileName, string> = { rogue: 'Rogue-like', nethack: 'NetHack-like', df: 'Dwarf Fortress-like' }

let state: GameState = createGame('1', 'nethack', TILESETS['df-default'])

function render() {
  const model = renderModel(state)
  const canvas = document.getElementById('map') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const cell = 18
  canvas.width = model.width * cell
  canvas.height = model.height * cell
  ctx.fillStyle = '#0b0b10'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.font = `${cell - 2}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const c of model.cells) {
    const px = c.x * cell, py = c.y * cell
    ctx.fillStyle = c.background
    ctx.fillRect(px, py, cell, cell)
    if (!c.visible || !c.glyph) continue
    ctx.globalAlpha = c.alpha
    ctx.fillStyle = c.color
    ctx.fillText(c.glyph, px + cell / 2, py + cell / 2 + 1)
    ctx.globalAlpha = 1
  }
  renderScore(model)
}

function renderScore(model: ReturnType<typeof renderModel>) {
  const report = model.fidelity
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
  if (fmt) fmt.textContent = model.reportText
}

function apply(input: Parameters<typeof step>[1]) {
  state = step(state, input)
  render()
}

function regenerate() {
  const seed = (document.getElementById('seed') as HTMLInputElement).value || '1'
  apply({ type: 'regenerate', seed })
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
          <select id="tileset">${Object.keys(TILESETS).map(n => `<option value="${n}" ${n === state.tileset.name ? 'selected' : ''}>${(TILESETS[n] as any).label ?? n}</option>`).join('')}</select>
        </label>
        <label>Profile
          <select id="profile">${PROFILE_NAMES.map(p => `<option value="${p}" ${p === state.profile ? 'selected' : ''}>${PROFILE_LABELS[p]}</option>`).join('')}</select>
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
  document.getElementById('regen')!.addEventListener('click', regenerate)
  document.getElementById('seed')!.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter') regenerate() })
  document.getElementById('tileset')!.addEventListener('change', e => {
    const name = (e.target as HTMLSelectElement).value
    apply({ type: 'setTileset', tileset: TILESETS[name] })
  })
  document.getElementById('profile')!.addEventListener('change', e => {
    apply({ type: 'setProfile', profile: (e.target as HTMLSelectElement).value as ProfileName })
  })
  document.getElementById('bitmask')!.addEventListener('change', e => {
    apply({ type: 'setBitmask', value: (e.target as HTMLInputElement).checked })
  })
  window.addEventListener('keydown', e => {
    const tag = (e.target as HTMLElement)?.tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    const k = e.key
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); apply({ type: 'move', dx: 0, dy: -1 }) }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); apply({ type: 'move', dx: 0, dy: 1 }) }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); apply({ type: 'move', dx: -1, dy: 0 }) }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); apply({ type: 'move', dx: 1, dy: 0 }) }
    else if (k === 'r' || k === 'R') { regenerate() }
  })
  render()
}

build()
