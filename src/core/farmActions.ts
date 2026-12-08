import {
  INITIAL_STORAGE_LIMIT,
  NOTIFICATION_DURATION_DEFAULT,
  PURCHASABLE_FOREST_SIZES,
  PURCHASEABLE_CELLARS,
  PURCHASEABLE_COMBINES,
  PURCHASEABLE_COMPOSTERS,
  PURCHASEABLE_COW_PENS,
  PURCHASEABLE_FIELD_SIZES,
  PURCHASEABLE_SMELTERS,
  PURCHASEABLE_WOOD_CHIPPERS,
  STANDARD_LOAN_AMOUNT,
} from '../farmhand/constants.js'
import { scarecrow } from '../farmhand/data/items.js'
import { itemsMap, recipesMap, upgradesMap } from '../farmhand/data/maps.js'
import {
  dialogView,
  fieldMode,
  stageFocusType,
  toolLevel,
  toolType,
} from '../farmhand/enums.js'
import { adjustLoan } from '../farmhand/game-logic/reducers/adjustLoan.js'
import { changeCowAutomaticHugState } from '../farmhand/game-logic/reducers/changeCowAutomaticHugState.js'
import { changeCowBreedingPenResident } from '../farmhand/game-logic/reducers/changeCowBreedingPenResident.js'
import { changeCowName } from '../farmhand/game-logic/reducers/changeCowName.js'
import { chopForestPlot } from '../farmhand/game-logic/reducers/chopForestPlot.js'
import { clearPlot } from '../farmhand/game-logic/reducers/clearPlot.js'
import { computeStateForNextDay } from '../farmhand/game-logic/reducers/computeStateForNextDay.js'
import { fertilizePlot } from '../farmhand/game-logic/reducers/fertilizePlot.js'
import { harvestForestPlot } from '../farmhand/game-logic/reducers/harvestForestPlot.js'
import { harvestPlot } from '../farmhand/game-logic/reducers/harvestPlot.js'
import { hugCow } from '../farmhand/game-logic/reducers/hugCow.js'
import { makeFermentationRecipe } from '../farmhand/game-logic/reducers/makeFermentationRecipe.js'
import { makeRecipe } from '../farmhand/game-logic/reducers/makeRecipe.js'
import { makeWine } from '../farmhand/game-logic/reducers/makeWine.js'
import { minePlot } from '../farmhand/game-logic/reducers/minePlot.js'
import { mulchForestPlot } from '../farmhand/game-logic/reducers/mulchForestPlot.js'
import { placeFarmhandShuffleWager } from '../farmhand/game-logic/reducers/placeFarmhandShuffleWager.js'
import { plantInPlot } from '../farmhand/game-logic/reducers/plantInPlot.js'
import { plantTreeInPlot } from '../farmhand/game-logic/reducers/plantTreeInPlot.js'
import { processLevelUp } from '../farmhand/game-logic/reducers/processLevelUp.js'
import { purchaseCellar } from '../farmhand/game-logic/reducers/purchaseCellar.js'
import { purchaseCombine } from '../farmhand/game-logic/reducers/purchaseCombine.js'
import { purchaseComposter } from '../farmhand/game-logic/reducers/purchaseComposter.js'
import { purchaseCow } from '../farmhand/game-logic/reducers/purchaseCow.js'
import { purchaseCowPen } from '../farmhand/game-logic/reducers/purchaseCowPen.js'
import { purchaseField } from '../farmhand/game-logic/reducers/purchaseField.js'
import { purchaseForest } from '../farmhand/game-logic/reducers/purchaseForest.js'
import { purchaseItem } from '../farmhand/game-logic/reducers/purchaseItem.js'
import { purchaseSmelter } from '../farmhand/game-logic/reducers/purchaseSmelter.js'
import { purchaseStorageExpansion } from '../farmhand/game-logic/reducers/purchaseStorageExpansion.js'
import { purchaseWoodChipper } from '../farmhand/game-logic/reducers/purchaseWoodChipper.js'
import { refundUnresumableFarmhandShuffleMatch } from '../farmhand/game-logic/reducers/refundUnresumableFarmhandShuffleMatch.js'
import { saveFarmhandShuffleMatch } from '../farmhand/game-logic/reducers/saveFarmhandShuffleMatch.js'
import { sellCow } from '../farmhand/game-logic/reducers/sellCow.js'
import { sellItem } from '../farmhand/game-logic/reducers/sellItem.js'
import { sellKeg } from '../farmhand/game-logic/reducers/sellKeg.js'
import { setLightningRod } from '../farmhand/game-logic/reducers/setLightningRod.js'
import { setScarecrow } from '../farmhand/game-logic/reducers/setScarecrow.js'
import { setSprinkler } from '../farmhand/game-logic/reducers/setSprinkler.js'
import { settleFarmhandShuffleMatch } from '../farmhand/game-logic/reducers/settleFarmhandShuffleMatch.js'
import { unlockTool } from '../farmhand/game-logic/reducers/unlockTool.js'
import { updateAchievements } from '../farmhand/game-logic/reducers/updateAchievements.js'
import { updateLearnedRecipes } from '../farmhand/game-logic/reducers/updateLearnedRecipes.js'
import { upgradeTool } from '../farmhand/game-logic/reducers/upgradeTool.js'
import { waterAllPlots } from '../farmhand/game-logic/reducers/waterAllPlots.js'
import { waterPlot } from '../farmhand/game-logic/reducers/waterPlot.js'
import { withdrawCow } from '../farmhand/game-logic/reducers/withdrawCow.js'
import { wineService } from '../farmhand/services/wine.js'
import { createNewField } from '../farmhand/utils/createNewField.js'
import { createNewForest } from '../farmhand/utils/createNewForest.js'
import { generateCow } from '../farmhand/utils/generateCow.js'
import { levelAchieved } from '../farmhand/utils/levelAchieved.js'
import { moneyTotal } from '../farmhand/utils/moneyTotal.js'
import { computeOfflineCatchup } from './cozyClock.js'
import { PartnerProfile, sanitizeFarmName } from './profile.js'

