import React, { useMemo, useState } from 'react'
import { INFINITE_STORAGE_LIMIT } from '../../farmhand/constants.js'
import { itemsMap } from '../../farmhand/data/maps.js'
import { getAdjustedItemValue } from '../../farmhand/utils/getAdjustedItemValue.js'
import { getCurrentSeason } from '../../farmhand/utils/getCurrentSeason.js'
import { getResaleValue } from '../../farmhand/utils/getResaleValue.js'
import { getSalePriceMultiplier } from '../../farmhand/utils/getSalePriceMultiplier.js'
import { getSeasonalDemandMultiplier } from '../../farmhand/utils/getSeasonalDemandMultiplier.js'
import { inventorySpaceConsumed } from '../../farmhand/utils/inventorySpaceConsumed.js'
import { isItemAFarmProduct } from '../../farmhand/utils/isItemAFarmProduct.js'
import { isItemSoldInShop } from '../../farmhand/utils/isItemSoldInShop.js'
import { moneyString } from '../../farmhand/utils/moneyString.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

export const InventoryView: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [filter, setFilter] = useState('')
  if (!state) return null

  const used = inventorySpaceConsumed(state.inventory)
  const cap =
    state.inventoryLimit === INFINITE_STORAGE_LIMIT ? '∞' : state.inventoryLimit
  const season = getCurrentSeason(state.dayCount)
  const saleBonus = getSalePriceMultiplier(state.completedAchievements)

  const rows = useMemo(
    () =>
      state.inventory
        .map(inv => ({ inv, item: itemsMap[inv.id] }))
        .filter(
          e =>
            e.item &&
            e.inv.quantity > 0 &&
            e.item.name.toLowerCase().includes(filter.toLowerCase())
        ),
    [state.inventory, filter]
  )

  const sell = (itemId: string, qty: number) => {
    SoundFX.coin()
    void dispatch({ type: 'SELL_ITEM', itemId, quantity: qty })
  }

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title={`🧺 Shared Barn (${used} / ${cap})`}
        subtitle="Sell harvests at peak seasonal & market surge prices!"
        actions={
          <input
            className="input-cozy"
            style={{ maxWidth: 220 }}
            placeholder="Filter barn..."
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        }
      >
        {rows.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
            Your barn is empty. Plant crops or buy supplies in the Shop!
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 10,
            }}
          >
            {rows.map(({ inv, item }) => {
              const inShop = isItemSoldInShop(item)
              const baseVal = inShop
                ? getResaleValue(item)
                : getAdjustedItemValue(state.valueAdjustments, item.id)
              const mult =
                (isItemAFarmProduct(item) ? saleBonus : 1) *
                (inShop ? 1 : getSeasonalDemandMultiplier(item, season))
              const unitPrice = baseVal * mult

              return (
                <div key={item.id} className="wood-card" style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <PixelSprite itemId={item.id} size={34} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800 }}>
                        {item.name} ×{inv.quantity}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
                        Sell: <strong>{moneyString(unitPrice)}</strong> each
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-cozy btn-primary"
                      style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                      onClick={() => sell(item.id, 1)}
                    >
                      Sell 1
                    </button>
                    {inv.quantity > 1 && (
                      <button
                        type="button"
                        className="btn-cozy btn-warm"
                        style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                        onClick={() => sell(item.id, inv.quantity)}
                      >
                        Sell All ({moneyString(unitPrice * inv.quantity)})
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </WoodPanel>
    </div>
  )
}
