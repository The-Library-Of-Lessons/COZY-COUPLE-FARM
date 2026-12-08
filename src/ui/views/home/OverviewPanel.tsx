import React from 'react'
import { stageFocusType } from '../../../farmhand/enums.js'
import { getLevelEntitlements } from '../../../farmhand/utils/getLevelEntitlements.js'
import { levelAchieved } from '../../../farmhand/utils/levelAchieved.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { WoodPanel } from '../../components/WoodPanel.js'

export const OverviewPanel: React.FC = () => {
  const { state, seasonMeta, session, partnerPresence, setStage } = useFarm()
  if (!state) return null

  const level = levelAchieved(state.experience)
  const entitlements = getLevelEntitlements(level)
  const unlockedCount = Object.keys(state.completedAchievements).length

  return (
    <WoodPanel
      title={`🏡 Welcome to ${state.farmName}`}
      subtitle={`Room Code: ${session.farmCode} • ${seasonMeta.label} Day ${state.dayCount}`}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 10,
        }}
      >
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Wallet</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            {moneyString(state.money)}
          </div>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Level &amp; XP</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
            Lv {level} ({state.experience} XP)
          </div>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Cows &amp; Cellar</div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>
            🐮 {state.cowInventory.length} • 🍷 {state.cellarInventory.length}
          </div>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Partner Status</div>
          <div style={{ fontSize: '1rem', fontWeight: 800 }}>
            {partnerPresence
              ? `${partnerPresence.badge} ${partnerPresence.name} Online`
              : session.mode === 'online'
                ? 'Waiting for Partner'
                : 'Solo Offline'}
          </div>
        </div>
      </div>

      <div
        style={{
          marginTop: 12,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <button
          type="button"
          className="btn-cozy btn-primary"
          onClick={() => setStage(stageFocusType.FIELD)}
        >
          🌱 Go to Field
        </button>
        <button
          type="button"
          className="btn-cozy"
          onClick={() => setStage(stageFocusType.SHOP)}
        >
          🛒 Visit Market
        </button>
        <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
          🏆 {unlockedCount} Achievements •
          {!entitlements.stageFocusType[stageFocusType.FOREST] && ' Forest unlocks Lv 15 •'}
          {state.purchasedCowPen === 0 && ' Cows in Shop •'}
          {state.purchasedCellar === 0 && ' Cellar in Shop •'}
          {!entitlements.stageFocusType[stageFocusType.FARMHAND_SHUFFLE] &&
            ' Shuffle unlocks Lv 19'}
        </span>
      </div>
    </WoodPanel>
  )
}
