export type ShuffleCardKind = 'crop' | 'water' | 'event' | 'tool'

export interface ShuffleCardDef {
  id: string
  name: string
  kind: ShuffleCardKind
  emoji: string
  seedCost: number
  baseValue: number
  waterNeeded: number
  description: string
}

export const SHUFFLE_CARDS: Record<string, ShuffleCardDef> = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    kind: 'crop',
    emoji: '🥕',
    seedCost: 5,
    baseValue: 14,
    waterNeeded: 1,
    description: 'Fast 1-water crop.',
  },
  pea: {
    id: 'pea',
    name: 'Pea',
    kind: 'crop',
    emoji: '🫛',
    seedCost: 6,
    baseValue: 17,
    waterNeeded: 1,
    description: 'Crisp 1-water crop.',
  },
  corn: {
    id: 'corn',
    name: 'Corn',
    kind: 'crop',
    emoji: '🌽',
    seedCost: 8,
    baseValue: 24,
    waterNeeded: 2,
    description: 'Steady 2-water crop.',
  },
  garlic: {
    id: 'garlic',
    name: 'Garlic',
    kind: 'crop',
    emoji: '🧄',
    seedCost: 10,
    baseValue: 28,
    waterNeeded: 2,
    description: 'Savory 2-water crop.',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    kind: 'crop',
    emoji: '🍅',
    seedCost: 12,
    baseValue: 34,
    waterNeeded: 2,
    description: 'Juicy 2-water crop.',
  },
  potato: {
    id: 'potato',
    name: 'Potato',
    kind: 'crop',
    emoji: '🥔',
    seedCost: 14,
    baseValue: 38,
    waterNeeded: 2,
    description: 'Hearty 2-water crop.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    kind: 'crop',
    emoji: '🎃',
    seedCost: 18,
    baseValue: 54,
    waterNeeded: 3,
    description: 'Big prize 3-water crop.',
  },
  water: {
    id: 'water',
    name: 'Watering Can',
    kind: 'water',
    emoji: '💧',
    seedCost: 0,
    baseValue: 0,
    waterNeeded: 0,
    description: 'Waters 1 planted crop on your field.',
  },
  rain: {
    id: 'rain',
    name: 'Rain Shower',
    kind: 'event',
    emoji: '🌧️',
    seedCost: 0,
    baseValue: 0,
    waterNeeded: 0,
    description: 'Event (1/turn): Waters ALL crops on both fields.',
  },
  shovel: {
    id: 'shovel',
    name: 'Shovel',
    kind: 'tool',
    emoji: '🪓',
    seedCost: 0,
    baseValue: 0,
    waterNeeded: 0,
    description: 'Clears any crop or sprinkler on either field.',
  },
  sprinkler: {
    id: 'sprinkler',
    name: 'Sprinkler',
    kind: 'tool',
    emoji: '🚿',
    seedCost: 10,
    baseValue: 0,
    waterNeeded: 0,
    description: 'Auto-waters adjacent crops each turn ($10).',
  },
}

export interface ShuffleFieldSlot {
  kind: 'crop' | 'sprinkler'
  cardId: string
  watered: number
  waterNeeded: number
}

export interface ShufflePlayerState {
  id: string
  name: string
  color: string
  money: number
  hand: string[]
  deck: string[]
  discard: string[]
  field: Array<ShuffleFieldSlot | null>
  setupDone: boolean
}

export type ShuffleMatchStatus = 'lobby' | 'setup' | 'playing' | 'finished'

export interface CoupleShuffleMatch {
  matchId: string
  status: ShuffleMatchStatus
  rev: number
  turn: number
  currentPlayerId: string
  winnerId: string | null
  winReason: string | null
  wager: number
  communityFund: number
  eventsPlayedThisTurn: number
  marketPrices: Record<string, number>
  players: Record<string, ShufflePlayerState>
  playerOrder: string[]
  lastLog: string
  updatedAt: number
}

