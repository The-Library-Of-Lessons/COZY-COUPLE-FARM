import {
  INITIAL_STORAGE_LIMIT,
  NOTIFICATION_DURATION_DEFAULT,
  PERSISTED_STATE_KEYS,
  STANDARD_LOAN_AMOUNT,
} from '../farmhand/constants.js'
import {
  dialogView,
  fieldMode,
  stageFocusType,
  toolLevel,
} from '../farmhand/enums.js'
import { createNewField } from '../farmhand/utils/createNewField.js'
import { createNewForest } from '../farmhand/utils/createNewForest.js'
import { generateCow } from '../farmhand/utils/generateCow.js'
import { CURRENT_SCHEMA_VERSION, SharedFarmState } from '../core/farmActions.js'

interface EncodedGrid<T> {
  rows: number
  cols: number
  cells: Record<string, T>
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(item => stripUndefinedDeep(item)) as unknown as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v)
      }
    }
    return out as T
  }
  return value
}

function encodeMatrix<T>(matrix: Array<Array<T | null>>): EncodedGrid<T> {
  const rows = matrix.length
  const cols = matrix[0]?.length ?? 0
  const cells: Record<string, T> = {}
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = matrix[r]?.[c]
      if (val !== null && val !== undefined) {
        cells[`${r}_${c}`] = stripUndefinedDeep(val)
      }
    }
  }
  return { rows, cols, cells }
}

function decodeMatrix<T>(
  encoded: unknown,
  fallback: () => Array<Array<T | null>>
): Array<Array<T | null>> {
  if (Array.isArray(encoded)) {
    return encoded
  }
  if (
    !encoded ||
    typeof encoded !== 'object' ||
    typeof (encoded as EncodedGrid<T>).rows !== 'number' ||
    typeof (encoded as EncodedGrid<T>).cols !== 'number'
  ) {
    return fallback()
  }
  const { rows, cols, cells = {} } = encoded as EncodedGrid<T>
  const out: Array<Array<T | null>> = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => null)
  )
  for (const [key, val] of Object.entries(cells)) {
    const [rStr, cStr] = key.split('_')
    const r = Number(rStr)
    const c = Number(cStr)
    if (
      Number.isInteger(r) &&
      Number.isInteger(c) &&
      r >= 0 &&
      r < rows &&
      c >= 0 &&
      c < cols
    ) {
      if (val && typeof val === 'object' && 'isShoveled' in (val as any)) {
        out[r][c] = { ...(val as any), oreId: (val as any).oreId ?? null } as T
      } else {
        out[r][c] = val
      }
    }
  }
  return out
}

export function encodeFarmStateForRTDB(
  state: SharedFarmState
): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    schemaVersion: state.schemaVersion ?? CURRENT_SCHEMA_VERSION,
    rev: state.rev ?? 1,
    lastTickServerAt: state.lastTickServerAt,
    lastActionBy: state.lastActionBy ?? '',
    lastActionAt: state.lastActionAt ?? state.lastTickServerAt,
    lastDaySummary: state.lastDaySummary ?? null,
  }

  for (const key of PERSISTED_STATE_KEYS) {
    if (key === 'field') {
      raw.field = encodeMatrix(state.field)
    } else if (key === 'forest') {
      raw.forest = encodeMatrix(state.forest)
    } else {
      raw[key] = (state as unknown as Record<string, unknown>)[key]
    }
  }

  return stripUndefinedDeep(raw)
}

function normalizeCow(cow: farmhand.cow): farmhand.cow {
  return {
    ...cow,
    colorsInBloodline: {
      BLUE: false,
      BROWN: false,
      GREEN: false,
      ORANGE: false,
      PURPLE: false,
      RAINBOW: false,
      WHITE: false,
      YELLOW: false,
      ...(cow.colorsInBloodline || {}),
    },
  }
}

