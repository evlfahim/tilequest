// Headless CLI runner: npx tsx packages/core/src/cli.ts --seed 1 --profile nethack --tileset df-default
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { renderModel, type GameInput } from './game.ts'
import { loadTileset } from './tileset.ts'
import { replay } from './replay.ts'
import { getProfile } from './rules.ts'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = join(here, '..', '..', '..')

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const next = argv[i + 1]
      if (next !== undefined && !next.startsWith('--')) { out[key] = next; i++ }
      else out[key] = 'true'
    }
  }
  return out
}

const MOVES: Record<string, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
  upleft: { dx: -1, dy: -1 }, upright: { dx: 1, dy: -1 }, downleft: { dx: -1, dy: 1 }, downright: { dx: 1, dy: 1 },
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const seed = args.seed ?? '1'
  const profileName = args.profile ?? 'nethack'
  const tilesetName = args.tileset ?? 'df-default'
  const moves = (args.moves ?? '').split(',').map(s => s.trim()).filter(Boolean)

  getProfile(profileName) // validate
  const tilesetPath = join(repoRoot, 'data', 'tilesets', `${tilesetName}.json`)
  let raw: string
  try {
    raw = await readFile(tilesetPath, 'utf8')
  } catch {
    throw new Error(`Unknown tileset: ${tilesetName} (expected data/tilesets/${tilesetName}.json)`)
  }
  const rawJson = JSON.parse(raw)
  const tileset = loadTileset(rawJson)

  const inputs: GameInput[] = moves.map(m => {
    const mv = MOVES[m]
    if (!mv) throw new Error(`Unknown move: ${m} (use up/down/left/right/upleft/upright/downleft/downright)`)
    return { type: 'move', dx: mv.dx, dy: mv.dy }
  })

  const result = replay(seed, profileName, tileset, inputs)
  const state = result.state
  const model = renderModel(state)

  // print map
  console.log(`TileQuest CLI — seed=${seed} profile=${state.profile} tileset=${tileset.name}`)
  console.log(`state hash: ${result.hash}  tileset hash: ${result.tilesetHash}  steps: ${result.steps}`)
  console.log('')
  for (let y = 0; y < model.height; y++) {
    let line = ''
    for (let x = 0; x < model.width; x++) line += model.cells[y * model.width + x].glyph || ' '
    console.log(line)
  }
  console.log('')
  console.log(model.reportText)
  console.log('')
  console.log(`player at (${model.player.x}, ${model.player.y})`)
}

main().catch(err => { console.error(`error: ${err.message}`); process.exit(1) })
