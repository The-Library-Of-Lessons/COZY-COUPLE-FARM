import React, { useState } from 'react'
import { COUPLE_EMOTES } from '../../core/profile.js'
import { useFarm } from '../../state/FarmProvider.js'

export const EmoteStrip: React.FC = () => {
  const { sendEmote, floatingEmotes } = useFarm()
  const [open, setOpen] = useState(false)

  return (
    <>
      <div
        style={{
          position: 'fixed',
          right: 16,
          bottom: 84,
          zIndex: 35,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 6,
        }}
      >
        {floatingEmotes.map(e => (
          <div
            key={e.id}
            className="floating-emote"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 999,
              background: 'rgba(255,250,240,0.95)',
              border: `2px solid ${e.actorColor}`,
              boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
              fontWeight: 700,
              fontSize: '0.85rem',
            }}
          >
            <span style={{ fontSize: '1.25rem' }}>{e.emoji}</span>
            <span>{e.actorName}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          position: 'fixed',
          right: 14,
          bottom: 84,
          zIndex: 36,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
        }}
      >
        {open && (
          <div
            className="wood-panel"
            style={{
              padding: 8,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 6,
            }}
          >
            {COUPLE_EMOTES.map(em => (
              <button
                key={em.emoji}
                type="button"
                title={em.label}
                className="btn-cozy"
                style={{ padding: '6px 8px', fontSize: '1.15rem' }}
                onClick={() => {
                  void sendEmote(em.emoji)
                  setOpen(false)
                }}
              >
                {em.emoji}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="btn-cozy btn-love"
          onClick={() => setOpen(v => !v)}
          title="Send Emote"
          style={{
            borderRadius: 999,
            width: 46,
            height: 46,
            padding: 0,
            fontSize: '1.25rem',
            boxShadow: '0 4px 14px rgba(0,0,0,0.22)',
          }}
        >
          ❤️
        </button>
      </div>
    </>
  )
}
