import React, { useState } from 'react'
import { useFarm } from '../../../state/FarmProvider.js'
import { WoodPanel } from '../../components/WoodPanel.js'

export const SettingsPanel: React.FC = () => {
  const { state, dispatch, leaveFarm, session } = useFarm()
  const [nameInput, setNameInput] = useState(state?.farmName ?? 'Cozy Farm')
  if (!state) return null

  return (
    <WoodPanel title="⚙️ Farm Settings & Credits">
      <div style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            className="input-cozy"
            style={{ maxWidth: 240 }}
            maxLength={32}
            value={nameInput}
            onChange={e => setNameInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-cozy btn-primary"
            onClick={() =>
              void dispatch({ type: 'RENAME_FARM', farmName: nameInput })
            }
          >
            Rename Farm
          </button>
          <button type="button" className="btn-cozy" onClick={leaveFarm}>
            🚪 Leave Room ({session.farmCode})
          </button>
        </div>

        <div className="wood-card" style={{ fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
          <strong>Credits &amp; License (GPL-2.0):</strong> Built on{' '}
          <a
            href="https://github.com/jeremyckahn/farmhand"
            target="_blank"
            rel="noreferrer"
          >
            Farmhand
          </a>{' '}
          by Jeremy Kahn, logo/art contributions by Kairi &amp; community,
          restructured for Real-Time Couple Co-op on Firebase Spark Plan.
        </div>
      </div>
    </WoodPanel>
  )
}
