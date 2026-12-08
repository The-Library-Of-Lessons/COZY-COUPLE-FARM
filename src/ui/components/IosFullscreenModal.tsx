import React from 'react'
import { WoodPanel } from './WoodPanel.js'

export const IosFullscreenModal: React.FC<{
  open: boolean
  onClose: () => void
}> = ({ open, onClose }) => {
  if (!open) return null
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        style={{ maxWidth: 400, width: '100%' }}
        onClick={e => e.stopPropagation()}
      >
        <WoodPanel
          title="📱 Fullscreen on iPhone / iPad"
          actions={
            <button type="button" className="btn-cozy" onClick={onClose}>
              Got it
            </button>
          }
        >
          <p style={{ margin: 0, lineHeight: 1.5, fontSize: '0.92rem' }}>
            Safari on iOS reserves true fullscreen for Home Screen apps:
          </p>
          <ol style={{ paddingLeft: 20, marginBottom: 0, lineHeight: 1.6 }}>
            <li>
              Tap Safari&apos;s <strong>Share</strong> icon.
            </li>
            <li>
              Choose <strong>Add to Home Screen</strong>.
            </li>
            <li>Open Cozy Couple Farm from your Home Screen!</li>
          </ol>
        </WoodPanel>
      </div>
    </div>
  )
}
