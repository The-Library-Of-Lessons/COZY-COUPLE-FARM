import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test } from 'vitest'

function collectTsFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full))
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

describe('architecture & AI maintainability guards', () => {
  test('isolates @mui and @emotion strictly to BotShuffleLazy.tsx', () => {
    const files = collectTsFiles(path.resolve('src'))
    const offenders: string[] = []
    for (const file of files) {
      const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
      if (rel === 'src/ui/views/shuffle/BotShuffleLazy.tsx') continue
      const content = fs.readFileSync(file, 'utf8')
      if (/@mui\/|@emotion\//.test(content)) {
        offenders.push(rel)
      }
    }
    expect(offenders).toEqual([])
  })

  test('keeps src/core free of React, Firebase, and browser DOM globals', () => {
    const files = collectTsFiles(path.resolve('src/core'))
    const offenders: string[] = []
    for (const file of files) {
      const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
      const content = fs.readFileSync(file, 'utf8')
      if (
        /from\s+['"](react|firebase|@mui)/.test(content) ||
        /\b(window|document)\b/.test(content)
      ) {
        offenders.push(rel)
      }
    }
    expect(offenders).toEqual([])
  })
})
