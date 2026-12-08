import React, { useState } from 'react'
import { itemsMap, recipeCategories } from '../../farmhand/data/maps.js'
import upgrades from '../../farmhand/data/upgrades.js'
import { recipeType } from '../../farmhand/enums.js'
import { canMakeRecipe } from '../../farmhand/utils/canMakeRecipe.js'
import { getInventoryQuantityMap } from '../../farmhand/utils/getInventoryQuantityMap.js'
import { maxYieldOfRecipe } from '../../farmhand/utils/maxYieldOfRecipe.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

const WORKSHOP_TABS = [
  { id: recipeType.KITCHEN, label: '🍳 Kitchen' },
  { id: recipeType.FORGE, label: '⚒️ Forge' },
  { id: recipeType.RECYCLING, label: '♻️ Recycling' },
  { id: recipeType.WOOD_CHIPPER, label: '🪵 Wood Chipper' },
]

export const WorkshopView: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [tab, setTab] = useState<recipeType>(recipeType.KITCHEN)
  if (!state) return null

  const qtyMap = getInventoryQuantityMap(state.inventory)
  const recipes = Object.values(recipeCategories[tab] ?? {}).filter(
    r => state.learnedRecipes[r.id] || r.condition(state)
  )

  const availableUpgrades = Object.entries(state.toolLevels)
    .map(([tType, curLevel]) => {
      const meta = upgrades[tType]?.[curLevel]
      const nextLevel = meta?.nextLevel
      return nextLevel ? upgrades[tType]?.[nextLevel] : undefined
    })
    .filter((u): u is farmhand.forgeableUpgrade => Boolean(u && u.ingredients))

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title="🔨 Farm Workshop"
        subtitle="Craft dishes, smelt ores, recycle weeds, and upgrade your tools"
        actions={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {WORKSHOP_TABS.map(t => (
              <button
                key={t.id}
                type="button"
                className={`btn-cozy ${tab === t.id ? 'btn-primary' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      >
        {tab === recipeType.FORGE &&
          state.purchasedSmelter > 0 &&
          availableUpgrades.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <h3 className="font-pixel" style={{ margin: '0 0 8px' }}>
                Tool Upgrades
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: 10,
                }}
              >
                {availableUpgrades.map(upg => {
                  const canUpgrade = Object.entries(upg.ingredients ?? {}).every(
                    ([ingId, req]) => (qtyMap[ingId] ?? 0) >= req
                  )
                  return (
                    <div key={upg.id} className="wood-card" style={{ display: 'grid', gap: 6 }}>
                      <div style={{ fontWeight: 800 }}>{upg.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                        {upg.description}
                      </div>
                      <div style={{ fontSize: '0.78rem' }}>
                        {Object.entries(upg.ingredients ?? {})
                          .map(
                            ([ingId, req]) =>
                              `${itemsMap[ingId]?.name ?? ingId}: ${qtyMap[ingId] ?? 0}/${req}`
                          )
                          .join(' • ')}
                      </div>
                      <button
                        type="button"
                        className="btn-cozy btn-warm"
                        disabled={!canUpgrade}
                        onClick={() => {
                          SoundFX.craft()
                          void dispatch({ type: 'UPGRADE_TOOL', upgradeId: upg.id })
                        }}
                      >
                        Forge Upgrade
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

        {recipes.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
            No recipes learned in this station yet — sell crops or buy Workshop
            stations in the Shop to unlock more!
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
              gap: 10,
            }}
          >
            {recipes.map(recipe => {
              const craftable = canMakeRecipe(recipe, state.inventory, 1)
              const maxYield = maxYieldOfRecipe(recipe, state.inventory)
              return (
                <div key={recipe.id} className="wood-card" style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <PixelSprite itemId={recipe.id} size={32} />
                    <div>
                      <div style={{ fontWeight: 800 }}>{recipe.name}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-soft)' }}>
                        {Object.entries(recipe.ingredients)
                          .map(
                            ([ingId, req]) =>
                              `${itemsMap[ingId]?.name ?? ingId} (${qtyMap[ingId] ?? 0}/${req})`
                          )
                          .join(', ')}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-cozy btn-primary"
                      disabled={!craftable}
                      onClick={() => {
                        SoundFX.craft()
                        void dispatch({
                          type: 'CRAFT_RECIPE',
                          recipeId: recipe.id,
                          quantity: 1,
                        })
                      }}
                    >
                      Craft 1
                    </button>
                    {maxYield > 1 && (
                      <button
                        type="button"
                        className="btn-cozy"
                        onClick={() => {
                          SoundFX.craft()
                          void dispatch({
                            type: 'CRAFT_RECIPE',
                            recipeId: recipe.id,
                            quantity: maxYield,
                          })
                        }}
                      >
                        Craft {maxYield}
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
