import * as matchers from 'jest-extended'
import { expect, beforeEach, vi } from 'vitest'

declare module 'vitest' {
  interface ExpectStatic {
    toBeString(): any
  }
}

expect.extend(matchers)

beforeEach(() => {
  // Keep Farmhand date-dependent tests deterministic (matching upstream setupTests.ts)
  vi.spyOn(Date.prototype, 'getMonth').mockReturnValue(-1)
})
