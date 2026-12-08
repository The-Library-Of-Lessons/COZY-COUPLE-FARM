import { computeStateForNextDay } from '../farmhand/game-logic/reducers/computeStateForNextDay.js'
import { updateAchievements } from '../farmhand/game-logic/reducers/updateAchievements.js'
import { updateLearnedRecipes } from '../farmhand/game-logic/reducers/updateLearnedRecipes.js'
import { processLevelUp } from '../farmhand/game-logic/reducers/processLevelUp.js'
import { levelAchieved } from '../farmhand/utils/levelAchieved.js'

export const OFFLINE_DAY_INTERVAL_MS = 30 * 60 * 1000
export const MAX_OFFLINE_DAYS = 3

export interface OfflineCatchupResult {
  nextState: farmhand.state
  nextTickServerAt: number
  daysAdvanced: number
  summary: string | null
}

export function computeOfflineCatchup(
  state: farmhand.state,
  lastTickServerAt: number,
  serverNow: number
): OfflineCatchupResult {
  if (
    !Number.isFinite(lastTickServerAt) ||
    !Number.isFinite(serverNow) ||
    serverNow <= lastTickServerAt
  ) {
    return {
      nextState: state,
      nextTickServerAt: serverNow,
      daysAdvanced: 0,
      summary: null,
    }
  }

  const rawDays = Math.floor(
    (serverNow - lastTickServerAt) / OFFLINE_DAY_INTERVAL_MS
  )
  const daysAdvanced = Math.min(MAX_OFFLINE_DAYS, Math.max(0, rawDays))

  if (daysAdvanced <= 0) {
    return {
      nextState: state,
      nextTickServerAt: lastTickServerAt,
      daysAdvanced: 0,
      summary: null,
    }
  }

  let next = state
  for (let i = 0; i < daysAdvanced; i++) {
    const prev = next
    const prevLevel = levelAchieved(prev.experience)
    next = computeStateForNextDay(prev, false, { offlineSafe: true })
    next = updateLearnedRecipes(next)
    next = updateAchievements(next, prev)
    next = processLevelUp(next, prevLevel)
  }

  const nextTickServerAt =
    rawDays >= MAX_OFFLINE_DAYS
      ? serverNow
      : lastTickServerAt + daysAdvanced * OFFLINE_DAY_INTERVAL_MS

  return {
    nextState: next,
    nextTickServerAt,
    daysAdvanced,
    summary: `Welcome back! While you were away, ${daysAdvanced} cozy ${
      daysAdvanced === 1 ? 'day' : 'days'
    } passed safely (crops & kegs progressed; cow attrition, spoilage, crows & loan interest paused).`,
  }
}