export const CURRENT_SCHEMA_VERSION = 1

export interface SharedFarmState extends farmhand.state {
  schemaVersion: number
  rev: number
  lastTickServerAt: number
  lastActionBy?: string
  lastActionAt?: number
  lastDaySummary?: string | null
}

export interface GridCoord {
  x: number
  y: number
}

export type FarmAction =
  | {
      type: 'FIELD_BATCH_INTERACT'
      mode: fieldMode
      selectedItemId?: string
      coords: GridCoord[]
    }
  | { type: 'WATER_ALL_PLOTS' }
  | {
      type: 'FOREST_BATCH_INTERACT'
      mode: 'PLANT' | 'CHOP' | 'HARVEST_FRUIT' | 'FERTILIZE'
      selectedItemId?: string
      coords: GridCoord[]
    }
  | { type: 'BUY_ITEM'; itemId: string; quantity: number }
  | { type: 'SELL_ITEM'; itemId: string; quantity: number }
  | { type: 'ADJUST_LOAN'; amount: number }
  | { type: 'PURCHASE_FIELD'; fieldId: number }
  | { type: 'PURCHASE_FOREST'; forestId: number }
  | { type: 'PURCHASE_COW_PEN'; cowPenId: number }
  | { type: 'PURCHASE_CELLAR'; cellarId: number }
  | { type: 'PURCHASE_COMBINE'; combineId: number }
  | { type: 'PURCHASE_COMPOSTER'; composterId: number }
  | { type: 'PURCHASE_SMELTER'; smelterId: number }
  | { type: 'PURCHASE_WOOD_CHIPPER'; woodChipperId: number }
  | { type: 'PURCHASE_STORAGE_EXPANSION' }
  | { type: 'UPGRADE_TOOL'; upgradeId: string }
  | { type: 'UNLOCK_TOOL'; tool: toolType }
  | { type: 'TOGGLE_COMBINE'; enabled: boolean }
  | { type: 'BUY_COW' }
  | { type: 'SELL_COW'; cowId: string }
  | { type: 'HUG_COW'; cowId: string }
  | { type: 'RENAME_COW'; cowId: string; name: string }
  | { type: 'TOGGLE_COW_AUTOHUG'; cowId: string; enabled: boolean }
  | { type: 'SET_BREEDING_SLOT'; cowId: string; isAdding: boolean }
  | { type: 'WITHDRAW_COW'; cowId: string }
  | { type: 'CRAFT_RECIPE'; recipeId: string; quantity: number }
  | { type: 'KEG_ITEM'; itemId: string; quantity: number }
  | { type: 'SELL_KEG'; kegId: string }
  | { type: 'SLEEP_NEXT_DAY'; expectedDayCount: number }
  | { type: 'APPLY_OFFLINE_CATCHUP'; serverNow: number }
  | { type: 'RENAME_FARM'; farmName: string }
  | { type: 'SHUFFLE_PLACE_WAGER'; wager: number }
  | {
      type: 'SHUFFLE_SAVE_CHECKPOINT'
      serializedMatch: farmhand.SerializedFarmhandShuffleMatch
    }
  | {
      type: 'SHUFFLE_SETTLE_MATCH'
      winnerId: string | null
      userPlayerId: string
    }
  | { type: 'SHUFFLE_REFUND_UNRESUMABLE' }

