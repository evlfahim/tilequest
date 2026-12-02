// CP437 tileset loader + validator. Pure TypeScript, no DOM.

export interface TilesetBitmask {
  enabled: boolean
  bits: string[]
  glyphs: Record<string, string>
}

export interface Tileset {
  name: string
  label: string
  palette: string[]
  glyphs: { wall: string; floor: string; player: string }
  bitmask: TilesetBitmask
}

export interface TilesetReport {
  ok: boolean
  errors: string[]
  warnings: string[]
  glyphCoverage: number // 0..1 fraction of required glyphs present
  bitmaskCoverage: number // 0..1 fraction of 16 bitmask values with a glyph
  paletteIssues: string[]
}

const REQUIRED_GLYPHS = ['wall', 'floor', 'player'] as const
const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

function isSingleChar(s: unknown): s is string {
  return typeof s === 'string' && [...s].length === 1
}

export function validateTileset(raw: unknown): TilesetReport {
  const errors: string[] = []
  const warnings: string[] = []
  const paletteIssues: string[] = []

  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, errors: ['tileset must be an object'], warnings, glyphCoverage: 0, bitmaskCoverage: 0, paletteIssues }
  }
  const t = raw as Record<string, unknown>

  if (typeof t.name !== 'string' || t.name.length === 0) errors.push('missing or invalid name')
  if (typeof t.label !== 'string' || t.label.length === 0) warnings.push('missing label')

  // palette
  const palette = Array.isArray(t.palette) ? t.palette : []
  if (!Array.isArray(t.palette) || t.palette.length === 0) errors.push('palette must be a non-empty array')
  for (const c of palette) {
    if (typeof c !== 'string' || !HEX_COLOR.test(c)) paletteIssues.push(`invalid color: ${String(c)}`)
  }

  // glyphs
  const glyphs = (t.glyphs ?? {}) as Record<string, unknown>
  let glyphCount = 0
  for (const key of REQUIRED_GLYPHS) {
    const g = glyphs[key]
    if (isSingleChar(g)) glyphCount++
    else errors.push(`missing or invalid glyph: ${key}`)
  }
  const glyphCoverage = glyphCount / REQUIRED_GLYPHS.length

  // bitmask
  const bm = (t.bitmask ?? {}) as Record<string, unknown>
  const enabled = bm.enabled === true
  const bits = Array.isArray(bm.bits) ? bm.bits : []
  const bmGlyphs = (bm.glyphs ?? {}) as Record<string, unknown>
  let bmCount = 0
  if (enabled) {
    if (bits.length !== 4) errors.push(`bitmask must declare exactly 4 bits, got ${bits.length}`)
    for (let i = 0; i < 16; i++) {
      const g = bmGlyphs[String(i)]
      if (isSingleChar(g)) bmCount++
    }
    if (bmCount < 16) warnings.push(`bitmask missing glyphs for ${16 - bmCount} of 16 values`)
    // bitmask glyphs should differ from base wall glyph (otherwise bitmasking is a no-op)
    const wall = glyphs.wall
    if (isSingleChar(wall)) {
      const same = Object.values(bmGlyphs).filter(g => g === wall).length
      if (same === 16) warnings.push('all bitmask glyphs equal the base wall glyph; bitmasking is a no-op')
    }
  }
  const bitmaskCoverage = enabled ? bmCount / 16 : 1

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    glyphCoverage,
    bitmaskCoverage,
    paletteIssues,
  }
}

export function loadTileset(raw: unknown): Tileset {
  const report = validateTileset(raw)
  if (!report.ok) throw new Error(`Invalid tileset: ${report.errors.join('; ')}`)
  const t = raw as Record<string, any>
  return {
    name: t.name,
    label: typeof t.label === 'string' ? t.label : t.name,
    palette: t.palette.slice(),
    glyphs: { wall: t.glyphs.wall, floor: t.glyphs.floor, player: t.glyphs.player },
    bitmask: {
      enabled: t.bitmask?.enabled === true,
      bits: Array.isArray(t.bitmask?.bits) ? t.bitmask.bits.slice() : [],
      glyphs: { ...(t.bitmask?.glyphs ?? {}) },
    },
  }
}

export function bitmaskGlyph(tileset: Tileset, mask: number): string {
  if (!tileset.bitmask.enabled) return tileset.glyphs.wall
  const g = tileset.bitmask.glyphs[String(mask & 0xf)]
  return isSingleChar(g) ? g : tileset.glyphs.wall
}
