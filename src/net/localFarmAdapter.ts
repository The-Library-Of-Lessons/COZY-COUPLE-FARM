import {
  applyCoupleShuffleAction,
  CoupleShuffleAction,
  CoupleShuffleMatch,
} from '../core/coupleShuffle.js'
import {
  applyFarmAction,
  createInitialSharedFarmState,
  FarmAction,
  SharedFarmState,
} from '../core/farmActions.js'
import { PartnerProfile } from '../core/profile.js'
import { stageFocusType } from '../farmhand/enums.js'
import {
  ConnectFarmOptions,
  FarmAdapter,
  FarmFeedEvent,
  PresenceState,
} from './farmAdapter.js'
import { decodeFarmStateFromRTDB, encodeFarmStateForRTDB } from './stateCodec.js'

const STORAGE_PREFIX = 'cozy_farmhand_solo_v1_'
const SHUFFLE_PREFIX = 'cozy_farmhand_solo_shuffle_v1_'

export class LocalFarmAdapter implements FarmAdapter {
  readonly mode = 'solo' as const

  private storageKey = `${STORAGE_PREFIX}SOLO`
  private shuffleKey = `${SHUFFLE_PREFIX}SOLO`
  private opts: ConnectFarmOptions | null = null
  private state: SharedFarmState | null = null
  private shuffle: CoupleShuffleMatch | null = null
  private profile: PartnerProfile | null = null
  private zone: stageFocusType = stageFocusType.FIELD

  getServerNow = (): number => Date.now()

  async connect(opts: ConnectFarmOptions): Promise<void> {
    this.opts = opts
    this.profile = opts.profile
    this.storageKey = `${STORAGE_PREFIX}${opts.farmCode || 'SOLO'}`
    this.shuffleKey = `${SHUFFLE_PREFIX}${opts.farmCode || 'SOLO'}`

    let loaded: SharedFarmState | null = null
    try {
      const raw = localStorage.getItem(this.storageKey)
      if (raw) {
        loaded = decodeFarmStateFromRTDB(JSON.parse(raw))
      }
    } catch {
      loaded = null
    }

    this.state =
      loaded ?? createInitialSharedFarmState(opts.farmName, this.getServerNow())
    this.persist()

    await this.dispatchAction({
      type: 'APPLY_OFFLINE_CATCHUP',
      serverNow: this.getServerNow(),
    })

    if (this.state) {
      opts.onState(this.state)
    }

    try {
      const rawShuf = localStorage.getItem(this.shuffleKey)
      this.shuffle = rawShuf ? (JSON.parse(rawShuf) as CoupleShuffleMatch) : null
    } catch {
      this.shuffle = null
    }
    opts.onShuffle(this.shuffle)
    this.emitPresence()
  }

  disconnect(): void {
    this.opts = null
  }

  async dispatchAction(action: FarmAction): Promise<SharedFarmState | null> {
    if (!this.state || !this.profile) return null
    const outcome = applyFarmAction(
      this.state,
      action,
      this.profile,
      this.getServerNow()
    )
    this.state = outcome.nextState
    this.persist()
    this.opts?.onState(this.state)
    if (outcome.toastSummary) {
      this.opts?.onEvent({
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'activity',
        actorId: this.profile.id,
        actorName: this.profile.name,
        actorColor: this.profile.color,
        text: outcome.toastSummary,
        at: this.getServerNow(),
      })
    }
    return this.state
  }

  updatePresence(patch: Partial<Omit<PresenceState, 'id' | 'lastSeen'>>): void {
    if (patch.zone) {
      this.zone = patch.zone
      this.emitPresence()
    }
  }

  async sendEmote(emoji: string): Promise<void> {
    if (!this.profile) return
    const evt: FarmFeedEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'emote',
      actorId: this.profile.id,
      actorName: this.profile.name,
      actorColor: this.profile.color,
      emoji,
      at: this.getServerNow(),
    }
    this.opts?.onEvent(evt)
  }

  async toggleSleepReady(): Promise<void> {
    if (!this.state) return
    await this.dispatchAction({
      type: 'SLEEP_NEXT_DAY',
      expectedDayCount: this.state.dayCount,
    })
  }

  async dispatchShuffleAction(action: CoupleShuffleAction): Promise<void> {
    this.shuffle = applyCoupleShuffleAction(
      this.shuffle,
      action,
      this.getServerNow()
    )
    try {
      if (this.shuffle) {
        localStorage.setItem(this.shuffleKey, JSON.stringify(this.shuffle))
      } else {
        localStorage.removeItem(this.shuffleKey)
      }
    } catch {
      // Ignore storage quota errors
    }
    this.opts?.onShuffle(this.shuffle)
  }

  async resetShuffle(): Promise<void> {
    this.shuffle = null
    try {
      localStorage.removeItem(this.shuffleKey)
    } catch {
      // Ignore
    }
    this.opts?.onShuffle(null)
  }

  private emitPresence(): void {
    if (!this.profile || !this.opts) return
    this.opts.onPresence({
      [this.profile.id]: {
        ...this.profile,
        zone: this.zone,
        cursorX: 50,
        cursorY: 50,
        hoveredX: null,
        hoveredY: null,
        activeTool: 'OBSERVE',
        sleepReady: false,
        lastSeen: this.getServerNow(),
      },
    })
  }

  private persist(): void {
    if (!this.state) return
    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify(encodeFarmStateForRTDB(this.state))
      )
    } catch {
      // Ignore quota errors
    }
  }
}