export interface ActionOutcome {
  nextState: SharedFarmState
  toastSummary?: string
}

export function createInitialSharedFarmState(
  farmName: string,
  serverNow: number
): SharedFarmState {
  const base: farmhand.state = {
    activePlayers: null,
    allowCustomPeerCowNames: true,
    cellarInventory: [],
    currentDialogView: dialogView.NONE,
    completedAchievements: {},
    cowForSale: generateCow(),
    cowBreedingPen: { cowId1: null, cowId2: null, daysUntilBirth: -1 },
    cowColorsPurchased: {
      BLUE: 0,
      BROWN: 0,
      GREEN: 0,
      ORANGE: 0,
      PURPLE: 0,
      RAINBOW: 0,
      WHITE: 0,
      YELLOW: 0,
    },
    cowIdOfferedForTrade: '',
    cowInventory: [],
    cowsSold: {},
    cowsTraded: 0,
    cowTradeTimeoutId: null,
    cropsHarvested: {},
    dayCount: 0,
    experience: 0,
    farmName: sanitizeFarmName(farmName),
    farmhandShuffle: {
      isMatchInProgress: false,
      wager: 0,
      serializedMatch: null,
      totalMatchesPlayed: 0,
      totalWins: 0,
      totalLosses: 0,
      currentWinStreak: 0,
      longestWinStreak: 0,
    },
    field: createNewField(),
    fieldMode: fieldMode.OBSERVE,
    forest: createNewForest(),
    treesChopped: 0,
    treeFruitsHarvested: {},
    mulchApplied: {},
    getCowAccept: null,
    getCowReject: null,
    getCowTradeRequest: null,
    getPeerMetadata: null,
    hasBooted: true,
    hasProducedRainbowFertilizer: false,
    heartbeatTimeoutId: null,
    historicalDailyLosses: [],
    historicalDailyRevenue: [],
    historicalValueAdjustments: [],
    hoveredPlotRangeSize: 0,
    playerId: 'shared-farm',
    inventory: [{ id: scarecrow.id, quantity: 1 }],
    inventoryLimit: INITIAL_STORAGE_LIMIT,
    isAwaitingCowTradeRequest: false,
    isAwaitingNetworkRequest: false,
    isCombineEnabled: true,
    isMenuOpen: false,
    itemsSold: {},
    cellarItemsSold: {},
    isChatOpen: false,
    isDialogViewOpen: false,
    isOnline: false,
    isWaitingForDayToCompleteIncrementing: false,
    learnedRecipes: {},
    loanBalance: STANDARD_LOAN_AMOUNT,
    loansTakenOut: 1,
    money: STANDARD_LOAN_AMOUNT,
    latestNotification: null,
    newDayNotifications: [],
    notificationLog: [],
    notificationDuration: NOTIFICATION_DURATION_DEFAULT,
    peers: {},
    peerRoom: null,
    pendingPeerMessages: [],
    latestPeerMessages: [],
    sendPeerMetadata: null,
    selectedCowId: '',
    selectedForestItemId: '',
    selectedItemId: '',
    priceCrashes: {},
    priceSurges: {},
    profitabilityStreak: 0,
    recipesMade: {},
    record7dayProfitAverage: 0,
    recordProfitabilityStreak: 0,
    recordSingleDayProfit: 0,
    revenue: 0,
    redirect: '',
    room: 'couple-farm',
    sendCowAccept: null,
    sendCowReject: null,
    purchasedCombine: 0,
    purchasedComposter: 0,
    purchasedCowPen: 0,
    purchasedCellar: 0,
    purchasedField: 0,
    purchasedForest: 0,
    purchasedSmelter: 0,
    purchasedWoodChipper: 0,
    sendCowTradeRequest: null,
    showHomeScreen: false,
    showNotifications: true,
    stageFocus: stageFocusType.FIELD,
    todaysNotifications: [],
    todaysLosses: 0,
    todaysPurchases: {},
    todaysRevenue: 0,
    todaysStartingInventory: {},
    toolLevels: {
      AXE: toolLevel.UNAVAILABLE,
      HOE: toolLevel.DEFAULT,
      PICKER_POLE: toolLevel.UNAVAILABLE,
      SCYTHE: toolLevel.DEFAULT,
      SHOVEL: toolLevel.UNAVAILABLE,
      WATERING_CAN: toolLevel.DEFAULT,
    },
    useAlternateEndDayButtonPosition: false,
    valueAdjustments: {},
    version: '1.24.4',
  }

  const day1 = computeStateForNextDay(base, true)
  return {
    ...day1,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    rev: 1,
    lastTickServerAt: serverNow,
    lastDaySummary: null,
  }
}

