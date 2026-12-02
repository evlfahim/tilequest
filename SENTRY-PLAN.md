# TileQuest

> A browser roguelike where the chosen CP437 tileset and source-port ruleset are not cosmetic: glyph coverage, wall bitmasking, and port-accurate movement rules change how the player moves, sees, and wins.

Task: TileQuest: browser roguelike where tileset fidelity and source-port accuracy shape movement; better than generic roguelikes by making source-port accuracy the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Larkenx/extended-ascii-previewer: preview-only map viewer with no gameplay rules
- generic roguelikes: tileset is decoration while movement/FOV/collision are arbitrary
- source-port demos: rules are documented but not enforced by tests

## Features
- CP437 tileset picker with Dwarf Fortress-style tileset repository data and live map re-render
- Wall bitmasking toggle and fidelity report: missing glyphs, wrong bitmasks, palette mismatch
- Source-port rule profiles (Rogue-like, NetHack-like, Dwarf Fortress-like) that change movement, diagonal rules, wall sliding, FOV, and collision
- Movement/FOV/collision engine in pure TypeScript with deterministic seeded map generation
- Score screen showing tileset fidelity vs port accuracy, with replayable seed and rule profile
- Keyboard-first browser UI plus headless CLI/test runner

## Stack
Plain web: TypeScript + Vite + Vitest, no paid services; core logic in packages/core, browser UI in src/web, data in data/tilesets

## Becoming a plugin
Keep packages/core free of DOM/canvas: export createGame(seed, profile, tileset), step(state, input), renderModel(state), and validateTileset(tileset). Wrap as an npm package or Vite plugin that injects the core into any host app; UI consumes the same API.

## Steps
- [x] 1. Scaffold Vite+TypeScript app and add Vitest: npm create vite@latest tilequest -- --template vanilla-ts && cd tilequest && npm i && npm i -D vitest && npm test -- --run
- [x] 2. Create packages/core with seeded RNG and map generator: npm pkg set type=module && mkdir -p packages/core/src data/tilesets && npm test -- --run
- [x] 3. Implement movement/collision/FOV engine with profiles: add packages/core/src/rules.ts and tests for Rogue/NetHack/DF-like diagonal and wall-slide behavior
- [x] 4. Add tileset loader and CP437 glyph/bitmask validator: data/tilesets/*.json plus validateTileset() and unit tests
- [x] 5. Add fidelity scoring: glyph coverage, bitmask correctness, palette match, and port-rule consistency report
- [x] 6. Build browser UI: tileset picker, map canvas, bitmask toggle, profile selector, and score panel
- [x] 7. Wire UI to core via renderModel/step only, keeping DOM out of packages/core
- [x] 8. Add deterministic replay: seed + profile + tileset hash reproduces the same map and final state
- [x] 9. Add CLI runner: npx tsx packages/core/src/cli.ts --seed 1 --profile nethack --tileset df-default
- [x] 10. Add CI-style check script: npm run check = typecheck + tests + CLI smoke run
- [x] 11. Add README with run instructions, core API, plugin wrapping guide, and screenshots/placeholder
- [x] 12. Final verification: npm run check && npm run build && npm run preview
- [x] 13. Make CLI unknown-tileset errors print a friendly 'Unknown tileset' message instead of raw ENOENT
- [x] 14. Replace tests/smoke.test.ts with a real end-to-end smoke test (createGame/step/renderModel/replay)
- [x] 15. Add a failing fidelity case (e.g. incomplete tileset JSON) so scoreFidelity differentiates
- [x] 16. Fix README project layout (src/ not src/web) and add real screenshots or remove the placeholder section
