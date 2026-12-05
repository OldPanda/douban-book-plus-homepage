import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

test('Git ignores local environment files while allowing sanitized templates', t => {
  const repository = mkdtempSync(join(tmpdir(), 'homepage-ignore-'))
  t.after(() => rmSync(repository, { recursive: true, force: true }))
  const gitOptions = {
    cwd: repository,
    encoding: 'utf8' as const,
    env: {
      PATH: process.env.PATH,
      GIT_CONFIG_GLOBAL: '/dev/null',
      GIT_CONFIG_NOSYSTEM: '1',
    },
  }
  execFileSync('git', ['init', '--quiet', '--template='], gitOptions)
  copyFileSync(new URL('../.gitignore', import.meta.url), join(repository, '.gitignore'))

  const privateFiles = [
    '.env',
    '.env.local',
    'functions/.env.production',
    'docs/.vitepress/.env.development.local',
    '.dev.vars',
    'workers/share-analytics/.dev.vars.preview',
  ]
  const ignored = execFileSync('git', ['check-ignore', '--', ...privateFiles], gitOptions)
    .trim().split('\n')
  assert.deepEqual(ignored, privateFiles)

  const templates = spawnSync('git', [
    'check-ignore', '--', '.env.example', 'functions/.env.example',
  ], gitOptions)
  assert.ifError(templates.error)
  assert.equal(templates.status, 1, templates.stderr || templates.stdout)
})
