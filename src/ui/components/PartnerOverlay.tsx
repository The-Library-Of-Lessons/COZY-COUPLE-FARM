import React from 'react'
import { stageFocusType } from '../../farmhand/enums.js'
import { useFarm } from '../../state/FarmProvider.js'

export const PartnerOverlay: React.FC<{ zone: stageFocusType }> = ({
  zone,
}) => {
  const { partnerPresence } = useFarm()
  if (!partnerPresence || partnerPresence.zone !== zone) return null

  return (
    <div
      style={{
        position: 'absolute',
        left: `${partnerPresence.cursorX}%`,
        top: `${partnerPresence.cursorY}%`,
        transform: 'translate(-20%, -20%)',
        pointerEvents: 'none',
        zIndex: 12,
        transition: 'left 0.12s linear, top 0.12s linear',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: '3px 8px',
          borderRadius: 999,
          background: partnerPresence.color,
          color: '#fff',
          border: '2px solid #fff',
          boxShadow: '0 3px 10px rgba(0,0,0,0.25)',
          fontSize: '0.78rem',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        }}
      >
        <span>{partnerPresence.badge}</span>
        <span>{partnerPresence.name}</span>
      </div>
    </div>
  )
}