export type CoupleShuffleAction =
  | { type: 'CREATE_LOBBY'; playerId: string; name: string; color: string; wager: number }
  | { type: 'JOIN_LOBBY'; playerId: string; name: string; color: string }
  | { type: 'SETUP_PLANT'; playerId: string; handIndex: number; slotIndex: number }
  | { type: 'PLAY_CROP'; playerId: string; handIndex: number; slotIndex: number }
  | { type: 'PLAY_WATER'; playerId: string; handIndex: number; slotIndex: number }
  | { type: 'PLAY_EVENT'; playerId: string; handIndex: number }
  | {
      type: 'PLAY_TOOL'
      playerId: string
      handIndex: number
      targetPlayerId: string
      slotIndex: number
    }
  | { type: 'HARVEST_CROP'; playerId: string; slotIndex: number }
  | { type: 'END_TURN'; playerId: string }
  | { type: 'FORFEIT'; playerId: string }

const FIELD_SLOTS = 4
const STARTING_MONEY = 100
const TURN_RENT = 5
const MAX_HAND = 7
const DRAW_PER_TURN = 2

function createSeededRng(seedNum: number): () => number {
  let s = Math.abs(Math.floor(seedNum)) % 2147483647 || 1337
  return () => {
    s = (s * 48271) % 2147483647
    return (s - 1) / 2147483646
  }
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function buildStarterDeck(rng: () => number): string[] {
  const cards = [
    'carrot', 'carrot', 'carrot',
    'pea', 'pea',
    'corn', 'corn',
    'garlic', 'garlic',
    'tomato', 'tomato',
    'potato',
    'pumpkin',
    'water', 'water', 'water', 'water', 'water',
    'rain', 'rain',
    'shovel',
    'sprinkler',
  ]
  return shuffleArray(cards, rng)
}

function initialMarketPrices(): Record<string, number> {
  const prices: Record<string, number> = {}
  for (const def of Object.values(SHUFFLE_CARDS)) {
    if (def.kind === 'crop') prices[def.id] = def.baseValue
  }
  return prices
}

function createInitialPlayer(
  id: string,
  name: string,
  color: string,
  rng: () => number
): ShufflePlayerState {
  const deck = buildStarterDeck(rng)
  const hand: string[] = []
  // Guarantee at least one crop card in opening hand for setup
  const firstCropIdx = deck.findIndex(cid => SHUFFLE_CARDS[cid]?.kind === 'crop')
  if (firstCropIdx >= 0) {
    hand.push(...deck.splice(firstCropIdx, 1))
  }
  while (hand.length < 5 && deck.length > 0) {
    hand.push(deck.shift()!)
  }
  return {
    id,
    name,
    color,
    money: STARTING_MONEY,
    hand,
    deck,
    discard: [],
    field: Array.from({ length: FIELD_SLOTS }, () => null),
    setupDone: false,
  }
}

function drawCards(player: ShufflePlayerState, count: number, rng: () => number): ShufflePlayerState {
  let deck = [...player.deck]
  let discard = [...player.discard]
  const hand = [...player.hand]

  for (let i = 0; i < count; i++) {
    if (hand.length >= MAX_HAND) break
    if (deck.length === 0 && discard.length > 0) {
      deck = shuffleArray(discard, rng)
      discard = []
    }
    if (deck.length === 0) break
    hand.push(deck.shift()!)
  }

  return { ...player, deck, discard, hand }
}

function waterSlot(slot: ShuffleFieldSlot | null): ShuffleFieldSlot | null {
  if (!slot || slot.kind !== 'crop') return slot
  return {
    ...slot,
    watered: Math.min(slot.waterNeeded, slot.watered + 1),
  }
}

function applySprinklersForPlayer(player: ShufflePlayerState): ShufflePlayerState {
  const nextField = [...player.field]
  player.field.forEach((slot, idx) => {
    if (slot?.kind !== 'sprinkler') return
    if (idx > 0) nextField[idx - 1] = waterSlot(nextField[idx - 1])
    if (idx < nextField.length - 1) nextField[idx + 1] = waterSlot(nextField[idx + 1])
  })
  return { ...player, field: nextField }
}

function startNextTurn(match: CoupleShuffleMatch, rng: () => number): CoupleShuffleMatch {
  const [p1, p2] = match.playerOrder
  const nextId = match.currentPlayerId === p1 ? p2 : p1
  const otherId = nextId === p1 ? p2 : p1
  let nextPlayer = applySprinklersForPlayer(match.players[nextId])

  // Pay upkeep/rent into community fund
  if (nextPlayer.money < TURN_RENT) {
    return {
      ...match,
      status: 'finished',
      winnerId: otherId,
      winReason: `${nextPlayer.name} ran out of funds for turn upkeep!`,
      lastLog: `${nextPlayer.name} couldn't cover $${TURN_RENT} upkeep — ${match.players[otherId].name} wins!`,
      rev: match.rev + 1,
    }
  }

  nextPlayer = {
    ...nextPlayer,
    money: nextPlayer.money - TURN_RENT,
  }
  nextPlayer = drawCards(nextPlayer, DRAW_PER_TURN, rng)

  // Gentle market price oscillation
  const nextPrices: Record<string, number> = {}
  for (const [cid, price] of Object.entries(match.marketPrices)) {
    const base = SHUFFLE_CARDS[cid]?.baseValue ?? price
    const delta = Math.round((rng() - 0.45) * 6)
    nextPrices[cid] = Math.max(Math.round(base * 0.65), Math.min(Math.round(base * 1.6), price + delta))
  }

  return {
    ...match,
    turn: match.turn + 1,
    currentPlayerId: nextId,
    communityFund: match.communityFund + TURN_RENT,
    eventsPlayedThisTurn: 0,
    marketPrices: nextPrices,
    players: {
      ...match.players,
      [nextId]: nextPlayer,
    },
    rev: match.rev + 1,
  }
}

export function applyCoupleShuffleAction(
  current: CoupleShuffleMatch | null,
  action: CoupleShuffleAction,
  now: number
): CoupleShuffleMatch | null {
  const rng = createSeededRng(now + (current?.rev ?? 0) * 31)

  if (action.type === 'CREATE_LOBBY') {
    const p1 = createInitialPlayer(action.playerId, action.name, action.color, rng)
    return {
      matchId: `shuf_${now.toString(36)}`,
      status: 'lobby',
      rev: 1,
      turn: 0,
      currentPlayerId: action.playerId,
      winnerId: null,
      winReason: null,
      wager: Math.max(0, Math.floor(action.wager)),
      communityFund: 10,
      eventsPlayedThisTurn: 0,
      marketPrices: initialMarketPrices(),
      players: { [action.playerId]: p1 },
      playerOrder: [action.playerId],
      lastLog: `${action.name} opened a 1v1 Couple Shuffle table!`,
      updatedAt: now,
    }
  }

  if (!current) return null

  if (action.type === 'JOIN_LOBBY') {
    if (current.status !== 'lobby') return current
    if (current.players[action.playerId] || current.playerOrder.length >= 2) {
      return current
    }
    const p2 = createInitialPlayer(action.playerId, action.name, action.color, rng)
    return {
      ...current,
      status: 'setup',
      rev: current.rev + 1,
      players: { ...current.players, [action.playerId]: p2 },
      playerOrder: [...current.playerOrder, action.playerId],
      lastLog: `${action.name} joined! Both players plant 1 free opening crop.`,
      updatedAt: now,
    }
  }

  const actor = current.players[action.playerId]
  if (!actor) return current

  if (action.type === 'FORFEIT') {
    if (current.status === 'finished') return current
    const oppId = current.playerOrder.find(id => id !== action.playerId) ?? null
    return {
      ...current,
      status: 'finished',
      winnerId: oppId,
      winReason: `${actor.name} forfeited the match.`,
      lastLog: `${actor.name} folded the hand.`,
      rev: current.rev + 1,
      updatedAt: now,
    }
  }

  if (current.status === 'setup' && action.type === 'SETUP_PLANT') {
    if (actor.setupDone) return current
    const cardId = actor.hand[action.handIndex]
    const def = SHUFFLE_CARDS[cardId]
    if (!def || def.kind !== 'crop') return current
    if (action.slotIndex < 0 || action.slotIndex >= FIELD_SLOTS) return current
    if (actor.field[action.slotIndex] !== null) return current

    const hand = [...actor.hand]
    hand.splice(action.handIndex, 1)
    const field = [...actor.field]
    field[action.slotIndex] = {
      kind: 'crop',
      cardId,
      watered: 0,
      waterNeeded: def.waterNeeded,
    }

    const updatedPlayers = {
      ...current.players,
      [actor.id]: { ...actor, hand, field, setupDone: true },
    }
    const bothDone = current.playerOrder.every(id => updatedPlayers[id]?.setupDone)
    return {
      ...current,
      status: bothDone ? 'playing' : 'setup',
      turn: bothDone ? 1 : 0,
      currentPlayerId: current.playerOrder[0],
      players: updatedPlayers,
      lastLog: bothDone
        ? `Both farms planted! ${updatedPlayers[current.playerOrder[0]].name}'s turn.`
        : `${actor.name} planted their opening ${def.name} ${def.emoji}.`,
      rev: current.rev + 1,
      updatedAt: now,
    }
  }

  if (current.status !== 'playing' || current.currentPlayerId !== action.playerId) {
    return current
  }

  switch (action.type) {
    case 'PLAY_CROP': {
      const cardId = actor.hand[action.handIndex]
      const def = SHUFFLE_CARDS[cardId]
      if (!def || def.kind !== 'crop') return current
      if (actor.money < def.seedCost) return current
      if (actor.field[action.slotIndex] !== null) return current

      const hand = [...actor.hand]
      hand.splice(action.handIndex, 1)
      const field = [...actor.field]
      field[action.slotIndex] = {
        kind: 'crop',
        cardId,
        watered: 0,
        waterNeeded: def.waterNeeded,
      }
      return {
        ...current,
        players: {
          ...current.players,
          [actor.id]: { ...actor, money: actor.money - def.seedCost, hand, field },
        },
        lastLog: `${actor.name} planted ${def.emoji} ${def.name}.`,
        rev: current.rev + 1,
        updatedAt: now,
      }
    }

    case 'PLAY_WATER': {
      const cardId = actor.hand[action.handIndex]
      if (cardId !== 'water') return current
      const target = actor.field[action.slotIndex]
      if (!target || target.kind !== 'crop' || target.watered >= target.waterNeeded) {
        return current
      }

      const hand = [...actor.hand]
      hand.splice(action.handIndex, 1)
      const field = [...actor.field]
      field[action.slotIndex] = waterSlot(target)
      return {
        ...current,
        players: {
          ...current.players,
          [actor.id]: {
            ...actor,
            hand,
            discard: [...actor.discard, cardId],
            field,
          },
        },
        lastLog: `${actor.name} watered ${SHUFFLE_CARDS[target.cardId]?.emoji ?? 'crop'}!`,
        rev: current.rev + 1,
        updatedAt: now,
      }
    }

    case 'PLAY_EVENT': {
      if (current.eventsPlayedThisTurn >= 1) return current
      const cardId = actor.hand[action.handIndex]
      if (cardId !== 'rain') return current

      const hand = [...actor.hand]
      hand.splice(action.handIndex, 1)
      const nextPlayers: Record<string, ShufflePlayerState> = {}
      for (const pid of current.playerOrder) {
        const p = current.players[pid]
        const nextField = p.field.map(waterSlot)
        nextPlayers[pid] =
          pid === actor.id
            ? { ...p, hand, discard: [...p.discard, cardId], field: nextField }
            : { ...p, field: nextField }
      }
      return {
        ...current,
        eventsPlayedThisTurn: current.eventsPlayedThisTurn + 1,
        players: nextPlayers,
        lastLog: `${actor.name} played 🌧️ Rain Shower — every crop watered!`,
        rev: current.rev + 1,
        updatedAt: now,
      }
    }

    case 'PLAY_TOOL': {
      const cardId = actor.hand[action.handIndex]
      if (cardId === 'sprinkler') {
        if (action.targetPlayerId !== actor.id) return current
        if (actor.money < SHUFFLE_CARDS.sprinkler.seedCost) return current
        if (actor.field[action.slotIndex] !== null) return current
        const hand = [...actor.hand]
        hand.splice(action.handIndex, 1)
        const field = [...actor.field]
        field[action.slotIndex] = {
          kind: 'sprinkler',
          cardId: 'sprinkler',
          watered: 0,
          waterNeeded: 0,
        }
        return {
          ...current,
          players: {
            ...current.players,
            [actor.id]: {
              ...actor,
              money: actor.money - SHUFFLE_CARDS.sprinkler.seedCost,
              hand,
              field,
            },
          },
          lastLog: `${actor.name} placed a 🚿 Sprinkler!`,
          rev: current.rev + 1,
          updatedAt: now,
        }
      }

      if (cardId === 'shovel') {
        const targetPlayer = current.players[action.targetPlayerId]
        const slot = targetPlayer?.field[action.slotIndex]
        if (!targetPlayer || !slot) return current

        const hand = [...actor.hand]
        hand.splice(action.handIndex, 1)
        const nextTargetField = [...targetPlayer.field]
        nextTargetField[action.slotIndex] = null

        const nextPlayers = { ...current.players }
        if (targetPlayer.id === actor.id) {
          nextPlayers[actor.id] = {
            ...actor,
            hand,
            discard: [...actor.discard, cardId, slot.cardId],
            field: nextTargetField,
          }
        } else {
          nextPlayers[actor.id] = {
            ...actor,
            hand,
            discard: [...actor.discard, cardId],
          }
          nextPlayers[targetPlayer.id] = {
            ...targetPlayer,
            discard: [...targetPlayer.discard, slot.cardId],
            field: nextTargetField,
          }
        }

        return {
          ...current,
          players: nextPlayers,
          lastLog: `${actor.name} shoveled ${targetPlayer.name}'s ${SHUFFLE_CARDS[slot.cardId]?.name ?? 'slot'}!`,
          rev: current.rev + 1,
          updatedAt: now,
        }
      }
      return current
    }

    case 'HARVEST_CROP': {
      const slot = actor.field[action.slotIndex]
      if (!slot || slot.kind !== 'crop' || slot.watered < slot.waterNeeded) {
        return current
      }
      const price = current.marketPrices[slot.cardId] ?? SHUFFLE_CARDS[slot.cardId]?.baseValue ?? 15
      const fundBonus = Math.min(15, current.communityFund)
      const payout = price + fundBonus
      const field = [...actor.field]
      field[action.slotIndex] = null
      const nextMoney = actor.money + payout

      // Win condition: reach $250 first or opponent goes broke
      const wonByWealth = nextMoney >= 250

      return {
        ...current,
        status: wonByWealth ? 'finished' : current.status,
        winnerId: wonByWealth ? actor.id : null,
        winReason: wonByWealth ? `${actor.name} reached $250 first!` : null,
        communityFund: current.communityFund - fundBonus,
        players: {
          ...current.players,
          [actor.id]: {
            ...actor,
            money: nextMoney,
            discard: [...actor.discard, slot.cardId],
            field,
          },
        },
        lastLog: `${actor.name} harvested ${SHUFFLE_CARDS[slot.cardId]?.emoji ?? ''} for +$${payout}!`,
        rev: current.rev + 1,
        updatedAt: now,
      }
    }

    case 'END_TURN': {
      const next = startNextTurn(current, rng)
      return {
        ...next,
        lastLog:
          next.status === 'finished'
            ? next.lastLog
            : `${next.players[next.currentPlayerId].name}'s turn (Turn ${next.turn}).`,
        updatedAt: now,
      }
    }

    default:
      return current
  }
}

export function maskShuffleForPlayer(
  match: CoupleShuffleMatch,
  viewerId: string
): CoupleShuffleMatch {
  const maskedPlayers: Record<string, ShufflePlayerState> = {}
  for (const [pid, p] of Object.entries(match.players)) {
    maskedPlayers[pid] =
      pid === viewerId
        ? p
        : {
            ...p,
            hand: p.hand.map(() => 'hidden'),
            deck: [],
          }
  }
  return { ...match, players: maskedPlayers }
}
