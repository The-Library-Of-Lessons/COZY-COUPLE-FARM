import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { CoupleShuffleAction, CoupleShuffleMatch } from '../core/coupleShuffle.js'
import { FarmAction, SharedFarmState } from '../core/farmActions.js'
import {
  createPlayerId,
  PARTNER_BADGES,
  PARTNER_COLORS,
  PartnerProfile,
  sanitizeFarmCode,
  sanitizeFarmName,
  sanitizePartnerName,
} from '../core/profile.js'
import { getSeasonVisualMeta, SeasonVisualMeta } from '../core/seasonTheme.js'
import { fieldMode, stageFocusType } from '../farmhand/enums.js'
import {
  FarmAdapter,
  FarmFeedEvent,
  PresenceState,
} from '../net/farmAdapter.js'
import { FirebaseFarmAdapter } from '../net/firebaseFarmAdapter.js'
import { LocalFarmAdapter } from '../net/localFarmAdapter.js'
import { setRainAmbience, SoundFX } from '../systems/audio.js'

const PROFILE_STORAGE_KEY = 'cozy_farmhand_profile_v1'
const LAST_CODE_KEY = 'cozy_farmhand_code_v1'
const LAST_FARM_NAME_KEY = 'cozy_farmhand_farm_name_v1'

export interface FloatingEmote {
  id: string
  emoji: string
  actorName: string
  actorColor: string
}

interface StoredPrefs {
  profile: PartnerProfile
  farmCode: string
  farmName: string
}

function loadStoredPrefs(): StoredPrefs {
  const defaultProfile: PartnerProfile = {
    id: createPlayerId(),
    name: 'Farmer',
    color: PARTNER_COLORS[0].hex,
    badge: PARTNER_BADGES[0],
  }
  try {
    const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY)
    const parsed = rawProfile ? JSON.parse(rawProfile) : null
    const profile: PartnerProfile = {
      id:
        typeof parsed?.id === 'string' && /^p_[a-zA-Z0-9_-]{4,24}$/.test(parsed.id)
          ? parsed.id
          : defaultProfile.id,
      name: sanitizePartnerName(parsed?.name ?? defaultProfile.name),
      color: typeof parsed?.color === 'string' ? parsed.color : defaultProfile.color,
      badge: typeof parsed?.badge === 'string' ? parsed.badge : defaultProfile.badge,
    }
    const farmCode = sanitizeFarmCode(localStorage.getItem(LAST_CODE_KEY) || 'LOVE')
    const farmName = sanitizeFarmName(
      localStorage.getItem(LAST_FARM_NAME_KEY) || 'Our Cozy Farm'
    )
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile))
    return { profile, farmCode: farmCode || 'LOVE', farmName }
  } catch {
    return { profile: defaultProfile, farmCode: 'LOVE', farmName: 'Our Cozy Farm' }
  }
}

export interface FarmContextValue {
  session: {
    connected: boolean
    connecting: boolean
    mode: 'online' | 'solo'
    farmCode: string
    error: string | null
  }
  profile: PartnerProfile
  savedCode: string
  savedFarmName: string
  state: SharedFarmState | null
  seasonMeta: SeasonVisualMeta
  stage: stageFocusType
  setStage: (stage: stageFocusType) => void
  activeFieldMode: fieldMode
  setActiveFieldMode: (mode: fieldMode) => void
  selectedItemId: string
  setSelectedItemId: (id: string) => void
  selectedForestItemId: string
  setSelectedForestItemId: (id: string) => void
  presence: Record<string, PresenceState>
  partnerPresence: PresenceState | null
  toasts: FarmFeedEvent[]
  floatingEmotes: FloatingEmote[]
  shuffleMatch: CoupleShuffleMatch | null
  morningSummary: string | null
  dismissMorningSummary: () => void
  connectFarm: (opts: {
    mode: 'online' | 'solo'
    farmCode: string
    farmName: string
    profile: PartnerProfile
  }) => Promise<void>
  leaveFarm: () => void
  dispatch: (action: FarmAction) => Promise<void>
  sendEmote: (emoji: string) => Promise<void>
  toggleSleepReady: () => Promise<void>
  updateCursor: (
    cursorX: number,
    cursorY: number,
    hoveredX: number | null,
    hoveredY: number | null
  ) => void
  dispatchShuffle: (action: CoupleShuffleAction) => Promise<void>
  resetShuffle: () => Promise<void>
}

