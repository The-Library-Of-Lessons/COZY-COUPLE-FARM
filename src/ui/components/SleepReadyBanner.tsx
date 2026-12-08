import React from 'react'
import { useFarm } from '../../state/FarmProvider.js'

export const SleepReadyBanner: React.FC = () => {
  const { presence, profile, partnerPresence, toggleSleepReady } = useFarm()
  const myPresence = presence[profile.id]
  if (!partnerPresence) return null

  if (!partnerPresence.sleepReady && !myPresence?.sleepReady) return null

  const message = partnerPresence.sleepReady
    ? `${partnerPresence.badge} ${partnerPresence.name} is ready for bed! Tap Sleep Together to start tomorrow.`
    : `Waiting for ${partnerPresence.name} to tap Sleep Together 🌙`

  return (
    <div
      style={{
        background: 'linear-gradient(90deg, #4b3d7a, #6c579e)',
        color: '#fff',
        padding: '7px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        fontSize: '0.86rem',
        fontWeight: 700,
        flexWrap: 'wrap',
        zIndex: 19,
      }}
    >
      <span>{message}</span>
      <button
        type="button"
        className="btn-cozy"
        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
        onClick={() => void toggleSleepReady()}
      >
        {myPresence?.sleepReady ? 'Cancel Sleep' : '🌙 Sleep Together'}
      </button>
    </div>
  )
}
