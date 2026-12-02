# Changelog

## 0.1.0

Initial release.

- CP437 tileset picker with Dwarf Fortress-style tileset repository data and live map re-render
- Wall bitmasking toggle and fidelity report (glyph coverage, bitmask correctness, palette match)
- Source-port rule profiles: Rogue-like, NetHack-like, Dwarf Fortress-like (movement, diagonals, wall slide, FOV, collision)
- Pure TypeScript movement/FOV/collision engine with deterministic seeded map generation
- Score screen with tileset fidelity vs port accuracy; replayable seed and rule profile
- Keyboard-first browser UI plus headless CLI runner
- Deterministic replay via `replay()` with FNV-1a state/tileset hashes
- `validateTileset()` and `scoreFidelity()` for tileset/port-rule consistency
- CI-style `npm run check` (typecheck + tests + CLI smoke run)
