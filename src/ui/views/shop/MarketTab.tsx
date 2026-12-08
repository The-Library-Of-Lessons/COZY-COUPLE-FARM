import React, { useMemo, useState } from 'react'
import { getAdjustedItemValue } from '../../../farmhand/utils/getAdjustedItemValue.js'
import { getAvailableShopInventory } from '../../../farmhand/utils/getAvailableShopInventory.js'
import { getLevelEntitlements } from '../../../farmhand/utils/getLevelEntitlements.js'
import { inventorySpaceRemaining } from '../../../farmhand/utils/inventorySpaceRemaining.js'
import { levelAchieved } from '../../../farmhand/utils/levelAchieved.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { SoundFX } from '../../../systems/audio.js'
import { PixelSprite } from '../../components/PixelSprite.js'

export const MarketTab: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [search, setSearch] = useState('')
  if (!state) return null

  const level = levelAchieved(state.experience)
  const entitlements = getLevelEntitlements(level)
  const shopItems = useMemo(
    () =>
      getAvailableShopInventory(entitlements).filter(item =>
        item.name.toLowerCase().includes(search.toLowerCase())
      ),
    [entitlements, search]
  )

  const spaceLeft = inventorySpaceRemaining(state)

  const buy = (itemId: string, qty: number) => {
    SoundFX.coin()
    void dispatch({ type: 'BUY_ITEM', itemId, quantity: qty })
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          className="input-cozy"
          style={{ maxWidth: 260 }}
          placeholder="Search seeds & supplies..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <span className="pill-badge">
          🧺 Barn Space Left: {spaceLeft === Infinity ? '∞' : spaceLeft}
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
          gap: 10,
        }}
      >
        {shopItems.map(item => {
          const price = getAdjustedItemValue(state.valueAdjustments, item.id)
          const isSurge = Boolean(state.priceSurges[item.id])
          const isCrash = Boolean(state.priceCrashes[item.id])
          const owned = state.inventory.find(i => i.id === item.id)?.quantity ?? 0
          const maxAfford = Math.floor(state.money / Math.max(0.01, price))
          const maxCap = Math.min(
            maxAfford,
            spaceLeft,
            item.getMaxPurchaseQuantity?.(state) ?? Infinity
          )

          return (
            <div key={item.id} className="wood-card" style={{ display: 'grid', gap: 8 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <PixelSprite itemId={item.id} size={36} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800 }}>{item.name}</div>
                  <div style={{ fontSize: '0.82rem' }}>
                    <strong>{moneyString(price)}</strong>{' '}
                    {isSurge && <span style={{ color: 'var(--danger)' }}>📈 Surge</span>}
                    {isCrash && <span style={{ color: '#2b6e38' }}>📉 Deal</span>}
                    {owned > 0 && (
                      <span style={{ color: 'var(--ink-soft)' }}> • Owned: {owned}</span>
                    )}
                  </div>
                </div>
              </div>
              {item.description && (
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                  {item.description}
                </div>
              )}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-cozy btn-primary"
                  disabled={maxCap < 1}
                  style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                  onClick={() => buy(item.id, 1)}
                >
                  Buy 1
                </button>
                <button
                  type="button"
                  className="btn-cozy"
                  disabled={maxCap < 5}
                  style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                  onClick={() => buy(item.id, 5)}
                >
                  +5
                </button>
                <button
                  type="button"
                  className="btn-cozy"
                  disabled={maxCap < 1}
                  style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                  onClick={() => buy(item.id, Math.min(50, maxCap))}
                >
                  Max
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
