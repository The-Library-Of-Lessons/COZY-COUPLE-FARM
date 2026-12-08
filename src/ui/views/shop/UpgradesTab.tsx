import React from 'react'
import {
  INFINITE_STORAGE_LIMIT,
  PURCHASABLE_FOREST_SIZES,
  PURCHASEABLE_CELLARS,
  PURCHASEABLE_COMBINES,
  PURCHASEABLE_COMPOSTERS,
  PURCHASEABLE_COW_PENS,
  PURCHASEABLE_FIELD_SIZES,
  PURCHASEABLE_SMELTERS,
  PURCHASEABLE_WOOD_CHIPPERS,
} from '../../../farmhand/constants.js'
import { getCostOfNextStorageExpansion } from '../../../farmhand/utils/getCostOfNextStorageExpansion.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { SoundFX } from '../../../systems/audio.js'

export const UpgradesTab: React.FC = () => {
  const { state, dispatch } = useFarm()
  if (!state) return null

  const storageCost = getCostOfNextStorageExpansion(state.inventoryLimit)
  const nextFieldId = state.purchasedField + 1
  const nextField = PURCHASEABLE_FIELD_SIZES.get(nextFieldId)
  const nextForestId = state.purchasedForest + 1
  const nextForest = PURCHASABLE_FOREST_SIZES.get(nextForestId)
  const nextPenId = state.purchasedCowPen + 1
  const nextPen = PURCHASEABLE_COW_PENS.get(nextPenId)
  const nextCellarId = state.purchasedCellar + 1
  const nextCellar = PURCHASEABLE_CELLARS.get(nextCellarId)
  const nextCombine = PURCHASEABLE_COMBINES.get(state.purchasedCombine + 1)
  const nextComposter = PURCHASEABLE_COMPOSTERS.get(state.purchasedComposter + 1)
  const nextSmelter = PURCHASEABLE_SMELTERS.get(state.purchasedSmelter + 1)
  const nextChipper = PURCHASEABLE_WOOD_CHIPPERS.get(state.purchasedWoodChipper + 1)

  const cards = [
    {
      title: '🧺 Barn Storage (+100)',
      desc:
        state.inventoryLimit === INFINITE_STORAGE_LIMIT
          ? 'Unlimited storage unlocked!'
          : `Current capacity: ${state.inventoryLimit}`,
      price: state.inventoryLimit === INFINITE_STORAGE_LIMIT ? null : storageCost,
      done: state.inventoryLimit === INFINITE_STORAGE_LIMIT,
      onBuy: () => void dispatch({ type: 'PURCHASE_STORAGE_EXPANSION' }),
    },
    {
      title: '🌱 Expand Crop Field',
      desc: nextField
        ? `Upgrade to ${nextField.columns}×${nextField.rows} plots`
        : 'Maximum field size reached!',
      price: nextField?.price ?? null,
      done: !nextField,
      onBuy: () => void dispatch({ type: 'PURCHASE_FIELD', fieldId: nextFieldId }),
    },
    {
      title: '🐮 Cow Pen',
      desc: nextPen
        ? `House up to ${nextPen.cows} cows`
        : 'Maximum Cow Pen reached!',
      price: nextPen?.price ?? null,
      done: !nextPen,
      onBuy: () => void dispatch({ type: 'PURCHASE_COW_PEN', cowPenId: nextPenId }),
    },
    {
      title: '🍷 Aging Cellar',
      desc: nextCellar
        ? `Store up to ${nextCellar.space} fermentation & wine kegs`
        : 'Maximum Cellar size reached!',
      price: nextCellar?.price ?? null,
      done: !nextCellar,
      onBuy: () => void dispatch({ type: 'PURCHASE_CELLAR', cellarId: nextCellarId }),
    },
    {
      title: '🌲 Expand Forest',
      desc: nextForest
        ? `Expand orchard to ${nextForest.columns}×${nextForest.rows} trees`
        : 'Maximum Forest reached!',
      price: nextForest?.price ?? null,
      done: !nextForest,
      onBuy: () => void dispatch({ type: 'PURCHASE_FOREST', forestId: nextForestId }),
    },
    {
      title: '♻️ Composter',
      desc: 'Unlocks Recycling recipes in Workshop',
      price: nextComposter?.price ?? null,
      done: !nextComposter,
      onBuy: () => void dispatch({ type: 'PURCHASE_COMPOSTER', composterId: 1 }),
    },
    {
      title: '🪵 Wood Chipper',
      desc: 'Unlocks Mulch & Wood Chipper recipes',
      price: nextChipper?.price ?? null,
      done: !nextChipper,
      onBuy: () => void dispatch({ type: 'PURCHASE_WOOD_CHIPPER', woodChipperId: 1 }),
    },
    {
      title: '⚒️ Smelter / Forge',
      desc: 'Unlocks Ore Smelting & Tool Upgrades',
      price: nextSmelter?.price ?? null,
      done: !nextSmelter,
      onBuy: () => void dispatch({ type: 'PURCHASE_SMELTER', smelterId: 1 }),
    },
    {
      title: '🚜 Combine Harvester',
      desc: 'Automates bulk field harvesting',
      price: nextCombine?.price ?? null,
      done: !nextCombine,
      onBuy: () => void dispatch({ type: 'PURCHASE_COMBINE', combineId: 1 }),
    },
  ]

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: 10,
      }}
    >
      {cards.map(card => (
        <div key={card.title} className="wood-card" style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontWeight: 800 }}>{card.title}</div>
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>{card.desc}</div>
          {card.done ? (
            <span className="pill-badge">✅ Owned / Max</span>
          ) : (
            <button
              type="button"
              className="btn-cozy btn-primary"
              disabled={card.price === null || state.money < card.price}
              onClick={() => {
                SoundFX.coin()
                card.onBuy()
              }}
            >
              Buy ({moneyString(card.price ?? 0)})
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
