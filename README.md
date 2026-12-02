# TileQuest

A browser roguelike where the chosen CP437 tileset and source-port ruleset are not cosmetic: glyph coverage, wall bitmasking, and port-accurate movement rules change how the player moves, sees, and wins.

## Quick start

```bash
npm install
npm run dev        # browser UI at http://localhost:5173
npm test           # Vitest suite
npm run check      # typecheck + tests + CLI smoke run
npm run build      # production build (dist/)
npm run preview    # serve the production build
```

## Controls (browser UI)

- Arrow keys / WASD — move (diagonals per profile)
- `R` — regenerate map with the seed in the input box
- Tileset picker, profile selector (Rogue / NetHack / DF), wall-bitmasking toggle, seed input

## CLI

```bash
npx tsx packages/core/src/cli.ts --seed 1 --profile nethack --tileset df-default --moves up,right,downright
```

Prints the FOV-rendered map, state/tileset hashes, the fidelity report, and the player position. Exits non-zero on unknown profile/move/tileset.

## Core API (`packages/core`)

Pure TypeScript, no DOM/canvas. Import from `packages/core/src/index.ts`:

- `createGame(seed, profile, tileset): GameState`
- `step(state, input): GameState` — inputs: `move`, `regenerate`, `setProfile`, `setBitmask`, `setTileset`
- `renderModel(state): RenderModel` — cells, player, fidelity report, reportText
- `validateTileset(tileset): TilesetReport` — glyph coverage, bitmask coverage, palette issues
- `scoreFidelity(tileset, profile): FidelityReport` — tileset + port-rule consistency, weighted overall score
- `formatFidelityReport(report): string`
- `replay(seed, profile, tileset, inputs): { state, hash, tilesetHash, steps }` — deterministic replay
- `hashString`, `tilesetHash`, `stateHash` — FNV-1a hashes for replay verification
- `wallMask(map, x, y): number` — 4-bit wall bitmask
- `getProfile(name)`, `PROFILES`, `applyMove`, `computeFov`, `generateMap`, `loadTileset`

## Tilesets

JSON files in `data/tilesets/` (`df-default`, `rogue-classic`, `nethack-like`). Each declares a name, label, palette, glyphs (wall/floor/player), and a 4-bit wall-bitmask table (16 glyphs). `validateTileset()` checks glyph coverage, bitmask coverage, palette validity, and bitmask correctness.

## Rule profiles

| Profile | Diagonals | Diagonal rule | Wall slide | FOV |
|---------|-----------|---------------|------------|-----|
| rogue   | yes | both orthogonal open | no  | radius 8 |
| nethack | yes | any orthogonal open | yes | radius 8 |
| df      | no  | none | yes | shadowcast 6 |

## Deterministic replay

`replay(seed, profile, tileset, inputs)` reproduces the same map and final state; `stateHash` and `tilesetHash` (key-order-independent canonical JSON) verify it.

## Plugin wrapping guide

`packages/core` is DOM-free and framework-agnostic. To wrap it as an npm package or Vite plugin:

1. Publish/copy `packages/core` with `exports` pointing at `src/index.ts` (or build it with `tsc`/`tsup`).
2. In the host app, import `createGame`, `step`, `renderModel`, `validateTileset`, `scoreFidelity`, `replay` — never import DOM-dependent code.
3. For a Vite plugin, add a small wrapper that injects the core into the host's module graph (e.g. `vite.config.ts` `plugins: [tilequestPlugin()]`) and exposes the same API via `virtual:tilequest` or a normal import.
4. Keep the UI (`src/main.ts`) consuming only `createGame`/`step`/`renderModel` — the same contract the plugin exposes.

## Screenshots

Placeholder — add screenshots here (e.g. `docs/screenshot-map.png`, `docs/screenshot-score.png`) after running `npm run dev`.

## Project layout

```
packages/core/src   pure TS engine (rng, map, rules, tileset, fidelity, game, replay, cli)
data/tilesets       CP437 tileset JSON data
src/web (src/)      browser UI (main.ts, style.css)
tests/              smoke tests
```
