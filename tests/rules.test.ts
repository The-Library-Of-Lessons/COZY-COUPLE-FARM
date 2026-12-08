import fs from 'node:fs'
import { describe, expect, test } from 'vitest'

describe('Firebase Spark Plan config & RTDB rules', () => {
  test('keeps root and farms listing locked while validating /farms/$farmCode', () => {
    const firebaseJson = JSON.parse(fs.readFileSync('firebase.json', 'utf8'))
    expect(firebaseJson.hosting.public).toBe('dist')
    expect(firebaseJson.database.rules).toBe('database.rules.json')

    const firebaserc = JSON.parse(fs.readFileSync('.firebaserc', 'utf8'))
    expect(firebaserc.projects.default).toBe('cozy-couple-farm')

    const rulesDoc = JSON.parse(fs.readFileSync('database.rules.json', 'utf8'))
    expect(rulesDoc.rules['.read']).toBe(false)
    expect(rulesDoc.rules['.write']).toBe(false)
    expect(rulesDoc.rules.farms['.read']).toBe(false)
    expect(rulesDoc.rules.farms['.write']).toBe(false)
    expect(rulesDoc.rules.farms.$farmCode['.read']).toContain('[A-Z0-9]{3,12}')
    expect(rulesDoc.rules.farms.$farmCode['.write']).toContain('[A-Z0-9]{3,12}')
    expect(rulesDoc.rules.farms.$farmCode.state['.validate']).toContain('schemaVersion')
  })
})
