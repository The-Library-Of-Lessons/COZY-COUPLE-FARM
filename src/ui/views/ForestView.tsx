import React, { useMemo, useState } from 'react'
import { itemsMap } from '../../farmhand/data/maps.js'
import {
  cropLifeStage,
  itemType,
  stageFocusType,
  toolLevel,
  toolType,
} from '../../farmhand/enums.js'
import { getForestFruitImage } from '../../farmhand/utils/getForestFruitImage.js'
import { getForestPlotImage } from '../../farmhand/utils/getForestPlotImage.js'
import { getFruitLifeStage } from '../../farmhand/utils/getFruitLifeStage.js'
import { isPlantedTree } from '../../farmhand/utils/isPlantedTree.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PartnerOverlay } from '../components/PartnerOverlay.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

type ForestActionMode = 'HARVEST_FRUIT' | 'CHOP' | 'PLANT' | 'FERTILIZE'

export const ForestView: React.FC = () => {
  const {
    state,
    selectedForestItemId,
    setSelectedForestItemId,
    dispatch,
  } = useFarm()
  const [mode, setMode] = useState<ForestActionMode>('HARVEST_FRUIT')
  const [selectedMulchId, setSelectedMulchId] = useState('')

  const saplings = useMemo(
    () =>
      (state?.inventory ?? [])
        .map(inv => ({ inv, item: itemsMap[inv.id] }))
        .filter(e => e.item?.isPlantableTree),
    [state?.inventory]
  )

  const mulches = useMemo(
    () =>
      (state?.inventory ?? [])
        .map(inv => ({ inv, item: itemsMap[inv.id] }))
        .filter(e => e.item?.type === itemType.MULCH),
    [state?.inventory]
  )

  if (!state) return null

  const cols = state.forest[0]?.length ?? 4
  const canChop = state.toolLevels[toolType.AXE] !== toolLevel.UNAVAILABLE
  const canPick = state.toolLevels[toolType.PICKER_POLE] !== toolLevel.UNAVAILABLE

  const handlePlotClick = (x: number, y: number) => {
    if (mode === 'PLANT') {
      SoundFX.plant()
      void dispatch({
        type: 'FOREST_BATCH_INTERACT',
        mode: 'PLANT',
        selectedItemId: selectedForestItemId,
        coords: [{ x, y }],
      })
    } else if (mode === 'CHOP') {
      SoundFX.chop()
      void dispatch({
        type: 'FOREST_BATCH_INTERACT',
        mode: 'CHOP',
        coords: [{ x, y }],
      })
    } else if (mode === 'HARVEST_FRUIT') {
      SoundFX.harvest()
      void dispatch({
        type: 'FOREST_BATCH_INTERACT',
        mode: 'HARVEST_FRUIT',
        coords: [{ x, y }],
      })
    } else if (mode === 'FERTILIZE') {
      SoundFX.click()
      void dispatch({
        type: 'FOREST_BATCH_INTERACT',
        mode: 'FERTILIZE',
        selectedItemId: selectedMulchId,
        coords: [{ x, y }],
      })
    }
  }

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 920, margin: '0 auto' }}>
      <WoodPanel
        title="🌲 Orchard & Forest"
        subtitle="Plant Apple & Banana saplings, pick ripe fruit, mulch for longer life, or chop for wood."
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {canPick && (
            <button
              type="button"
              className={`btn-cozy ${mode === 'HARVEST_FRUIT' ? 'btn-primary' : ''}`}
              onClick={() => setMode('HARVEST_FRUIT')}
            >
              🍎 Pick Fruit
            </button>
          )}
          {canChop && (
            <button
              type="button"
              className={`btn-cozy ${mode === 'CHOP' ? 'btn-primary' : ''}`}
              onClick={() => setMode('CHOP')}
            >
              🪓 Chop Wood
            </button>
          )}
          {saplings.map(({ inv, item }) => (
            <button
              key={item.id}
              type="button"
              className={`btn-cozy ${
                mode === 'PLANT' && selectedForestItemId === item.id ? 'btn-warm' : ''
              }`}
              onClick={() => {
                setSelectedForestItemId(item.id)
                setMode('PLANT')
              }}
            >
              <PixelSprite itemId={item.id} size={22} />
              <span>{item.name}</span>
              <span>×{inv.quantity}</span>
            </button>
          ))}
          {mulches.map(({ inv, item }) => (
            <button
              key={item.id}
              type="button"
              className={`btn-cozy ${
                mode === 'FERTILIZE' && selectedMulchId === item.id ? 'btn-warm' : ''
              }`}
              onClick={() => {
                setSelectedMulchId(item.id)
                setMode('FERTILIZE')
              }}
            >
              <PixelSprite itemId={item.id} size={22} />
              <span>{item.name}</span>
              <span>×{inv.quantity}</span>
            </button>
          ))}
        </div>

        <div className="meadow-board">
          <PartnerOverlay zone={stageFocusType.FOREST} />
          <div
            className="farm-grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(64px, 1fr))`,
            }}
          >
            {state.forest.map((row, y) =>
              row.map((plot, x) => {
                const treeImg = getForestPlotImage(plot)
                const fruitImg = isPlantedTree(plot) ? getForestFruitImage(plot) : null
                const fruitReady =
                  isPlantedTree(plot) &&
                  getFruitLifeStage(plot) === cropLifeStage.GROWN
                return (
                  <button
                    key={`${x}_${y}`}
                    type="button"
                    className={`plot-tile ${plot ? 'has-crop' : ''} ${
                      fruitReady ? 'is-ready' : ''
                    }`}
                    onClick={() => handlePlotClick(x, y)}
                  >
                    {treeImg && <PixelSprite src={treeImg} size={52} />}
                    {fruitImg && (
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <PixelSprite src={fruitImg} size={46} />
                      </div>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>
      </WoodPanel>
    </div>
  )
}
