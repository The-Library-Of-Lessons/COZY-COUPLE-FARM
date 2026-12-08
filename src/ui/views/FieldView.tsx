import React, { useMemo, useRef, useState } from 'react'
import { itemsMap } from '../../farmhand/data/maps.js'
import {
  cropLifeStage,
  fertilizerType,
  fieldMode,
  itemType,
  stageFocusType,
  toolLevel,
  toolType,
} from '../../farmhand/enums.js'
import { getCropLifeStage } from '../../farmhand/utils/getCropLifeStage.js'
import { getPlotContentType } from '../../farmhand/utils/getPlotContentType.js'
import { getPlotImage } from '../../farmhand/utils/getPlotImage.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PartnerOverlay } from '../components/PartnerOverlay.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

interface DragCoord {
  x: number
  y: number
}

export const FieldView: React.FC = () => {
  const {
    state,
    activeFieldMode,
    setActiveFieldMode,
    selectedItemId,
    setSelectedItemId,
    partnerPresence,
    updateCursor,
    dispatch,
  } = useFarm()

  const boardRef = useRef<HTMLDivElement | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dragCoords, setDragCoords] = useState<DragCoord[]>([])
  const [inspected, setInspected] = useState<DragCoord | null>(null)

  const seedItems = useMemo(
    () =>
      (state?.inventory ?? [])
        .map(inv => ({ inv, item: itemsMap[inv.id] }))
        .filter(e => e.item?.isPlantableCrop),
    [state?.inventory]
  )

  const fieldFixtures = useMemo(
    () =>
      (state?.inventory ?? [])
        .map(inv => ({ inv, item: itemsMap[inv.id] }))
        .filter(
          e =>
            e.item &&
            (e.item.type === itemType.FERTILIZER ||
              e.item.type === itemType.SPRINKLER ||
              e.item.type === itemType.SCARECROW ||
              e.item.type === itemType.LIGHTNING_ROD)
        ),
    [state?.inventory]
  )

  if (!state) return null

  const cols = state.field[0]?.length ?? 6
  const canMine = state.toolLevels[toolType.SHOVEL] !== toolLevel.UNAVAILABLE

  const addDragTile = (x: number, y: number) => {
    setDragCoords(prev => {
      if (prev.some(c => c.x === x && c.y === y)) return prev
      return [...prev, { x, y }]
    })
  }

  const updateBoardCursor = (clientX: number, clientY: number, hx: number | null, hy: number | null) => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const pctX = ((clientX - rect.left) / rect.width) * 100
    const pctY = ((clientY - rect.top) / rect.height) * 100
    updateCursor(pctX, pctY, hx, hy)
  }

  const playModeSfx = (m: fieldMode) => {
    if (m === fieldMode.PLANT) SoundFX.plant()
    else if (m === fieldMode.WATER) SoundFX.water()
    else if (m === fieldMode.HARVEST) SoundFX.harvest()
    else if (m === fieldMode.MINE) SoundFX.mine()
    else SoundFX.click()
  }

  const commitDrag = (coordsToCommit: DragCoord[]) => {
    setDragging(false)
    setDragCoords([])
    if (coordsToCommit.length === 0) return

    if (activeFieldMode === fieldMode.OBSERVE) {
      const target = coordsToCommit[0]
      setInspected(target)
      const plot = state.field[target.y]?.[target.x]
      if (
        plot &&
        !plot.isShoveled &&
        ((getPlotContentType(plot) === itemType.CROP &&
          getCropLifeStage(plot) === cropLifeStage.GROWN) ||
          getPlotContentType(plot) === itemType.WEED)
      ) {
        SoundFX.harvest()
        void dispatch({
          type: 'FIELD_BATCH_INTERACT',
          mode: fieldMode.HARVEST,
          coords: [target],
        })
      }
      return
    }

    playModeSfx(activeFieldMode)
    void dispatch({
      type: 'FIELD_BATCH_INTERACT',
      mode: activeFieldMode,
      selectedItemId,
      coords: coordsToCommit,
    })
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const tileEl = el?.closest?.('[data-plot-x]') as HTMLElement | null
    const hx = tileEl ? Number(tileEl.dataset.plotX) : null
    const hy = tileEl ? Number(tileEl.dataset.plotY) : null
    updateBoardCursor(e.clientX, e.clientY, hx, hy)
    if (dragging && hx !== null && hy !== null && activeFieldMode !== fieldMode.OBSERVE) {
      addDragTile(hx, hy)
    }
  }

  const inspectedPlot = inspected ? state.field[inspected.y]?.[inspected.x] : null

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title="🌱 Shared Crop Field"
        subtitle="Drag across tiles to plant, water, fertilize, or harvest in one smooth stroke!"
        actions={
          <button
            type="button"
            className="btn-cozy btn-primary"
            onClick={() => {
              SoundFX.water()
              void dispatch({ type: 'WATER_ALL_PLOTS' })
            }}
          >
            💧 Water All
          </button>
        }
      >
        {/* Floating Toolbelt */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {[
            { mode: fieldMode.OBSERVE, label: '👆 Inspect / Quick Pick' },
            { mode: fieldMode.HARVEST, label: '🌾 Harvest' },
            { mode: fieldMode.WATER, label: '💧 Water' },
            { mode: fieldMode.CLEANUP, label: '🪓 Clear / Hoe' },
            ...(canMine ? [{ mode: fieldMode.MINE, label: '⛏️ Mine' }] : []),
          ].map(tool => (
            <button
              key={tool.mode}
              type="button"
              className={`btn-cozy ${activeFieldMode === tool.mode ? 'btn-primary' : ''}`}
              onClick={() => setActiveFieldMode(tool.mode)}
            >
              {tool.label}
            </button>
          ))}
        </div>

        {/* Seeds & Placeables Quick-Select */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {seedItems.map(({ inv, item }) => {
            const active =
              activeFieldMode === fieldMode.PLANT && selectedItemId === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`btn-cozy ${active ? 'btn-warm' : ''}`}
                style={{ padding: '5px 9px' }}
                onClick={() => {
                  setSelectedItemId(item.id)
                  setActiveFieldMode(fieldMode.PLANT)
                }}
              >
                <PixelSprite itemId={item.id} size={22} />
                <span>{item.name}</span>
                <span style={{ opacity: 0.75 }}>×{inv.quantity}</span>
              </button>
            )
          })}

          {fieldFixtures.map(({ inv, item }) => {
            const mode =
              item.type === itemType.FERTILIZER
                ? fieldMode.FERTILIZE
                : item.type === itemType.SPRINKLER
                  ? fieldMode.SET_SPRINKLER
                  : item.type === itemType.SCARECROW
                    ? fieldMode.SET_SCARECROW
                    : fieldMode.SET_LIGHTNING_ROD
            const active = activeFieldMode === mode && selectedItemId === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`btn-cozy ${active ? 'btn-warm' : ''}`}
                style={{ padding: '5px 9px' }}
                onClick={() => {
                  setSelectedItemId(item.id)
                  setActiveFieldMode(mode)
                }}
              >
                <PixelSprite itemId={item.id} size={22} />
                <span>{item.name}</span>
                <span style={{ opacity: 0.75 }}>×{inv.quantity}</span>
              </button>
            )
          })}

          {seedItems.length === 0 && (
            <span style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
              No seeds in barn — buy seeds in the Shop!
            </span>
          )}
        </div>

        {/* Meadow Grid */}
        <div
          ref={boardRef}
          className="meadow-board"
          onPointerMove={handlePointerMove}
          onPointerUp={() => commitDrag(dragCoords)}
          onPointerCancel={() => {
            setDragging(false)
            setDragCoords([])
          }}
        >
          <PartnerOverlay zone={stageFocusType.FIELD} />

          <div
            className="farm-grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(38px, 1fr))`,
            }}
          >
            {state.field.map((row, y) =>
              row.map((plot, x) => {
                const img = getPlotImage(plot, x, y)
                const isCrop =
                  plot && !plot.isShoveled && getPlotContentType(plot) === itemType.CROP
                const isReady =
                  isCrop && getCropLifeStage(plot) === cropLifeStage.GROWN
                const isWatered = Boolean(plot?.wasWateredToday)
                const isDragTarget = dragCoords.some(c => c.x === x && c.y === y)
                const isPartnerHover =
                  partnerPresence?.zone === stageFocusType.FIELD &&
                  partnerPresence.hoveredX === x &&
                  partnerPresence.hoveredY === y

                return (
                  <button
                    key={`${x}_${y}`}
                    type="button"
                    data-plot-x={x}
                    data-plot-y={y}
                    className={[
                      'plot-tile',
                      plot ? 'has-crop' : '',
                      isWatered ? 'is-watered' : '',
                      isReady ? 'is-ready' : '',
                      isDragTarget ? 'is-drag-target' : '',
                      isPartnerHover ? 'is-partner-hover' : '',
                    ].join(' ')}
                    onPointerDown={e => {
                      e.preventDefault()
                      setDragging(true)
                      setDragCoords([{ x, y }])
                    }}
                  >
                    {img ? (
                      <PixelSprite src={img} size={34} />
                    ) : plot?.isShoveled ? (
                      <span style={{ fontSize: '0.85rem' }}>🕳️</span>
                    ) : null}

                    {plot?.fertilizerType === fertilizerType.STANDARD && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 2,
                          right: 3,
                          fontSize: '0.65rem',
                        }}
                      >
                        ✨
                      </span>
                    )}
                    {plot?.fertilizerType === fertilizerType.RAINBOW && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 2,
                          right: 3,
                          fontSize: '0.65rem',
                        }}
                      >
                        🌈
                      </span>
                    )}
                    {isWatered && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 1,
                          right: 3,
                          fontSize: '0.65rem',
                        }}
                      >
                        💧
                      </span>
                    )}
                  </button>
                )
              })
            )}
          </div>
        </div>

        {inspected && (
          <div className="wood-card" style={{ marginTop: 10, fontSize: '0.86rem' }}>
            <strong>
              Plot ({inspected.x + 1}, {inspected.y + 1}):
            </strong>{' '}
            {!inspectedPlot
              ? 'Empty fertile soil.'
              : inspectedPlot.isShoveled
                ? `Mined hole (clears in ${inspectedPlot.daysUntilClear}d)`
                : `${itemsMap[inspectedPlot.itemId]?.name ?? inspectedPlot.itemId} • Watered ${
                    inspectedPlot.daysWatered ?? 0
                  }d • ${inspectedPlot.wasWateredToday ? '💧 Wet today' : 'Needs water'}`}
          </div>
        )}
      </WoodPanel>
    </div>
  )
}
