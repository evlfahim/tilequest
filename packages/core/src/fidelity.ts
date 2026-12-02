// Fidelity scoring: tileset fidelity + port-rule consistency. Pure TypeScript.

import { validateTileset, type Tileset } from './tileset.ts'
import { getProfile, type ProfileName } from './rules.ts'

export interface PortRuleCheck {
  name: string
  pass: boolean
  detail: string
}

export interface FidelityReport {
  tileset: {
    name: string
    glyphCoverage: number // 0..1
    bitmaskCoverage: number // 0..1
    bitmaskCorrectness: number // 0..1
    paletteScore: number // 0..1
    paletteIssues: string[]
    errors: string[]
    warnings: string[]
    ok: boolean
  }
  port: {
    profile: ProfileName
    checks: PortRuleCheck[]
    score: number // 0..1
  }
  overall: number // 0..1
}

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

// Canonical expectations per source port (Rogue-like, NetHack-like, DF-like).
const EXPECTED: Record<ProfileName, { diagonals: boolean; diagonalRule: string; wallSlide: boolean; fovRadius: number }> = {
  rogue: { diagonals: true, diagonalRule: 'both-orthogonal-open', wallSlide: false, fovRadius: 8 },
  nethack: { diagonals: true, diagonalRule: 'any-orthogonal-open', wallSlide: true, fovRadius: 8 },
  df: { diagonals: false, diagonalRule: 'none', wallSlide: true, fovRadius: 6 },
}

function bitmaskCorrectness(tileset: Tileset): number {
  if (!tileset.bitmask.enabled) return 1 // no bitmasking expected; nothing to get wrong
  const bm = tileset.bitmask
  if (bm.bits.length !== 4) return 0
  let correct = 0
  for (let i = 0; i < 16; i++) {
    const g = bm.glyphs[String(i)]
    if (typeof g === 'string' && [...g].length === 1) correct++
  }
  return correct / 16
}

export function scoreFidelity(rawTileset: unknown, profileName: ProfileName | string): FidelityReport {
  const report = validateTileset(rawTileset)
  const t = rawTileset as Record<string, any>
  const palette: string[] = Array.isArray(t?.palette) ? t.palette : []
  const validColors = palette.filter(c => typeof c === 'string' && HEX_COLOR.test(c)).length
  const paletteScore = palette.length === 0 ? 0 : validColors / palette.length

  const tileset: FidelityReport['tileset'] = {
    name: typeof t?.name === 'string' ? t.name : 'unknown',
    glyphCoverage: report.glyphCoverage,
    bitmaskCoverage: report.bitmaskCoverage,
    bitmaskCorrectness: 0,
    paletteScore,
    paletteIssues: report.paletteIssues,
    errors: report.errors,
    warnings: report.warnings,
    ok: report.ok,
  }
  if (report.ok) {
    const loaded = rawTileset as Tileset
    tileset.bitmaskCorrectness = bitmaskCorrectness(loaded)
  } else {
    tileset.bitmaskCorrectness = 0
  }

  const profile = getProfile(profileName)
  const expected = EXPECTED[profile.name]
  const checks: PortRuleCheck[] = [
    { name: 'diagonals', pass: profile.diagonals === expected.diagonals, detail: `expected ${expected.diagonals}, got ${profile.diagonals}` },
    { name: 'diagonalRule', pass: profile.diagonalRule === expected.diagonalRule, detail: `expected ${expected.diagonalRule}, got ${profile.diagonalRule}` },
    { name: 'wallSlide', pass: profile.wallSlide === expected.wallSlide, detail: `expected ${expected.wallSlide}, got ${profile.wallSlide}` },
    { name: 'fovRadius', pass: profile.fovRadius === expected.fovRadius, detail: `expected ${expected.fovRadius}, got ${profile.fovRadius}` },
  ]
  const portScore = checks.filter(c => c.pass).length / checks.length

  const tilesetScore = (tileset.glyphCoverage + tileset.bitmaskCoverage + tileset.bitmaskCorrectness + tileset.paletteScore) / 4
  const overall = (tilesetScore * 0.6 + portScore * 0.4)

  return {
    tileset,
    port: { profile: profile.name, checks, score: portScore },
    overall: Math.round(overall * 1000) / 1000,
  }
}

export function formatFidelityReport(r: FidelityReport): string {
  const lines: string[] = []
  lines.push(`Tileset: ${r.tileset.name}`)
  lines.push(`  glyph coverage:      ${(r.tileset.glyphCoverage * 100).toFixed(0)}%`)
  lines.push(`  bitmask coverage:    ${(r.tileset.bitmaskCoverage * 100).toFixed(0)}%`)
  lines.push(`  bitmask correctness: ${(r.tileset.bitmaskCorrectness * 100).toFixed(0)}%`)
  lines.push(`  palette score:       ${(r.tileset.paletteScore * 100).toFixed(0)}%`)
  if (r.tileset.errors.length) lines.push(`  errors: ${r.tileset.errors.join('; ')}`)
  if (r.tileset.warnings.length) lines.push(`  warnings: ${r.tileset.warnings.join('; ')}`)
  lines.push(`Port profile: ${r.port.profile} (score ${(r.port.score * 100).toFixed(0)}%)`)
  for (const c of r.port.checks) lines.push(`  [${c.pass ? 'PASS' : 'FAIL'}] ${c.name}: ${c.detail}`)
  lines.push(`Overall fidelity: ${(r.overall * 100).toFixed(1)}%`)
  return lines.join('\n')
}
