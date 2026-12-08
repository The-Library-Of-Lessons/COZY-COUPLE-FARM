import { describe, expect, test } from 'vitest'
import { createInitialSharedFarmState } from '../src/core/farmActions.js'
import { PERSISTED_STATE_KEYS } from '../src/farmhand/constants.js'
import { itemsMap } from '../src/farmhand/data/maps.js'
import { addItemToInventory } from '../src/farmhand/game-logic/reducers/addItemToInventory.js'
import { minePlot } from '../src/farmhand/game-logic/reducers/minePlot.js'
import { plantInPlot } from '../src/farmhand/game-logic/reducers/plantInPlot.js'
import { plantTreeInPlot } from '../src/farmhand/game-logic/reducers/plantTreeInPlot.js'
import { unlockTool } from '../src/farmhand/game-logic/reducers/unlockTool.js'
import { toolType } from '../src/farmhand/enums.js'
import { createNewField } from '../src/farmhand/utils/createNewField.js'
import { isPlantedTree } from '../src/farmhand/utils/isPlantedTree.js'
import {
  decodeFarmStateFromRTDB,
  encodeFarmStateForRTDB,
} from '../src/net/stateCodec.js'

function simulateRtdbRoundTrip(value: unknown): unknown {
  if (Array.isArray(value)) {
    const cleaned = value.map(simulateRtdbRoundTrip)
    return cleaned.every(v => v === null || v === undefined) ? undefined : cleaned
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === null || v === undefined) continue
      const next = simulateRtdbRoundTrip(v)
      if (next !== undefined) {
        if (
          typeof next === 'object' &&
          !Array.isArray(next) &&
          Object.keys(next as Record<string, unknown>).length === 0
        ) {
          continue
        }
        out[k] = next
      }
    }
    return out
  }
  return value
}

describe('stateCodec RTDB round-trip', () => {
  test('survives Firebase RTDB null & empty-object/array pruning losslessly', () => {
    const base = createInitialSharedFarmState('Couple Haven', 1_700_000_000_000)
    let state: farmhand.state = {
      ...base,
      field: createNewField(),
    }
    state = addItemToInventory(state, itemsMap['carrot-seed'], 2)
    state = unlockTool(state, toolType.SHOVEL)
    state = addItemToInventory(state, itemsMap['apple-sapling'], 1)
    state = plantInPlot(state, 1, 2, 'carrot-seed')
    state = minePlot(state, 3, 4)
    state = plantTreeInPlot(state, 2, 0, 'apple-sapling')

    const encoded = encodeFarmStateForRTDB({
      ...base,
      ...state,
    })
    const afterFirebasePruning = simulateRtdbRoundTrip(encoded)
    const decoded = decodeFarmStateFromRTDB(afterFirebasePruning)

    expect(decoded.field.length).toBe(state.field.length)
    expect(decoded.field[0].length).toBe(state.field[0].length)
    expect(decoded.field[2][1]?.itemId).toBe('carrot')
    expect(decoded.field[4][3]?.isShoveled).toBe(true)
    expect(decoded.field[0][0]).toBeNull()

    expect(decoded.forest.length).toBe(state.forest.length)
    const treePlot = decoded.forest[0][2]
    expect(isPlantedTree(treePlot)).toBe(true)
    if (isPlantedTree(treePlot)) {
      expect(treePlot.itemId).toBe('apple')
    }
    expect(decoded.forest[0][0]).toBeNull()

    expect(decoded.cowBreedingPen).toEqual({
      cowId1: null,
      cowId2: null,
      daysUntilBirth: -1,
    })

    for (const key of PERSISTED_STATE_KEYS) {
      expect(decoded).toHaveProperty(key)
    }
  })
})
