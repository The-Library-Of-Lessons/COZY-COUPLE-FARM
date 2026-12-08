import { describe, expect, test } from 'vitest'
import {
  computeOfflineCatchup,
  MAX_OFFLINE_DAYS,
  OFFLINE_DAY_INTERVAL_MS,
} from '../src/core/cozyClock.js'
import { createInitialSharedFarmState } from '../src/core/farmActions.js'
import { computeStateForNextDay } from '../src/farmhand/game-logic/reducers/computeStateForNextDay.js'
import { plantInPlot } from '../src/farmhand/game-logic/reducers/plantInPlot.js'
import { waterPlot } from '../src/farmhand/game-logic/reducers/waterPlot.js'
import { addItemToInventory } from '../src/farmhand/game-logic/reducers/addItemToInventory.js'
import { purchaseCowPen } from '../src/farmhand/game-logic/reducers/purchaseCowPen.js'
import { purchaseCow } from '../src/farmhand/game-logic/reducers/purchaseCow.js'
import { itemsMap } from '../src/farmhand/data/maps.js'
import { cellarService } from '../src/farmhand/services/cellar.js'
import { randomNumberService } from '../src/farmhand/common/services/randomNumber.js'
import { randomStream } from '../src/farmhand/enums.js'

describe('cozyClock & Hybrid Cozy Time', () => {
  test('does not advance before 30 minutes', () => {
    const start = 1_700_000_000_000
    const state = createInitialSharedFarmState('Test', start)
    const res = computeOfflineCatchup(
      state,
      start,
      start + OFFLINE_DAY_INTERVAL_MS - 1
    )
    expect(res.daysAdvanced).toBe(0)
    expect(res.nextState.dayCount).toBe(1)
  })

  test('advances 1 day per 30 minutes and caps at 3 offline days', () => {
    const start = 1_700_000_000_000
    const state = createInitialSharedFarmState('Test', start)

    const oneDay = computeOfflineCatchup(
      state,
      start,
      start + OFFLINE_DAY_INTERVAL_MS
    )
    expect(oneDay.daysAdvanced).toBe(1)
    expect(oneDay.nextState.dayCount).toBe(2)

    const tenHours = computeOfflineCatchup(
      state,
      start,
      start + 10 * 60 * 60 * 1000
    )
    expect(tenHours.daysAdvanced).toBe(MAX_OFFLINE_DAYS)
    expect(tenHours.nextState.dayCount).toBe(1 + MAX_OFFLINE_DAYS)
  })

  test('offlineSafe pauses loan interest, cow attrition, and cellar spoilage while growing crops', () => {
    const start = 1_700_000_000_000
    let state: farmhand.state = createInitialSharedFarmState('Test', start)
    state = { ...state, money: 5000, loanBalance: 500 }
    state = addItemToInventory(state, itemsMap['carrot-seed'], 2)
    state = plantInPlot(state, 0, 0, 'carrot-seed')
    state = waterPlot(state, 0, 0)
    state = purchaseCowPen(state, 1)
    state = purchaseCow(state, state.cowForSale)
    state = {
      ...state,
      cowInventory: state.cowInventory.map(c => ({ ...c, happiness: 0 })),
      cellarInventory: [
        { ...cellarService.generateKeg(itemsMap.carrot), daysUntilMature: -50 },
      ],
      purchasedCellar: 1,
    }

    // Force random numbers low so attrition/spoilage/crows would trigger if enabled
    randomNumberService.queueRandomNumbers(randomStream.PRECIPITATION, [0.99])
    const safeRes = computeOfflineCatchup(
      state,
      start,
      start + OFFLINE_DAY_INTERVAL_MS
    )

    expect(safeRes.nextState.loanBalance).toBe(500)
    expect(safeRes.nextState.cowInventory.length).toBe(1)
    expect(safeRes.nextState.cellarInventory.length).toBe(1)
    expect(safeRes.nextState.field[0][0]?.daysWatered).toBe(1)

    // Active Sleep mode runs full unmodified Farmhand rules (loan interest applies)
    const activeNext = computeStateForNextDay(state, false, { offlineSafe: false })
    expect(activeNext.loanBalance).toBeGreaterThan(500)
  })
})
