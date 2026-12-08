import React from 'react'
import { useFarm } from '../../state/FarmProvider.js'
import { WoodPanel } from './WoodPanel.js'

export const MorningSummaryModal: React.FC = () => {
  const { morningSummary, dismissMorningSummary, state } = useFarm()
  if (!morningSummary || !state) return null

  const highlights = (state.newDayNotifications ?? []).slice(0, 6)

  return (
    <div className="modal-backdrop" onClick={dismissMorningSummary}>
      <div
        style={{ maxWidth: 460, width: '100%' }}
        onClick={e => e.stopPropagation()}
      >
        <WoodPanel
          title={`☀️ Day ${state.dayCount} Summary`}
          subtitle={morningSummary}
          actions={
            <button
              type="button"
              className="btn-cozy btn-primary"
              onClick={dismissMorningSummary}
            >
              Let&apos;s Farm!
            </button>
          }
        >
          {highlights.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
              A calm morning on the farm. Check your plots, cows, and cellar!
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
              {highlights.map((n, idx) => (
                <li key={idx} style={{ fontSize: '0.9rem' }}>
                  {n.message.replace(/\*\*/g, '')}
                </li>
              ))}
            </ul>
          )}
        </WoodPanel>
      </div>
    </div>
  )
}