function dedupeCoords(coords: GridCoord[], rows: number, cols: number): GridCoord[] {
  const seen = new Set<string>()
  const valid: GridCoord[] = []
  for (const c of coords) {
    if (c.x < 0 || c.y < 0 || c.y >= rows || c.x >= cols) continue
    const k = `${c.x}_${c.y}`
    if (seen.has(k)) continue
    seen.add(k)
    valid.push(c)
  }
  return valid
}

function applyFieldBatch(
  state: SharedFarmState,
  mode: fieldMode,
  selectedItemId: string | undefined,
  coords: GridCoord[],
  actorName: string
): { state: farmhand.state; toastSummary?: string } {
  const rows = state.field.length
  const cols = state.field[0]?.length ?? 0
  const validCoords = dedupeCoords(coords, rows, cols)
  if (validCoords.length === 0) return { state }

  let next: farmhand.state = {
    ...state,
    selectedItemId: selectedItemId ?? state.selectedItemId,
  }
  let changed = 0

  for (const { x, y } of validCoords) {
    const before = next
    switch (mode) {
      case fieldMode.PLANT:
        next = plantInPlot(next, x, y, selectedItemId || next.selectedItemId)
        break
      case fieldMode.WATER:
        next = waterPlot(next, x, y)
        break
      case fieldMode.HARVEST:
        next = harvestPlot(next, x, y)
        break
      case fieldMode.FERTILIZE:
        next = fertilizePlot(next, x, y)
        break
      case fieldMode.CLEANUP:
        next = clearPlot(next, x, y)
        break
      case fieldMode.MINE:
        next = minePlot(next, x, y)
        break
      case fieldMode.SET_SPRINKLER:
        next = setSprinkler(next, x, y)
        break
      case fieldMode.SET_SCARECROW:
        next = setScarecrow(next, x, y)
        break
      case fieldMode.SET_LIGHTNING_ROD:
        next = setLightningRod(next, x, y)
        break
      default:
        break
    }
    if (next !== before) changed++
  }

  if (changed === 0) return { state }

  const verbMap: Partial<Record<fieldMode, string>> = {
    [fieldMode.PLANT]: 'planted',
    [fieldMode.WATER]: 'watered',
    [fieldMode.HARVEST]: 'harvested',
    [fieldMode.FERTILIZE]: 'fertilized',
    [fieldMode.CLEANUP]: 'cleared',
    [fieldMode.MINE]: 'mined',
    [fieldMode.SET_SPRINKLER]: 'placed sprinkler on',
    [fieldMode.SET_SCARECROW]: 'placed scarecrow on',
    [fieldMode.SET_LIGHTNING_ROD]: 'placed lightning rod on',
  }
  const verb = verbMap[mode] ?? 'tended'
  return {
    state: next,
    toastSummary: `${actorName} ${verb} ${changed} ${changed === 1 ? 'plot' : 'plots'}`,
  }
}

