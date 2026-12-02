import { describe, it, expect } from 'vitest'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

describe('cli', () => {
  it('runs with default args and prints a map', async () => {
    const { stdout } = await run('npx', ['tsx', 'packages/core/src/cli.ts', '--seed', '1', '--profile', 'nethack', '--tileset', 'df-default'], { timeout: 60000 })
    expect(stdout).toContain('TileQuest CLI')
    expect(stdout).toContain('state hash:')
    expect(stdout).toContain('Overall fidelity:')
  }, 90000)

  it('fails cleanly on unknown tileset', async () => {
    await expect(run('npx', ['tsx', 'packages/core/src/cli.ts', '--tileset', 'bogus'], { timeout: 60000 })).rejects.toThrow()
  }, 90000)

  it('fails cleanly on unknown profile', async () => {
    await expect(run('npx', ['tsx', 'packages/core/src/cli.ts', '--profile', 'bogus'], { timeout: 60000 })).rejects.toThrow()
  }, 90000)
})
