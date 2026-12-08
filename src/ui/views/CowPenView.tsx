import React, { useEffect, useState } from 'react'
import {
  COW_FEED_ITEM_ID,
  MAX_DAILY_COW_HUG_BENEFITS,
  PURCHASEABLE_COW_PENS,
} from '../../farmhand/constants.js'
import { cowColors, genders } from '../../farmhand/enums.js'
import { areHuggingMachinesInInventory } from '../../farmhand/utils/areHuggingMachinesInInventory.js'
import { getCowDisplayName } from '../../farmhand/utils/getCowDisplayName.js'
import { getCowImage } from '../../farmhand/utils/getCowImage.js'
import { getCowValue } from '../../farmhand/utils/getCowValue.js'
import { isCowInBreedingPen } from '../../farmhand/utils/isCowInBreedingPen.js'
import { moneyString } from '../../farmhand/utils/moneyString.js'
import { useFarm } from '../../state/FarmProvider.js'
import { SoundFX } from '../../systems/audio.js'
import { PixelSprite } from '../components/PixelSprite.js'
import { WoodPanel } from '../components/WoodPanel.js'

const CowAvatar: React.FC<{ cow: farmhand.cow }> = ({ cow }) => {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    void getCowImage(cow).then(url => {
      if (active) setSrc(url)
    })
    return () => {
      active = false
    }
  }, [cow])

  return <PixelSprite src={src} alt={cow.name} size={48} />
}

export const CowPenView: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameVal, setRenameVal] = useState('')

  if (!state) return null

  const penCapacity = PURCHASEABLE_COW_PENS.get(state.purchasedCowPen)?.cows ?? 0
  const feedCount =
    state.inventory.find(i => i.id === COW_FEED_ITEM_ID)?.quantity ?? 0
  const hasAutoHugger = areHuggingMachinesInInventory(state.inventory)
  const { cowId1, cowId2, daysUntilBirth } = state.cowBreedingPen
  const rainbowUnlocked = state.cowInventory.some(
    c => c.color === cowColors.RAINBOW
  )

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title={`🐮 Cow Pasture (${state.cowInventory.length}/${penCapacity})`}
        subtitle={`Cow Feed in Barn: ${feedCount} • ${
          rainbowUnlocked ? '🌈 Rainbow Cow Raised!' : 'Breed different colors to discover the Rainbow Cow!'
        }`}
      >
        {/* Breeding Pen */}
        <div className="wood-card" style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>
            💕 Breeding Pen{' '}
            {cowId1 && cowId2
              ? `• Calf arriving in ${Math.max(0, daysUntilBirth)} day(s)`
              : '• Place 2 happy cows (80%+ happiness) to breed'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[cowId1, cowId2].map((cid, idx) => {
              const resident = state.cowInventory.find(c => c.id === cid)
              return (
                <div
                  key={idx}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 10,
                    border: '2px dashed var(--wood-mid)',
                    minWidth: 160,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  {resident ? (
                    <>
                      <span>{getCowDisplayName(resident, '', true)}</span>
                      <button
                        type="button"
                        className="btn-cozy"
                        style={{ padding: '3px 7px', fontSize: '0.78rem' }}
                        onClick={() =>
                          void dispatch({
                            type: 'SET_BREEDING_SLOT',
                            cowId: resident.id,
                            isAdding: false,
                          })
                        }
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <span style={{ color: 'var(--ink-soft)', fontSize: '0.82rem' }}>
                      Empty Slot {idx + 1}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Cow Cards */}
        {state.cowInventory.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
            No cows yet! Visit the Shop&apos;s Cow Market tab to adopt your first cow.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: 10,
            }}
          >
            {state.cowInventory.map(cow => {
              const inPen = isCowInBreedingPen(cow, state.cowBreedingPen)
              const happinessPct = Math.round(cow.happiness * 100)
              const value = getCowValue(cow, true)
              const canHug = cow.happinessBoostsToday < MAX_DAILY_COW_HUG_BENEFITS
              return (
                <div key={cow.id} className="wood-card" style={{ display: 'grid', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CowAvatar cow={cow} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {renameId === cow.id ? (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <input
                            className="input-cozy"
                            style={{ padding: '4px 6px', fontSize: '0.84rem' }}
                            value={renameVal}
                            onChange={e => setRenameVal(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn-cozy btn-primary"
                            style={{ padding: '4px 8px' }}
                            onClick={() => {
                              void dispatch({
                                type: 'RENAME_COW',
                                cowId: cow.id,
                                name: renameVal,
                              })
                              setRenameId(null)
                            }}
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <div style={{ fontWeight: 800 }}>
                          {getCowDisplayName(cow, '', true)}{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setRenameId(cow.id)
                              setRenameVal(cow.name)
                            }}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              cursor: 'pointer',
                            }}
                            title="Rename"
                          >
                            ✏️
                          </button>
                        </div>
                      )}
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>
                        {cow.gender === genders.FEMALE ? '♀️ Dairy' : '♂️ Bull'} •{' '}
                        {cow.daysOld}d • {happinessPct}% Happy • {moneyString(value)}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-cozy btn-love"
                      disabled={!canHug}
                      style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                      onClick={() => {
                        SoundFX.hug()
                        void dispatch({ type: 'HUG_COW', cowId: cow.id })
                      }}
                    >
                      🤗 Hug ({cow.happinessBoostsToday}/{MAX_DAILY_COW_HUG_BENEFITS})
                    </button>

                    <button
                      type="button"
                      className="btn-cozy"
                      disabled={(!inPen && Boolean(cowId1 && cowId2))}
                      style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                      onClick={() =>
                        void dispatch({
                          type: 'SET_BREEDING_SLOT',
                          cowId: cow.id,
                          isAdding: !inPen,
                        })
                      }
                    >
                      {inPen ? 'Leave Pen' : '💕 Breed'}
                    </button>

                    {(hasAutoHugger || cow.isUsingHuggingMachine) && (
                      <button
                        type="button"
                        className={`btn-cozy ${cow.isUsingHuggingMachine ? 'btn-primary' : ''}`}
                        style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                        onClick={() =>
                          void dispatch({
                            type: 'TOGGLE_COW_AUTOHUG',
                            cowId: cow.id,
                            enabled: !cow.isUsingHuggingMachine,
                          })
                        }
                      >
                        🤖 {cow.isUsingHuggingMachine ? 'Auto-Hug On' : 'Auto-Hug'}
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn-cozy"
                      style={{ padding: '5px 9px', fontSize: '0.8rem' }}
                      onClick={() => {
                        SoundFX.moo()
                        void dispatch({ type: 'SELL_COW', cowId: cow.id })
                      }}
                    >
                      Sell
                    </button>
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
