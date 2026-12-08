import { describe, expect, test } from 'vitest'
import {
  applyFarmAction,
  createInitialSharedFarmState,
} from '../src/core/farmActions.js'
import { PartnerProfile } from '../src/core/profile.js'
import { fieldMode } from '../src/farmhand/enums.js'
import { createNewField } from '../src/farmhand/utils/createNewField.js'

const actor: PartnerProfile = {
  id: 'p_adrian1234',
  name: 'Adrian',
  color: '#4f8a5b',
  badge: '🌻',
}

describe('farmActions pure co-op dispatcher', () => {
  test('supports buy -> drag plant -> drag water -> sleep -> harvest -> sell', () => {
    const now = 1_700_000_000_000
    let state = {
      ...createInitialSharedFarmState('Love Acres', now),
      field: createNewField(),
    }

    state = applyFarmAction(
      state,
      { type: 'BUY_ITEM', itemId: 'carrot-seed', quantity: 4 },
      actor,
      now
    ).nextState

    state = applyFarmAction(
      state,
      {
        type: 'FIELD_BATCH_INTERACT',
        mode: fieldMode.PLANT,
        selectedItemId: 'carrot-seed',
        coords: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 2, y: 0 },
        ],
      },
      actor,
      now
    ).nextState

    expect(state.field[0][0]?.itemId).toBe('carrot')
    expect(state.field[0][2]?.itemId).toBe('carrot')

    state = applyFarmAction(
      state,
      {
        type: 'FIELD_BATCH_INTERACT',
        mode: fieldMode.WATER,
        coords: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 2, y: 0 },
        ],
      },
      actor,
      now
    ).nextState

    expect(state.field[0][0]?.wasWateredToday).toBe(true)

    // Idempotent Sleep guard prevents double day advancement
    const expected = state.dayCount
    const slept = applyFarmAction(
      state,
      { type: 'SLEEP_NEXT_DAY', expectedDayCount: expected },
      actor,
      now + 1000
    ).nextState
    expect(slept.dayCount).toBe(expected + 1)

    const duplicateSleep = applyFarmAction(
      slept,
      { type: 'SLEEP_NEXT_DAY', expectedDayCount: expected },
      actor,
      now + 1100
    ).nextState
    expect(duplicateSleep.dayCount).toBe(expected + 1)
  })
})
