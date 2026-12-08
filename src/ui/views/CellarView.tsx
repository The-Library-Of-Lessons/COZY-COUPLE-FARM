import React from 'react'
import { PURCHASEABLE_CELLARS } from '../../farmhand/constants.js'
import { grapeVarietyToGrapeItemMap } from '../../farmhand/data/crops/grape.js'
import { itemsMap } from '../../farmhand/data/maps.js'
import { cellarService } from '../../farmhand/services/cellar.js'
import { wineService } from '../../farmhand/services/wine.js'
import { getCropsAvailableToFerment } from '../../farmhand/utils/getCropsAvailableToFerment.js'
import { getKegDisplayName } from '../../farmhand/utils/getKegDisplayName.js'
import { getKegSpoilageRate } from '../../farmhand/utils/getKegSpoilageRate.js'
import { getKegValue } from '../../farmhand/utils/getKegValue.js'
import { getLevelEntitlements } from '../../farmhand/utils/getLevelEntitlements.js'
import { getMaxYieldOfFermentationRecipe } from '../../farmhand/utils/getMaxYieldOfFermentationRecipe.js'
import { getWineVarietiesAvailableToMake } from '../../farmhand/utils/getWineVarietiesAvailableToMake.js'
import { levelAchieved } from '../../farmhand/utils/levelAchieved.js'
import { moneyString } from '../../farmhand/utils/moneyString.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

export const CellarView: React.FC = () => {
  const { state, dispatch } = useFarm()
  if (!state) return null

  const cellarSize = PURCHASEABLE_CELLARS.get(state.purchasedCellar)?.space ?? 0
  const entitlements = getLevelEntitlements(levelAchieved(state.experience))
  const fermentables = getCropsAvailableToFerment(entitlements)
  const wineVarieties = getWineVarietiesAvailableToMake(state.itemsSold)

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title={`🍷 Aging Cellar (${state.cellarInventory.length}/${cellarSize})`}
        subtitle="Ferment crops with Salt (grows +2%/day, can spoil!) or age Grapes + Yeast into Wine (never spoils!)."
      >
        <h3 className="font-pixel" style={{ margin: '4px 0 8px' }}>
          Active Kegs
        </h3>
        {state.cellarInventory.length === 0 ? (
          <p style={{ marginTop: 0, color: 'var(--ink-soft)' }}>
            No kegs aging yet. Start one below!
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 10,
              marginBottom: 14,
            }}
          >
            {state.cellarInventory.map(keg => {
              const item = itemsMap[keg.itemId]
              const isReady = keg.daysUntilMature <= 0
              const val = getKegValue(keg)
              const spoilPct = Math.round(getKegSpoilageRate(keg) * 1000) / 10
              const spoils = cellarService.doesKegSpoil(keg)
              return (
                <div key={keg.id} className="wood-card" style={{ display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <PixelSprite itemId={keg.itemId} size={30} />
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        {item ? getKegDisplayName(item) : keg.itemId}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                        {isReady
                          ? `Ready • ${moneyString(val)}`
                          : `Matures in ${keg.daysUntilMature}d`}
                        {isReady && spoils && spoilPct > 0 && (
                          <span style={{ color: 'var(--danger)' }}>
                            {' '}• ⚠️ {spoilPct}% spoil risk
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-cozy btn-primary"
                    disabled={!isReady}
                    onClick={() => {
                      SoundFX.coin()
                      void dispatch({ type: 'SELL_KEG', kegId: keg.id })
                    }}
                  >
                    {isReady ? `Sell (${moneyString(val)})` : 'Aging...'}
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <h3 className="font-pixel" style={{ margin: '8px 0' }}>
          Start Fermentation &amp; Wine Kegs
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 8,
          }}
        >
          {wineVarieties.map(variety => {
            const grape = grapeVarietyToGrapeItemMap[variety]
            if (!grape) return null
            const maxWine = wineService.getMaxWineYield({
              grape,
              inventory: state.inventory,
              cellarInventory: state.cellarInventory,
              cellarSize,
            })
            return (
              <div key={grape.id} className="wood-card" style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <PixelSprite itemId={grape.wineId} size={28} />
                  <strong>{itemsMap[grape.wineId]?.name ?? grape.name}</strong>
                </div>
                <button
                  type="button"
                  className="btn-cozy btn-warm"
                  disabled={maxWine < 1}
                  onClick={() => {
                    SoundFX.craft()
                    void dispatch({ type: 'KEG_ITEM', itemId: grape.id, quantity: 1 })
                  }}
                >
                  Barrel Wine ({maxWine} avail)
                </button>
              </div>
            )
          })}

          {fermentables.map(crop => {
            const maxQty = getMaxYieldOfFermentationRecipe(
              crop,
              state.inventory,
              state.cellarInventory,
              cellarSize
            )
            return (
              <div key={crop.id} className="wood-card" style={{ display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <PixelSprite itemId={crop.id} size={28} />
                  <strong>{crop.name} Keg</strong>
                </div>
                <button
                  type="button"
                  className="btn-cozy btn-primary"
                  disabled={maxQty < 1}
                  onClick={() => {
                    SoundFX.craft()
                    void dispatch({ type: 'KEG_ITEM', itemId: crop.id, quantity: 1 })
                  }}
                >
                  Ferment 1 ({maxQty} avail)
                </button>
              </div>
            )
          })}
        </div>
      </WoodPanel>
    </div>
  )
}
