import React from 'react'
import { useFarm } from '../../../state/FarmProvider.js'
import { WoodPanel } from '../../components/WoodPanel.js'

export const LogPanel: React.FC = () => {
  const { state } = useFarm()
  if (!state) return null

  const entries = state.notificationLog ?? []

  return (
    <WoodPanel title="📜 Farmer&apos;s Log" subtitle="Recent days & farm events">
      {entries.length === 0 ? (
        <p style={{ margin: 0, color: 'var(--ink-soft)' }}>
          No daily events logged yet — sleep to start Day 2!
        </p>
      ) : (
        <div style={{ display: 'grid', gap: 6, maxHeight: 240, overflowY: 'auto' }}>
          {entries.map((entry, idx) => {
            const messages = [
              ...entry.notifications.success,
              ...entry.notifications.info,
              ...entry.notifications.warning,
              ...entry.notifications.error,
            ]
            return (
              <div key={idx} className="wood-card" style={{ padding: 8, fontSize: '0.84rem' }}>
                <strong>Day {entry.day}:</strong>{' '}
                {messages.map(m => m.replace(/\*\*/g, '')).join(' • ')}
              </div>
            )
          })}
        </div>
      )}
    </WoodPanel>
  )
}