function applyForestBatch(
  state: SharedFarmState,
  mode: 'PLANT' | 'CHOP' | 'HARVEST_FRUIT' | 'FERTILIZE',
  selectedItemId: string | undefined,
  coords: GridCoord[],
  actorName: string
): { state: farmhand.state; toastSummary?: string } {
  const rows = state.forest.length
  const cols = state.forest[0]?.length ?? 0
  const validCoords = dedupeCoords(coords, rows, cols)
  if (validCoords.length === 0) return { state }

  let next: farmhand.state = {
    ...state,
    selectedForestItemId:
      mode === 'PLANT' ? selectedItemId ?? state.selectedForestItemId : state.selectedForestItemId,
    selectedItemId:
      mode === 'FERTILIZE' ? selectedItemId ?? state.selectedItemId : state.selectedItemId,
  }
  let changed = 0

  for (const { x, y } of validCoords) {
    const before = next
    if (mode === 'PLANT') {
      next = plantTreeInPlot(next, x, y, selectedItemId || next.selectedForestItemId)
    } else if (mode === 'CHOP') {
      next = chopForestPlot(next, x, y)
    } else if (mode === 'HARVEST_FRUIT') {
      next = harvestForestPlot(next, x, y)
    } else if (mode === 'FERTILIZE') {
      next = mulchForestPlot(next, x, y)
    }
    if (next !== before) changed++
  }

  if (changed === 0) return { state }
  const verb =
    mode === 'PLANT'
      ? 'planted trees on'
      : mode === 'CHOP'
        ? 'chopped'
        : mode === 'HARVEST_FRUIT'
          ? 'picked fruit on'
          : 'mulched'
  return {
    state: next,
    toastSummary: `${actorName} ${verb} ${changed} forest ${changed === 1 ? 'plot' : 'plots'}`,
  }
}

