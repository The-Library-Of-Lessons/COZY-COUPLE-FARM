import React from 'react'
import { useFarm } from '../../state/FarmProvider.js'

export const ActivityToasts: React.FC = () => {
  const { toasts } = useFarm()
  if (toasts.length === 0) return null

  return (
    <div
      style={{
        position: 'fixed',
        left: 14,
        bottom: 84,
        zIndex: 34,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        pointerEvents: 'none',
        maxWidth: 290,
      }}
    >
      {toasts.map(t => (
        <div
          key={t.id}
          style={{
            background: 'rgba(255, 250, 240, 0.94)',
            border: `2px solid ${t.actorColor || 'var(--wood-mid)'}`,
            borderRadius: 10,
            padding: '6px 10px',
            fontSize: '0.82rem',
            fontWeight: 700,
            boxShadow: '0 4px 12px rgba(0,0,0,0.14)',
          }}
        >
          {t.text}
        </div>
      ))}
    </div>
  )
}
