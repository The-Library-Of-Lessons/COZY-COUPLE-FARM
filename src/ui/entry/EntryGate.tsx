import React, { useState } from 'react'
import {
  isValidFarmCode,
  PARTNER_BADGES,
  PARTNER_COLORS,
  sanitizeFarmCode,
} from '../../core/profile.js'
import { useFarm } from '../../state/FarmProvider.js'
import { unlockAudio } from '../../systems/audio.js'
import { isFullscreenActive, toggleFullscreen } from '../../systems/fullscreen.js'
import { IosFullscreenModal } from '../components/IosFullscreenModal.js'
import { WoodPanel } from '../components/WoodPanel.js'

export const EntryGate: React.FC = () => {
  const { profile, savedCode, savedFarmName, connectFarm, session } = useFarm()
  const [name, setName] = useState(profile.name)
  const [color, setColor] = useState(profile.color)
  const [badge, setBadge] = useState(profile.badge)
  const [code, setCode] = useState(savedCode || 'LOVE')
  const [farmName, setFarmName] = useState(savedFarmName || 'Our Cozy Farm')
  const [iosModal, setIosModal] = useState(false)
  const [fsActive, setFsActive] = useState(isFullscreenActive())

  const handleJoin = (mode: 'online' | 'solo') => {
    unlockAudio()
    const cleanCode = sanitizeFarmCode(code) || 'LOVE'
    void connectFarm({
      mode,
      farmCode: cleanCode,
      farmName,
      profile: { ...profile, name, color, badge },
    })
  }

  return (
    <div
      style={{
        minHeight: '100%',
        overflowY: 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div style={{ maxWidth: 480, width: '100%' }}>
        <WoodPanel
          title="🌾 Cozy Couple Farm"
          subtitle="Powered by Farmhand • Shared Real-Time Co-op"
          actions={
            <button
              type="button"
              className="btn-cozy"
              onClick={async () => {
                const active = await toggleFullscreen(() => setIosModal(true))
                setFsActive(active)
              }}
            >
              {fsActive ? '🗗 Exit' : '⛶ Fullscreen'}
            </button>
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            <div>
              <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                Your Name
              </label>
              <input
                className="input-cozy"
                maxLength={18}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Adrian or Mia"
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  Private Couple Code
                </label>
                <input
                  className="input-cozy"
                  maxLength={12}
                  value={code}
                  onChange={e => setCode(sanitizeFarmCode(e.target.value))}
                  placeholder="LOVE"
                />
              </div>
              <div>
                <label style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  Farm Name (if new)
                </label>
                <input
                  className="input-cozy"
                  maxLength={32}
                  value={farmName}
                  onChange={e => setFarmName(e.target.value)}
                  placeholder="Our Cozy Farm"
                />
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
                Partner Badge &amp; Color
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {PARTNER_BADGES.map(b => (
                  <button
                    key={b}
                    type="button"
                    className={`btn-cozy ${badge === b ? 'btn-primary' : ''}`}
                    style={{ padding: '5px 9px', fontSize: '1.05rem' }}
                    onClick={() => setBadge(b)}
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {PARTNER_COLORS.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    title={c.label}
                    onClick={() => setColor(c.hex)}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 999,
                      background: c.hex,
                      border:
                        color === c.hex
                          ? '3px solid var(--wood-dark)'
                          : '2px solid #fff',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>

            {session.error && (
              <div
                style={{
                  background: '#fde8e6',
                  border: '2px solid var(--danger)',
                  color: 'var(--danger)',
                  borderRadius: 10,
                  padding: '8px 10px',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                }}
              >
                {session.error}
              </div>
            )}

            <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="btn-cozy btn-love"
                disabled={session.connecting || !isValidFarmCode(code)}
                onClick={() => handleJoin('online')}
                style={{ padding: '12px 16px', fontSize: '1rem' }}
              >
                {session.connecting
                  ? 'Connecting to Shared Farm...'
                  : '💕 Join / Create Shared Farm'}
              </button>
              <button
                type="button"
                className="btn-cozy"
                disabled={session.connecting}
                onClick={() => handleJoin('solo')}
              >
                🌱 Play Solo Offline (Local Save)
              </button>
            </div>

            <p
              style={{
                margin: 0,
                fontSize: '0.78rem',
                color: 'var(--ink-soft)',
                textAlign: 'center',
              }}
            >
              Share the exact same 3–12 character Couple Code with your partner to
              manage one persistent shared farm together in real time.
            </p>
          </div>
        </WoodPanel>
      </div>

      <IosFullscreenModal open={iosModal} onClose={() => setIosModal(false)} />
    </div>
  )
}
