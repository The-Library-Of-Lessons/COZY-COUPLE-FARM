import React, { useState } from 'react'
import {
  maskShuffleForPlayer,
  SHUFFLE_CARDS,
} from '../../../core/coupleShuffle.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { SoundFX } from '../../../systems/audio.js'

export const CoupleShuffleTable: React.FC = () => {
  const { shuffleMatch, profile, dispatchShuffle, resetShuffle } = useFarm()
  const [selectedHandIdx, setSelectedHandIdx] = useState<number | null>(null)
  const [wager, setWager] = useState(0)

  if (!shuffleMatch) {
    return (
      <div className="wood-card" style={{ display: 'grid', gap: 10, maxWidth: 440 }}>
        <div style={{ fontWeight: 800 }}>🃏 Live 1v1 Couple Shuffle</div>
        <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-soft)' }}>
          Challenge your partner to a turn-based Farmhand Shuffle card duel right
          on your shared farm!
        </p>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>
            Bragging Stake ($):
          </label>
          <input
            type="number"
            min={0}
            step={10}
            className="input-cozy"
            style={{ maxWidth: 110 }}
            value={wager}
            onChange={e => setWager(Math.max(0, Number(e.target.value) || 0))}
          />
          <button
            type="button"
            className="btn-cozy btn-love"
            onClick={() => {
              SoundFX.cardPlay()
              void dispatchShuffle({
                type: 'CREATE_LOBBY',
                playerId: profile.id,
                name: profile.name,
                color: profile.color,
                wager,
              })
            }}
          >
            Open 1v1 Table
          </button>
        </div>
      </div>
    )
  }

  const masked = maskShuffleForPlayer(shuffleMatch, profile.id)
  const me = masked.players[profile.id]
  const oppId = masked.playerOrder.find(id => id !== profile.id)
  const opp = oppId ? masked.players[oppId] : undefined
  const isMyTurn =
    masked.status === 'playing' && masked.currentPlayerId === profile.id

  if (masked.status === 'lobby') {
    const iCreated = Boolean(me)
    return (
      <div className="wood-card" style={{ display: 'grid', gap: 10, maxWidth: 460 }}>
        <div style={{ fontWeight: 800 }}>{masked.lastLog}</div>
        {iCreated ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="pill-badge">⏳ Waiting for your partner to join...</span>
            <button
              type="button"
              className="btn-cozy"
              onClick={() => void resetShuffle()}
            >
              Cancel Table
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-cozy btn-primary"
            onClick={() => {
              SoundFX.cardPlay()
              void dispatchShuffle({
                type: 'JOIN_LOBBY',
                playerId: profile.id,
                name: profile.name,
                color: profile.color,
              })
            }}
          >
            🃏 Accept Challenge &amp; Join Match!
          </button>
        )}
      </div>
    )
  }

  const selectedCardId =
    selectedHandIdx !== null ? me?.hand[selectedHandIdx] : undefined
  const selectedDef = selectedCardId ? SHUFFLE_CARDS[selectedCardId] : undefined

  const handleOwnSlotClick = (slotIdx: number) => {
    if (!me) return
    const slot = me.field[slotIdx]

    if (
      masked.status === 'setup' &&
      !me.setupDone &&
      selectedHandIdx !== null &&
      selectedDef?.kind === 'crop' &&
      !slot
    ) {
      SoundFX.plant()
      setSelectedHandIdx(null)
      void dispatchShuffle({
        type: 'SETUP_PLANT',
        playerId: profile.id,
        handIndex: selectedHandIdx,
        slotIndex: slotIdx,
      })
      return
    }

    if (!isMyTurn) return

    if (slot?.kind === 'crop' && slot.watered >= slot.waterNeeded && selectedHandIdx === null) {
      SoundFX.harvest()
      void dispatchShuffle({
        type: 'HARVEST_CROP',
        playerId: profile.id,
        slotIndex: slotIdx,
      })
      return
    }

    if (selectedHandIdx !== null && selectedDef) {
      if (selectedDef.kind === 'crop' && !slot) {
        SoundFX.plant()
        setSelectedHandIdx(null)
        void dispatchShuffle({
          type: 'PLAY_CROP',
          playerId: profile.id,
          handIndex: selectedHandIdx,
          slotIndex: slotIdx,
        })
      } else if (selectedDef.id === 'water' && slot?.kind === 'crop') {
        SoundFX.water()
        setSelectedHandIdx(null)
        void dispatchShuffle({
          type: 'PLAY_WATER',
          playerId: profile.id,
          handIndex: selectedHandIdx,
          slotIndex: slotIdx,
        })
      } else if (
        (selectedDef.id === 'sprinkler' && !slot) ||
        (selectedDef.id === 'shovel' && slot)
      ) {
        SoundFX.cardPlay()
        setSelectedHandIdx(null)
        void dispatchShuffle({
          type: 'PLAY_TOOL',
          playerId: profile.id,
          handIndex: selectedHandIdx,
          targetPlayerId: profile.id,
          slotIndex: slotIdx,
        })
      }
    }
  }

  const handleOppSlotClick = (slotIdx: number) => {
    if (!isMyTurn || !opp || selectedHandIdx === null || selectedDef?.id !== 'shovel') {
      return
    }
    if (!opp.field[slotIdx]) return
    SoundFX.cardPlay()
    setSelectedHandIdx(null)
    void dispatchShuffle({
      type: 'PLAY_TOOL',
      playerId: profile.id,
      handIndex: selectedHandIdx,
      targetPlayerId: opp.id,
      slotIndex: slotIdx,
    })
  }

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="wood-card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <strong>{masked.lastLog}</strong>
          <div style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
            Turn {masked.turn} • Community Fund: ${masked.communityFund} • First to $250 wins!
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {masked.status === 'finished' ? (
            <button
              type="button"
              className="btn-cozy btn-primary"
              onClick={() => void resetShuffle()}
            >
              New Match
            </button>
          ) : (
            <button
              type="button"
              className="btn-cozy"
              onClick={() =>
                void dispatchShuffle({ type: 'FORFEIT', playerId: profile.id })
              }
            >
              Forfeit
            </button>
          )}
        </div>
      </div>

      {masked.status === 'finished' && (
        <div
          className="wood-card"
          style={{
            background: '#eef8ea',
            borderColor: 'var(--accent-primary)',
            fontWeight: 800,
          }}
        >
          🏆 {masked.winnerId ? `${masked.players[masked.winnerId]?.name} wins!` : 'Draw!'} — {masked.winReason}
        </div>
      )}

      {/* Opponent Field */}
      {opp && (
        <div className="wood-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.86rem' }}>
            <strong>
              {opp.name} (${opp.money})
            </strong>
            <span>🃏 {opp.hand.length} cards in hand</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {opp.field.map((slot, idx) => {
              const def = slot ? SHUFFLE_CARDS[slot.cardId] : null
              return (
                <button
                  key={idx}
                  type="button"
                  className={`plot-tile ${slot ? 'has-crop' : ''}`}
                  style={{ minHeight: 68, flexDirection: 'column', fontSize: '0.78rem' }}
                  onClick={() => handleOppSlotClick(idx)}
                >
                  {slot && def ? (
                    <>
                      <span style={{ fontSize: '1.4rem' }}>{def.emoji}</span>
                      <span>
                        {slot.kind === 'crop'
                          ? `${slot.watered}/${slot.waterNeeded}💧`
                          : 'Sprinkler'}
                      </span>
                    </>
                  ) : (
                    <span style={{ opacity: 0.45 }}>Empty</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Your Field & Hand */}
      {me && (
        <div className="wood-card" style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <strong>
              You ({me.name}): ${me.money} {isMyTurn ? '• 🟢 YOUR TURN' : ''}
              {masked.status === 'setup' && !me.setupDone ? '• Pick a crop to plant free!' : ''}
            </strong>
            {isMyTurn && (
              <button
                type="button"
                className="btn-cozy btn-warm"
                onClick={() => {
                  SoundFX.cardPlay()
                  setSelectedHandIdx(null)
                  void dispatchShuffle({ type: 'END_TURN', playerId: profile.id })
                }}
              >
                End Turn ➡️
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {me.field.map((slot, idx) => {
              const def = slot ? SHUFFLE_CARDS[slot.cardId] : null
              const ripe = Boolean(
                slot && slot.kind === 'crop' && slot.watered >= slot.waterNeeded
              )
              const mkt = slot ? masked.marketPrices[slot.cardId] : 0
              return (
                <button
                  key={idx}
                  type="button"
                  className={`plot-tile ${slot ? 'has-crop' : ''} ${
                    ripe ? 'is-ready' : ''
                  }`}
                  style={{ minHeight: 74, flexDirection: 'column', fontSize: '0.78rem' }}
                  onClick={() => handleOwnSlotClick(idx)}
                >
                  {slot && def ? (
                    <>
                      <span style={{ fontSize: '1.45rem' }}>{def.emoji}</span>
                      <span>
                        {slot.kind === 'crop'
                          ? ripe
                            ? `Harvest +$${mkt}!`
                            : `${slot.watered}/${slot.waterNeeded}💧`
                          : 'Sprinkler'}
                      </span>
                    </>
                  ) : (
                    <span style={{ opacity: 0.55 }}>Slot {idx + 1}</span>
                  )}
                </button>
              )
            })}
          </div>

          <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>
            Your Hand ({me.hand.length}/7) — Tap a card, then tap a field slot:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {me.hand.map((cid, idx) => {
              const def = SHUFFLE_CARDS[cid]
              if (!def) return null
              const active = selectedHandIdx === idx
              return (
                <button
                  key={`${cid}_${idx}`}
                  type="button"
                  className={`btn-cozy ${active ? 'btn-primary' : ''}`}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: '8px 10px',
                    minWidth: 108,
                  }}
                  onClick={() => {
                    if (def.kind === 'event' && isMyTurn) {
                      SoundFX.water()
                      setSelectedHandIdx(null)
                      void dispatchShuffle({
                        type: 'PLAY_EVENT',
                        playerId: profile.id,
                        handIndex: idx,
                      })
                    } else {
                      setSelectedHandIdx(active ? null : idx)
                    }
                  }}
                >
                  <span>
                    {def.emoji} {def.name}
                  </span>
                  <span style={{ fontSize: '0.72rem', opacity: 0.8 }}>
                    {def.kind === 'crop'
                      ? `Cost $${def.seedCost} • Mkt $${masked.marketPrices[cid] ?? def.baseValue}`
                      : def.seedCost > 0
                        ? `Cost $${def.seedCost}`
                        : def.description}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