const FarmContext = createContext<FarmContextValue | null>(null)

export const FarmProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const initial = useMemo(() => loadStoredPrefs(), [])
  const [profile, setProfile] = useState<PartnerProfile>(initial.profile)
  const [savedCode, setSavedCode] = useState(initial.farmCode)
  const [savedFarmName, setSavedFarmName] = useState(initial.farmName)
  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [mode, setMode] = useState<'online' | 'solo'>('online')
  const [farmCode, setFarmCode] = useState(initial.farmCode)
  const [error, setError] = useState<string | null>(null)

  const [state, setState] = useState<SharedFarmState | null>(null)
  const [stage, setStageState] = useState<stageFocusType>(stageFocusType.FIELD)
  const [activeFieldMode, setActiveFieldModeState] = useState<fieldMode>(
    fieldMode.HARVEST
  )
  const [selectedItemId, setSelectedItemId] = useState('')
  const [selectedForestItemId, setSelectedForestItemId] = useState('')
  const [presence, setPresence] = useState<Record<string, PresenceState>>({})
  const [toasts, setToasts] = useState<FarmFeedEvent[]>([])
  const [floatingEmotes, setFloatingEmotes] = useState<FloatingEmote[]>([])
  const [shuffleMatch, setShuffleMatch] = useState<CoupleShuffleMatch | null>(null)
  const [morningSummary, setMorningSummary] = useState<string | null>(null)

  const adapterRef = useRef<FarmAdapter | null>(null)
  const prevDayRef = useRef<number | null>(null)

  const seasonMeta = useMemo(
    () =>
      getSeasonVisualMeta(
        state?.dayCount ?? 1,
        state?.newDayNotifications ?? []
      ),
    [state?.dayCount, state?.newDayNotifications]
  )

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-season', seasonMeta.id)
    }
    const raining =
      connected &&
      (seasonMeta.weather === 'rain' || seasonMeta.weather === 'storm')
    setRainAmbience(raining)
  }, [seasonMeta, connected])

  useEffect(() => {
    return () => {
      adapterRef.current?.disconnect()
      setRainAmbience(false)
    }
  }, [])

  const pushToast = useCallback((evt: FarmFeedEvent) => {
    setToasts(prev => [...prev.slice(-3), evt])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== evt.id))
    }, 4200)
  }, [])

  const pushFloatingEmote = useCallback((evt: FarmFeedEvent) => {
    const emote: FloatingEmote = {
      id: evt.id,
      emoji: evt.emoji || '❤️',
      actorName: evt.actorName,
      actorColor: evt.actorColor,
    }
    setFloatingEmotes(prev => [...prev.slice(-6), emote])
    SoundFX.emote()
    setTimeout(() => {
      setFloatingEmotes(prev => prev.filter(e => e.id !== evt.id))
    }, 2400)
  }, [])

  const connectFarm = useCallback(
    async (opts: {
      mode: 'online' | 'solo'
      farmCode: string
      farmName: string
      profile: PartnerProfile
    }) => {
      adapterRef.current?.disconnect()
      setConnecting(true)
      setError(null)

      const cleanCode = sanitizeFarmCode(opts.farmCode) || 'LOVE'
      const cleanName = sanitizeFarmName(opts.farmName)
      const cleanProfile: PartnerProfile = {
        ...opts.profile,
        name: sanitizePartnerName(opts.profile.name),
      }

      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleanProfile))
        localStorage.setItem(LAST_CODE_KEY, cleanCode)
        localStorage.setItem(LAST_FARM_NAME_KEY, cleanName)
      } catch {
        // Ignore
      }

      setProfile(cleanProfile)
      setSavedCode(cleanCode)
      setSavedFarmName(cleanName)
      setFarmCode(cleanCode)
      setMode(opts.mode)
      prevDayRef.current = null

      const adapter: FarmAdapter =
        opts.mode === 'online'
          ? new FirebaseFarmAdapter()
          : new LocalFarmAdapter()
      adapterRef.current = adapter

      try {
        await adapter.connect({
          farmCode: cleanCode,
          farmName: cleanName,
          profile: cleanProfile,
          onState: next => {
            setState(next)
            if (prevDayRef.current === null) {
              prevDayRef.current = next.dayCount
              if (next.lastDaySummary && next.lastDaySummary.includes('While you were away')) {
                setMorningSummary(next.lastDaySummary)
              }
            } else if (next.dayCount > prevDayRef.current) {
              prevDayRef.current = next.dayCount
              setMorningSummary(
                next.lastDaySummary || `☀️ Good morning! Welcome to Day ${next.dayCount}.`
              )
              SoundFX.sleep()
            }
          },
          onPresence: nextPresence => setPresence(nextPresence),
          onEvent: evt => {
            if (evt.type === 'emote') pushFloatingEmote(evt)
            else pushToast(evt)
          },
          onShuffle: nextShuffle => setShuffleMatch(nextShuffle),
          onError: err => setError(err.message),
        })
        setConnected(true)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to connect to farm')
        adapter.disconnect()
        adapterRef.current = null
      } finally {
        setConnecting(false)
      }
    },
    [pushFloatingEmote, pushToast]
  )

  const leaveFarm = useCallback(() => {
    adapterRef.current?.disconnect()
    adapterRef.current = null
    setConnected(false)
    setState(null)
    setPresence({})
    setShuffleMatch(null)
    setMorningSummary(null)
    setRainAmbience(false)
  }, [])

  const setStage = useCallback((nextStage: stageFocusType) => {
    setStageState(nextStage)
    adapterRef.current?.updatePresence({ zone: nextStage })
    SoundFX.click()
  }, [])

  const setActiveFieldMode = useCallback((nextMode: fieldMode) => {
    setActiveFieldModeState(nextMode)
    adapterRef.current?.updatePresence({ activeTool: nextMode })
  }, [])

  const updateCursor = useCallback(
    (
      cursorX: number,
      cursorY: number,
      hoveredX: number | null,
      hoveredY: number | null
    ) => {
      adapterRef.current?.updatePresence({
        cursorX: Math.max(0, Math.min(100, cursorX)),
        cursorY: Math.max(0, Math.min(100, cursorY)),
        hoveredX,
        hoveredY,
      })
    },
    []
  )

  const dispatch = useCallback(async (action: FarmAction) => {
    const adapter = adapterRef.current
    if (!adapter) return
    await adapter.dispatchAction(action)
  }, [])

  const sendEmote = useCallback(async (emoji: string) => {
    await adapterRef.current?.sendEmote(emoji)
  }, [])

  const toggleSleepReady = useCallback(async () => {
    await adapterRef.current?.toggleSleepReady()
  }, [])

  const dispatchShuffle = useCallback(async (action: CoupleShuffleAction) => {
    await adapterRef.current?.dispatchShuffleAction(action)
  }, [])

  const resetShuffle = useCallback(async () => {
    await adapterRef.current?.resetShuffle()
  }, [])

  const partnerPresence = useMemo(() => {
    for (const p of Object.values(presence)) {
      if (p.id !== profile.id) return p
    }
    return null
  }, [presence, profile.id])

  const value: FarmContextValue = {
    session: { connected, connecting, mode, farmCode, error },
    profile,
    savedCode,
    savedFarmName,
    state,
    seasonMeta,
    stage,
    setStage,
    activeFieldMode,
    setActiveFieldMode,
    selectedItemId,
    setSelectedItemId,
    selectedForestItemId,
    setSelectedForestItemId,
    presence,
    partnerPresence,
    toasts,
    floatingEmotes,
    shuffleMatch,
    morningSummary,
    dismissMorningSummary: () => setMorningSummary(null),
    connectFarm,
    leaveFarm,
    dispatch,
    sendEmote,
    toggleSleepReady,
    updateCursor,
    dispatchShuffle,
    resetShuffle,
  }

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>
}

export function useFarm(): FarmContextValue {
  const ctx = useContext(FarmContext)
  if (!ctx) {
    throw new Error('useFarm must be used inside FarmProvider')
  }
  return ctx
}