export function applyFarmAction(
  state: SharedFarmState,
  action: FarmAction,
  actor: PartnerProfile,
  serverNow: number
): ActionOutcome {
  const prevState = state
  const prevLevel = levelAchieved(state.experience)
  let next: farmhand.state = state
  let nextTickServerAt = state.lastTickServerAt
  let lastDaySummary = state.lastDaySummary ?? null
  let toastSummary: string | undefined

  switch (action.type) {
    case 'FIELD_BATCH_INTERACT': {
      const res = applyFieldBatch(
        state,
        action.mode,
        action.selectedItemId,
        action.coords,
        actor.name
      )
      next = res.state
      toastSummary = res.toastSummary
      break
    }

    case 'WATER_ALL_PLOTS': {
      next = waterAllPlots(state)
      if (next !== state) toastSummary = `${actor.name} watered the field 💧`
      break
    }

    case 'FOREST_BATCH_INTERACT': {
      const res = applyForestBatch(
        state,
        action.mode,
        action.selectedItemId,
        action.coords,
        actor.name
      )
      next = res.state
      toastSummary = res.toastSummary
      break
    }

    case 'BUY_ITEM': {
      const item = itemsMap[action.itemId]
      const qty = Math.max(0, Math.floor(action.quantity))
      if (item && qty > 0) {
        next = purchaseItem(state, item, qty)
        if (next !== state) {
          toastSummary = `${actor.name} bought ${qty}× ${item.name}`
        }
      }
      break
    }

    case 'SELL_ITEM': {
      const item = itemsMap[action.itemId]
      const owned = state.inventory.find(i => i.id === action.itemId)?.quantity ?? 0
      const qty = Math.min(owned, Math.max(0, Math.floor(action.quantity)))
      if (item && qty > 0) {
        next = sellItem(state, { id: item.id }, qty)
        if (next !== state) {
          toastSummary = `${actor.name} sold ${qty}× ${item.name}`
        }
      }
      break
    }

    case 'ADJUST_LOAN': {
      const raw = action.amount
      if (!Number.isFinite(raw) || raw === 0) break
      if (raw < 0) {
        const pay = Math.min(state.loanBalance, state.money, Math.abs(raw))
        if (pay > 0) {
          next = adjustLoan(state, -pay)
          toastSummary = `${actor.name} paid $${pay.toFixed(2)} toward loan`
        }
      } else {
        next = adjustLoan(state, raw)
        toastSummary = `${actor.name} borrowed $${raw.toFixed(2)}`
      }
      break
    }

    case 'PURCHASE_FIELD': {
      const tier = PURCHASEABLE_FIELD_SIZES.get(action.fieldId)
      if (tier && state.purchasedField < action.fieldId && state.money >= tier.price) {
        next = purchaseField(state, action.fieldId)
        toastSummary = `${actor.name} expanded the Field!`
      }
      break
    }

    case 'PURCHASE_FOREST': {
      const tier = PURCHASABLE_FOREST_SIZES.get(action.forestId)
      if (tier && state.purchasedForest < action.forestId && state.money >= tier.price) {
        next = purchaseForest(state, action.forestId)
        toastSummary = `${actor.name} expanded the Forest!`
      }
      break
    }

    case 'PURCHASE_COW_PEN': {
      const tier = PURCHASEABLE_COW_PENS.get(action.cowPenId)
      if (tier && state.purchasedCowPen < action.cowPenId && state.money >= tier.price) {
        next = purchaseCowPen(state, action.cowPenId)
        toastSummary = `${actor.name} upgraded the Cow Pen!`
      }
      break
    }

    case 'PURCHASE_CELLAR': {
      const tier = PURCHASEABLE_CELLARS.get(action.cellarId)
      if (tier && state.purchasedCellar < action.cellarId && state.money >= tier.price) {
        next = purchaseCellar(state, action.cellarId)
        toastSummary = `${actor.name} upgraded the Cellar!`
      }
      break
    }

    case 'PURCHASE_COMBINE': {
      const tier = PURCHASEABLE_COMBINES.get(action.combineId)
      if (tier && state.purchasedCombine < action.combineId && state.money >= tier.price) {
        next = purchaseCombine(state, action.combineId)
        toastSummary = `${actor.name} bought a Combine!`
      }
      break
    }

    case 'PURCHASE_COMPOSTER': {
      const tier = PURCHASEABLE_COMPOSTERS.get(action.composterId)
      if (tier && state.purchasedComposter < action.composterId && state.money >= tier.price) {
        next = purchaseComposter(state, action.composterId)
        toastSummary = `${actor.name} unlocked Composting!`
      }
      break
    }

    case 'PURCHASE_SMELTER': {
      const tier = PURCHASEABLE_SMELTERS.get(action.smelterId)
      if (tier && state.purchasedSmelter < action.smelterId && state.money >= tier.price) {
        next = purchaseSmelter(state, action.smelterId)
        toastSummary = `${actor.name} unlocked the Forge!`
      }
      break
    }

    case 'PURCHASE_WOOD_CHIPPER': {
      const tier = PURCHASEABLE_WOOD_CHIPPERS.get(action.woodChipperId)
      if (tier && state.purchasedWoodChipper < action.woodChipperId && state.money >= tier.price) {
        next = purchaseWoodChipper(state, action.woodChipperId)
        toastSummary = `${actor.name} unlocked the Wood Chipper!`
      }
      break
    }

    case 'PURCHASE_STORAGE_EXPANSION': {
      next = purchaseStorageExpansion(state)
      if (next !== state) toastSummary = `${actor.name} expanded Barn Storage!`
      break
    }

    case 'UPGRADE_TOOL': {
      const upg = upgradesMap[action.upgradeId]
      if (upg) {
        next = upgradeTool(state, upg)
        if (next !== state) toastSummary = `${actor.name} forged ${upg.name}!`
      }
      break
    }

    case 'UNLOCK_TOOL': {
      next = unlockTool(state, action.tool)
      break
    }

    case 'TOGGLE_COMBINE': {
      next = { ...state, isCombineEnabled: action.enabled }
      break
    }

    case 'BUY_COW': {
      next = purchaseCow(state, state.cowForSale)
      if (next !== state) {
        toastSummary = `${actor.name} adopted ${state.cowForSale.name} 🐮`
      }
      break
    }

    case 'SELL_COW': {
      const cow = state.cowInventory.find(c => c.id === action.cowId)
      if (cow) {
        next = sellCow(state, cow)
        if (next !== state) toastSummary = `${actor.name} sold ${cow.name}`
      }
      break
    }

    case 'HUG_COW': {
      const cow = state.cowInventory.find(c => c.id === action.cowId)
      if (cow) {
        next = hugCow(state, action.cowId)
        if (next !== state) toastSummary = `${actor.name} hugged ${cow.name} 💕`
      }
      break
    }

    case 'RENAME_COW': {
      next = changeCowName(state, action.cowId, action.name)
      break
    }

    case 'TOGGLE_COW_AUTOHUG': {
      const cow = state.cowInventory.find(c => c.id === action.cowId)
      if (cow) {
        next = changeCowAutomaticHugState(state, cow, action.enabled)
      }
      break
    }

    case 'SET_BREEDING_SLOT': {
      const cow = state.cowInventory.find(c => c.id === action.cowId)
      if (cow) {
        next = changeCowBreedingPenResident(state, cow, action.isAdding)
      }
      break
    }

    case 'WITHDRAW_COW': {
      next = withdrawCow(state, action.cowId)
      break
    }

    case 'CRAFT_RECIPE': {
      const recipe = recipesMap[action.recipeId]
      const qty = Math.max(1, Math.floor(action.quantity))
      if (recipe) {
        next = makeRecipe(state, recipe, qty)
        if (next !== state) {
          toastSummary = `${actor.name} crafted ${qty}× ${recipe.name}`
        }
      }
      break
    }

    case 'KEG_ITEM': {
      const item = itemsMap[action.itemId]
      const qty = Math.max(1, Math.floor(action.quantity))
      if (item) {
        if ('cropFamily' in item && (item as farmhand.grape).wineId) {
          next = makeWine(state, item as farmhand.grape, qty)
        } else {
          next = makeFermentationRecipe(state, item, qty)
        }
        if (next !== state) {
          toastSummary = `${actor.name} started ${qty} keg(s) of ${item.name} 🍷`
        }
      }
      break
    }

    case 'SELL_KEG': {
      const keg = state.cellarInventory.find(k => k.id === action.kegId)
      if (keg) {
        next = sellKeg(state, keg)
        if (next !== state) {
          const item = itemsMap[keg.itemId]
          toastSummary = `${actor.name} sold aged ${item?.name ?? 'keg'}`
        }
      }
      break
    }

    case 'SLEEP_NEXT_DAY': {
      if (state.dayCount !== action.expectedDayCount) {
        // Idempotency guard so dual sleep triggers never double-advance
        return { nextState: state }
      }
      next = computeStateForNextDay(state, false, { offlineSafe: false })
      nextTickServerAt = serverNow
      lastDaySummary = `Day ${next.dayCount} dawned! (${actor.name} & partner rested)`
      toastSummary = `☀️ Day ${next.dayCount} has begun!`
      break
    }

    case 'APPLY_OFFLINE_CATCHUP': {
      const catchup = computeOfflineCatchup(
        state,
        state.lastTickServerAt,
        action.serverNow
      )
      if (catchup.daysAdvanced <= 0) {
        return { nextState: state }
      }
      next = catchup.nextState
      nextTickServerAt = catchup.nextTickServerAt
      lastDaySummary = catchup.summary
      toastSummary = `🌙 +${catchup.daysAdvanced} cozy offline ${
        catchup.daysAdvanced === 1 ? 'day' : 'days'
      } applied`
      break
    }

    case 'RENAME_FARM': {
      next = { ...state, farmName: sanitizeFarmName(action.farmName) }
      toastSummary = `${actor.name} renamed the farm to ${next.farmName}`
      break
    }

    case 'SHUFFLE_PLACE_WAGER': {
      next = placeFarmhandShuffleWager(state, action.wager)
      break
    }

    case 'SHUFFLE_SAVE_CHECKPOINT': {
      next = saveFarmhandShuffleMatch(state, action.serializedMatch)
      break
    }

    case 'SHUFFLE_SETTLE_MATCH': {
      next = settleFarmhandShuffleMatch(
        state,
        action.winnerId,
        action.userPlayerId
      )
      if (next !== state) {
        const won = action.winnerId === action.userPlayerId
        toastSummary = won
          ? `${actor.name} won Farmhand Shuffle! 🃏`
          : `${actor.name} finished Farmhand Shuffle 🃏`
      }
      break
    }

    case 'SHUFFLE_REFUND_UNRESUMABLE': {
      next = refundUnresumableFarmhandShuffleMatch(state)
      break
    }
  }

  // Run Farmhand's invariant finishers cleanly if state changed
  if (next !== prevState) {
    next = updateLearnedRecipes(next)
    next = updateAchievements(next, prevState)
    next = processLevelUp(next, prevLevel)
  }

  const finalState: SharedFarmState = {
    ...next,
    money: moneyTotal(next.money, 0),
    schemaVersion: state.schemaVersion || CURRENT_SCHEMA_VERSION,
    rev: next !== prevState || nextTickServerAt !== state.lastTickServerAt ? state.rev + 1 : state.rev,
    lastTickServerAt: nextTickServerAt,
    lastActionBy: next !== prevState ? actor.name : state.lastActionBy,
    lastActionAt: next !== prevState ? serverNow : state.lastActionAt,
    lastDaySummary,
  }

  return {
    nextState: finalState,
    toastSummary,
  }
}