export function decodeFarmStateFromRTDB(raw: any): SharedFarmState {
  const safe = raw && typeof raw === 'object' ? raw : {}

  const cowForSale = safe.cowForSale
    ? normalizeCow(safe.cowForSale)
    : generateCow()

  const cowInventory = Array.isArray(safe.cowInventory)
    ? safe.cowInventory.map(normalizeCow)
    : []

  const cellarInventory = Array.isArray(safe.cellarInventory)
    ? safe.cellarInventory
    : []

  return {
    activePlayers: null,
    allowCustomPeerCowNames: safe.allowCustomPeerCowNames ?? true,
    cellarInventory,
    currentDialogView: dialogView.NONE,
    completedAchievements: safe.completedAchievements ?? {},
    cowForSale,
    cowBreedingPen: {
      cowId1: safe.cowBreedingPen?.cowId1 ?? null,
      cowId2: safe.cowBreedingPen?.cowId2 ?? null,
      daysUntilBirth: safe.cowBreedingPen?.daysUntilBirth ?? -1,
    },
    cowColorsPurchased: {
      BLUE: 0,
      BROWN: 0,
      GREEN: 0,
      ORANGE: 0,
      PURPLE: 0,
      RAINBOW: 0,
      WHITE: 0,
      YELLOW: 0,
      ...(safe.cowColorsPurchased ?? {}),
    },
    cowIdOfferedForTrade: '',
    cowInventory,
    cowsSold: safe.cowsSold ?? {},
    cowsTraded: safe.cowsTraded ?? 0,
    cowTradeTimeoutId: null,
    cropsHarvested: safe.cropsHarvested ?? {},
    dayCount: safe.dayCount ?? 1,
    experience: safe.experience ?? 0,
    farmName: safe.farmName ?? 'Cozy Farm',
    farmhandShuffle: {
      isMatchInProgress: safe.farmhandShuffle?.isMatchInProgress ?? false,
      wager: safe.farmhandShuffle?.wager ?? 0,
      serializedMatch: safe.farmhandShuffle?.serializedMatch ?? null,
      totalMatchesPlayed: safe.farmhandShuffle?.totalMatchesPlayed ?? 0,
      totalWins: safe.farmhandShuffle?.totalWins ?? 0,
      totalLosses: safe.farmhandShuffle?.totalLosses ?? 0,
      currentWinStreak: safe.farmhandShuffle?.currentWinStreak ?? 0,
      longestWinStreak: safe.farmhandShuffle?.longestWinStreak ?? 0,
    },
    field: decodeMatrix(safe.field, createNewField),
    fieldMode: fieldMode.OBSERVE,
    forest: decodeMatrix(safe.forest, createNewForest),
    treesChopped: safe.treesChopped ?? 0,
    treeFruitsHarvested: safe.treeFruitsHarvested ?? {},
    mulchApplied: safe.mulchApplied ?? {},
    getCowAccept: null,
    getCowReject: null,
    getCowTradeRequest: null,
    getPeerMetadata: null,
    hasBooted: true,
    hasProducedRainbowFertilizer: safe.hasProducedRainbowFertilizer ?? false,
    heartbeatTimeoutId: null,
    historicalDailyLosses: Array.isArray(safe.historicalDailyLosses)
      ? safe.historicalDailyLosses
      : [],
    historicalDailyRevenue: Array.isArray(safe.historicalDailyRevenue)
      ? safe.historicalDailyRevenue
      : [],
    historicalValueAdjustments: Array.isArray(safe.historicalValueAdjustments)
      ? safe.historicalValueAdjustments
      : [],
    hoveredPlotRangeSize: safe.hoveredPlotRangeSize ?? 0,
    playerId: safe.playerId ?? 'shared-farm',
    inventory: Array.isArray(safe.inventory) ? safe.inventory : [],
    inventoryLimit: safe.inventoryLimit ?? INITIAL_STORAGE_LIMIT,
    isAwaitingCowTradeRequest: false,
    isAwaitingNetworkRequest: false,
    isCombineEnabled: safe.isCombineEnabled ?? true,
    isMenuOpen: false,
    itemsSold: safe.itemsSold ?? {},
    cellarItemsSold: safe.cellarItemsSold ?? {},
    isChatOpen: false,
    isDialogViewOpen: false,
    isOnline: false,
    isWaitingForDayToCompleteIncrementing: false,
    learnedRecipes: safe.learnedRecipes ?? {},
    loanBalance: safe.loanBalance ?? STANDARD_LOAN_AMOUNT,
    loansTakenOut: safe.loansTakenOut ?? 1,
    money: safe.money ?? 0,
    latestNotification: null,
    newDayNotifications: Array.isArray(safe.newDayNotifications)
      ? safe.newDayNotifications
      : [],
    notificationLog: Array.isArray(safe.notificationLog)
      ? safe.notificationLog
      : [],
    notificationDuration:
      safe.notificationDuration ?? NOTIFICATION_DURATION_DEFAULT,
    peers: {},
    peerRoom: null,
    pendingPeerMessages: [],
    latestPeerMessages: [],
    sendPeerMetadata: null,
    selectedCowId: '',
    selectedForestItemId: '',
    selectedItemId: '',
    priceCrashes: safe.priceCrashes ?? {},
    priceSurges: safe.priceSurges ?? {},
    profitabilityStreak: safe.profitabilityStreak ?? 0,
    recipesMade: safe.recipesMade ?? {},
    record7dayProfitAverage: safe.record7dayProfitAverage ?? 0,
    recordProfitabilityStreak: safe.recordProfitabilityStreak ?? 0,
    recordSingleDayProfit: safe.recordSingleDayProfit ?? 0,
    revenue: safe.revenue ?? 0,
    redirect: '',
    room: 'couple-farm',
    sendCowAccept: null,
    sendCowReject: null,
    purchasedCombine: safe.purchasedCombine ?? 0,
    purchasedComposter: safe.purchasedComposter ?? 0,
    purchasedCowPen: safe.purchasedCowPen ?? 0,
    purchasedCellar: safe.purchasedCellar ?? 0,
    purchasedField: safe.purchasedField ?? 0,
    purchasedForest: safe.purchasedForest ?? 0,
    purchasedSmelter: safe.purchasedSmelter ?? 0,
    purchasedWoodChipper: safe.purchasedWoodChipper ?? 0,
    sendCowTradeRequest: null,
    showHomeScreen: safe.showHomeScreen ?? false,
    showNotifications: safe.showNotifications ?? true,
    stageFocus: stageFocusType.FIELD,
    todaysNotifications: [],
    todaysLosses: safe.todaysLosses ?? 0,
    todaysPurchases: safe.todaysPurchases ?? {},
    todaysRevenue: safe.todaysRevenue ?? 0,
    todaysStartingInventory: safe.todaysStartingInventory ?? {},
    toolLevels: {
      AXE: toolLevel.UNAVAILABLE,
      HOE: toolLevel.DEFAULT,
      PICKER_POLE: toolLevel.UNAVAILABLE,
      SCYTHE: toolLevel.DEFAULT,
      SHOVEL: toolLevel.UNAVAILABLE,
      WATERING_CAN: toolLevel.DEFAULT,
      ...(safe.toolLevels ?? {}),
    },
    useAlternateEndDayButtonPosition:
      safe.useAlternateEndDayButtonPosition ?? false,
    valueAdjustments: safe.valueAdjustments ?? {},
    version: safe.version ?? '1.24.4',
    schemaVersion: safe.schemaVersion ?? CURRENT_SCHEMA_VERSION,
    rev: safe.rev ?? 1,
    lastTickServerAt: safe.lastTickServerAt ?? Date.now(),
    lastActionBy: safe.lastActionBy ?? '',
    lastActionAt: safe.lastActionAt ?? Date.now(),
    lastDaySummary: safe.lastDaySummary ?? null,
  }
}
