import React, { useEffect, useState } from 'react'
import { stageFocusType } from '../../farmhand/enums.js'
import { experienceNeededForLevel } from '../../farmhand/utils/experienceNeededForLevel.js'
import { getLevelEntitlements } from '../../farmhand/utils/getLevelEntitlements.js'
import { levelAchieved } from '../../farmhand/utils/levelAchieved.js'
import { moneyString } from '../../farmhand/utils/moneyString.js'
import { useFarm } from '../../state/FarmProvider.js'
import { isAudioMuted, toggleAudioMute, unlockAudio } from '../../systems/audio.js'
import { isFullscreenActive, toggleFullscreen } from '../../systems/fullscreen.js'
import { ActivityToasts } from '../components/ActivityToasts.js'
import { EmoteStrip } from '../components/EmoteStrip.js'
import { IosFullscreenModal } from '../components/IosFullscreenModal.js'
import { MorningSummaryModal } from '../components/MorningSummaryModal.js'
import { SleepReadyBanner } from '../components/SleepReadyBanner.js'
import { WeatherCanvas } from '../components/WeatherCanvas.js'

interface NavItem {
  id: stageFocusType
  label: string
  emoji: string
  unlocked: boolean
  hint?: string
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    state,
    seasonMeta,
    stage,
    setStage,
    session,
    profile,
    presence,
    partnerPresence,
    toggleSleepReady,
  } = useFarm()

  const [muted, setMuted] = useState(isAudioMuted())
  const [fsActive, setFsActive] = useState(isFullscreenActive())
  const [iosModal, setIosModal] = useState(false)

  useEffect(() => {
    const syncFs = () => setFsActive(isFullscreenActive())
    document.addEventListener('fullscreenchange', syncFs)
    document.addEventListener('webkitfullscreenchange', syncFs)
    return () => {
      document.removeEventListener('fullscreenchange', syncFs)
      document.removeEventListener('webkitfullscreenchange', syncFs)
    }
  }, [])

  if (!state) return null

  const level = levelAchieved(state.experience)
  const entitlements = getLevelEntitlements(level)
  const curLevelXp = experienceNeededForLevel(level)
  const nextLevelXp = experienceNeededForLevel(level + 1)
  const xpPct = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        ((state.experience - curLevelXp) / Math.max(1, nextLevelXp - curLevelXp)) *
          100
      )
    )
  )

  const navItems: NavItem[] = [
    { id: stageFocusType.HOME, label: 'Home', emoji: '🏡', unlocked: true },
    { id: stageFocusType.FIELD, label: 'Field', emoji: '🌱', unlocked: true },
    { id: stageFocusType.SHOP, label: 'Shop', emoji: '🛒', unlocked: true },
    { id: stageFocusType.INVENTORY, label: 'Barn', emoji: '🧺', unlocked: true },
    { id: stageFocusType.WORKSHOP, label: 'Workshop', emoji: '🔨', unlocked: true },
    {
      id: stageFocusType.FOREST,
      label: 'Forest',
      emoji: '🌲',
      unlocked: Boolean(entitlements.stageFocusType[stageFocusType.FOREST]),
      hint: 'Lv 15',
    },
    {
      id: stageFocusType.COW_PEN,
      label: 'Cows',
      emoji: '🐮',
      unlocked: state.purchasedCowPen > 0,
      hint: 'Shop',
    },
    {
      id: stageFocusType.CELLAR,
      label: 'Cellar',
      emoji: '🍷',
      unlocked: state.purchasedCellar > 0,
      hint: 'Shop',
    },
    {
      id: stageFocusType.FARMHAND_SHUFFLE,
      label: 'Shuffle',
      emoji: '🃏',
      unlocked: Boolean(
        entitlements.stageFocusType[stageFocusType.FARMHAND_SHUFFLE]
      ),
      hint: 'Lv 19',
    },
    {
      id: stageFocusType.NONE,
      label: 'Badges',
      emoji: '🏆',
      unlocked: true,
    },
  ]

  const mySleepReady = presence[profile.id]?.sleepReady ?? false
  const weatherIcon =
    seasonMeta.weather === 'storm'
      ? '⛈️'
      : seasonMeta.weather === 'rain'
        ? '🌧️'
        : seasonMeta.emoji

  return (
    <div className="app-shell" onPointerDown={() => unlockAudio()}>
      <WeatherCanvas meta={seasonMeta} />

      <header className="top-hud">
        <div className="hud-group">
          <span className="pill-badge" title={`Code: ${session.farmCode}`}>
            🌾 {state.farmName}
          </span>
          <span className="pill-badge" style={{ color: '#2b6e38' }}>
            💰 {moneyString(state.money)}
          </span>
          {state.loanBalance > 0 && (
            <span className="pill-badge" style={{ color: 'var(--danger)' }}>
              🏦 -{moneyString(state.loanBalance)}
            </span>
          )}
          <span className="pill-badge">
            {weatherIcon} Day {state.dayCount} • {seasonMeta.label}
          </span>
          <span className="pill-badge" title={`${state.experience} XP (${xpPct}%)`}>
            ⭐ Lv {level} ({xpPct}%)
          </span>
        </div>

        <div className="hud-group">
          {session.mode === 'online' ? (
            <span
              className="pill-badge"
              style={{
                borderColor: partnerPresence
                  ? partnerPresence.color
                  : 'var(--wood-mid)',
              }}
            >
              {partnerPresence
                ? `${partnerPresence.badge} ${partnerPresence.name} Online`
                : '💭 Partner Offline'}
            </span>
          ) : (
            <span className="pill-badge">🌱 Solo Mode</span>
          )}

          <button
            type="button"
            className="btn-cozy"
            style={{ padding: '5px 9px' }}
            title="Toggle Sound"
            onClick={() => setMuted(toggleAudioMute())}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          <button
            type="button"
            className="btn-cozy"
            style={{ padding: '5px 9px' }}
            title="Toggle Fullscreen"
            onClick={async () => {
              const active = await toggleFullscreen(() => setIosModal(true))
              setFsActive(active)
            }}
          >
            {fsActive ? '🗗' : '⛶'}
          </button>

          <button
            type="button"
            className={`btn-cozy ${mySleepReady ? 'btn-warm' : 'btn-primary'}`}
            style={{ padding: '5px 11px' }}
            onClick={() => void toggleSleepReady()}
          >
            {mySleepReady
              ? '💤 Ready...'
              : partnerPresence
                ? '🌙 Sleep Together'
                : '🌙 End Day'}
          </button>
        </div>
      </header>

      <SleepReadyBanner />

      <div className="shell-body">
        <aside className="nav-rail">
          {navItems
            .filter(item => item.unlocked)
            .map(item => {
              const partnerHere = partnerPresence?.zone === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-btn ${stage === item.id ? 'active' : ''}`}
                  onClick={() => setStage(item.id)}
                >
                  <span>
                    {item.emoji} {item.label}
                  </span>
                  {partnerHere && (
                    <span title={`${partnerPresence?.name} is here`}>
                      {partnerPresence?.badge}
                    </span>
                  )}
                </button>
              )
            })}
        </aside>

        <main className="main-stage">{children}</main>
      </div>

      <nav className="mobile-dock">
        {navItems
          .filter(item => item.unlocked)
          .map(item => {
            const partnerHere = partnerPresence?.zone === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-btn ${stage === item.id ? 'active' : ''}`}
                onClick={() => setStage(item.id)}
              >
                <span>
                  {item.emoji} {item.label}
                </span>
                {partnerHere && <span>{partnerPresence?.badge}</span>}
              </button>
            )
          })}
      </nav>

      <EmoteStrip />
      <ActivityToasts />
      <MorningSummaryModal />
      <IosFullscreenModal open={iosModal} onClose={() => setIosModal(false)} />
    </div>
  )
}
