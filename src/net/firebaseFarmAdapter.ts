import {
  limitToLast,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  query,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from 'firebase/database'
import throttle from 'lodash.throttle'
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
import { getFirebaseDatabase } from './firebaseConfig.js'
import { decodeFarmStateFromRTDB, encodeFarmStateForRTDB } from './stateCodec.js'

const PRESENCE_STALE_MS = 45000
const HEARTBEAT_MS = 10000

export class FirebaseFarmAdapter implements FarmAdapter {
  readonly mode = 'online' as const

  private farmCode = ''
  private profile: PartnerProfile | null = null
  private serverOffsetMs = 0
  private latestState: SharedFarmState | null = null
  private latestPresence: Record<string, PresenceState> = {}
  private unsubscribers: Array<() => void> = []
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null
  private seenEventIds = new Set<string>()
  private sleepTriggeredForDay: number | null = null
  private myPresenceDraft: Omit<PresenceState, 'id' | 'lastSeen'> = {
    name: 'Farmer',
    color: '#4f8a5b',
    badge: '🌻',
    zone: stageFocusType.FIELD,
    cursorX: 50,
    cursorY: 50,
    hoveredX: null,
    hoveredY: null,
    activeTool: 'OBSERVE',
    sleepReady: false,
  }

  private throttledPresenceWrite = throttle(() => {
    void this.writeMyPresence()
  }, 120)

  getServerNow = (): number => Date.now() + this.serverOffsetMs

  async connect(opts: ConnectFarmOptions): Promise<void> {
    this.disconnect()
    this.farmCode = opts.farmCode
    this.profile = opts.profile
    this.myPresenceDraft = {
      ...this.myPresenceDraft,
      name: opts.profile.name,
      color: opts.profile.color,
      badge: opts.profile.badge,
    }

    const db = getFirebaseDatabase()
    const offsetRef = ref(db, '.info/serverTimeOffset')
    this.unsubscribers.push(
      onValue(offsetRef, snap => {
        const val = snap.val()
        if (typeof val === 'number' && Number.isFinite(val)) {
          this.serverOffsetMs = val
        }
      })
    )

    const stateRef = ref(db, `farms/${this.farmCode}/state`)
    const presenceRootRef = ref(db, `farms/${this.farmCode}/presence`)
    const myPresenceRef = ref(
      db,
      `farms/${this.farmCode}/presence/${opts.profile.id}`
    )
    const eventsRef = query(
      ref(db, `farms/${this.farmCode}/events`),
      limitToLast(12)
    )
    const shuffleRef = ref(db, `farms/${this.farmCode}/shuffle`)

    // Ensure farm state exists cleanly and apply offline catch-up once
    await runTransaction(stateRef, raw => {
      if (raw === null) {
        return encodeFarmStateForRTDB(
          createInitialSharedFarmState(opts.farmName, this.getServerNow())
        )
      }
      return raw
    })

    await this.dispatchAction({
      type: 'APPLY_OFFLINE_CATCHUP',
      serverNow: this.getServerNow(),
    })

    // Subscribe to shared farm state
    this.unsubscribers.push(
      onValue(
        stateRef,
        snap => {
          const val = snap.val()
          if (!val) return
          const decoded = decodeFarmStateFromRTDB(val)
          this.latestState = decoded
          opts.onState(decoded)
        },
        err => opts.onError(err)
      )
    )

    // Register presence + onDisconnect cleanup
    await onDisconnect(myPresenceRef).remove()
    await this.writeMyPresence()
    this.heartbeatTimer = setInterval(() => {
      void this.writeMyPresence()
    }, HEARTBEAT_MS)

    this.unsubscribers.push(
      onValue(presenceRootRef, snap => {
        const raw = (snap.val() ?? {}) as Record<string, PresenceState>
        const now = this.getServerNow()
        const active: Record<string, PresenceState> = {}
        for (const [pid, p] of Object.entries(raw)) {
          if (p && now - (p.lastSeen ?? 0) <= PRESENCE_STALE_MS) {
            active[pid] = p
          }
        }
        this.latestPresence = active
        opts.onPresence(active)
        void this.maybeCompleteDualSleep(active)
      })
    )

    // Subscribe to emotes & activity toasts
    const connectedAt = this.getServerNow()
    this.unsubscribers.push(
      onChildAdded(eventsRef, snap => {
        const key = snap.key
        const val = snap.val() as Omit<FarmFeedEvent, 'id'> | null
        if (!key || !val || this.seenEventIds.has(key)) return
        this.seenEventIds.add(key)
        if ((val.at ?? 0) < connectedAt - 8000) return
        opts.onEvent({ id: key, ...val })
      })
    )

    // Subscribe to 1v1 Couple Shuffle table
    this.unsubscribers.push(
      onValue(shuffleRef, snap => {
        const val = snap.val() as CoupleShuffleMatch | null
        if (!val) {
          opts.onShuffle(null)
          return
        }
        // Normalize empty arrays pruned by RTDB
        const players: CoupleShuffleMatch['players'] = {}
        for (const [pid, p] of Object.entries(val.players ?? {})) {
          const field = Array.from({ length: 4 }, (_, i) => p.field?.[i] ?? null)
          players[pid] = {
            ...p,
            hand: Array.isArray(p.hand) ? p.hand : [],
            deck: Array.isArray(p.deck) ? p.deck : [],
            discard: Array.isArray(p.discard) ? p.discard : [],
            field,
          }
        }
        opts.onShuffle({
          ...val,
          playerOrder: Array.isArray(val.playerOrder) ? val.playerOrder : [],
          players,
        })
      })
    )
  }

  disconnect(): void {
    this.throttledPresenceWrite.cancel()
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
    for (const unsub of this.unsubscribers) {
      unsub()
    }
    this.unsubscribers = []
    if (this.farmCode && this.profile) {
      const db = getFirebaseDatabase()
      void remove(
        ref(db, `farms/${this.farmCode}/presence/${this.profile.id}`)
      ).catch(() => {})
    }
    this.seenEventIds.clear()
    this.latestState = null
    this.latestPresence = {}
    this.sleepTriggeredForDay = null
  }

  async dispatchAction(action: FarmAction): Promise<SharedFarmState | null> {
    if (!this.farmCode || !this.profile) return null
    const db = getFirebaseDatabase()
    const stateRef = ref(db, `farms/${this.farmCode}/state`)
    let toastText: string | undefined
    let resultingState: SharedFarmState | null = null

    const tx = await runTransaction(stateRef, raw => {
      const current = raw
        ? decodeFarmStateFromRTDB(raw)
        : createInitialSharedFarmState('Cozy Farm', this.getServerNow())
      const outcome = applyFarmAction(
        current,
        action,
        this.profile!,
        this.getServerNow()
      )
      toastText = outcome.toastSummary
      resultingState = outcome.nextState
      return encodeFarmStateForRTDB(outcome.nextState)
    })

    if (tx.committed && toastText) {
      void this.pushFeedEvent({
        type: 'activity',
        actorId: this.profile.id,
        actorName: this.profile.name,
        actorColor: this.profile.color,
        text: toastText,
        at: this.getServerNow(),
      })
    }

    return tx.committed ? resultingState : null
  }

  updatePresence(patch: Partial<Omit<PresenceState, 'id' | 'lastSeen'>>): void {
    this.myPresenceDraft = { ...this.myPresenceDraft, ...patch }
    this.throttledPresenceWrite()
  }

  async sendEmote(emoji: string): Promise<void> {
    if (!this.farmCode || !this.profile) return
    await this.pushFeedEvent({
      type: 'emote',
      actorId: this.profile.id,
      actorName: this.profile.name,
      actorColor: this.profile.color,
      emoji,
      at: this.getServerNow(),
    })
  }

  async toggleSleepReady(): Promise<void> {
    if (!this.profile || !this.latestState) return
    const activeIds = Object.keys(this.latestPresence)
    if (activeIds.length <= 1) {
      await this.dispatchAction({
        type: 'SLEEP_NEXT_DAY',
        expectedDayCount: this.latestState.dayCount,
      })
      return
    }
    this.myPresenceDraft = {
      ...this.myPresenceDraft,
      sleepReady: !this.myPresenceDraft.sleepReady,
    }
    await this.writeMyPresence()
  }

  async dispatchShuffleAction(action: CoupleShuffleAction): Promise<void> {
    if (!this.farmCode) return
    const db = getFirebaseDatabase()
    const shuffleRef = ref(db, `farms/${this.farmCode}/shuffle`)
    await runTransaction(shuffleRef, raw => {
      const current = raw ? (raw as CoupleShuffleMatch) : null
      return applyCoupleShuffleAction(current, action, this.getServerNow())
    })
  }

  async resetShuffle(): Promise<void> {
    if (!this.farmCode) return
    const db = getFirebaseDatabase()
    await remove(ref(db, `farms/${this.farmCode}/shuffle`))
  }

  private async maybeCompleteDualSleep(
    active: Record<string, PresenceState>
  ): Promise<void> {
    if (!this.profile || !this.latestState) return
    const entries = Object.entries(active)
    if (entries.length < 2) return
    const allReady = entries.every(([, p]) => p.sleepReady)
    if (!allReady) {
      this.sleepTriggeredForDay = null
      return
    }
    const sortedIds = entries.map(([pid]) => pid).sort()
    const currentDay = this.latestState.dayCount
    if (sortedIds[0] !== this.profile.id) return
    if (this.sleepTriggeredForDay === currentDay) return

    this.sleepTriggeredForDay = currentDay
    await this.dispatchAction({
      type: 'SLEEP_NEXT_DAY',
      expectedDayCount: currentDay,
    })

    // Clear sleepReady on all active players
    const db = getFirebaseDatabase()
    const updates: Record<string, boolean> = {}
    for (const pid of sortedIds) {
      updates[`farms/${this.farmCode}/presence/${pid}/sleepReady`] = false
    }
    this.myPresenceDraft = { ...this.myPresenceDraft, sleepReady: false }
    await update(ref(db), updates)
  }

  private async writeMyPresence(): Promise<void> {
    if (!this.farmCode || !this.profile) return
    const db = getFirebaseDatabase()
    const payload: PresenceState = {
      ...this.myPresenceDraft,
      id: this.profile.id,
      name: this.profile.name,
      color: this.profile.color,
      badge: this.profile.badge,
      lastSeen: this.getServerNow(),
    }
    await set(
      ref(db, `farms/${this.farmCode}/presence/${this.profile.id}`),
      payload
    ).catch(() => {})
  }

  private async pushFeedEvent(
    evt: Omit<FarmFeedEvent, 'id'>
  ): Promise<void> {
    if (!this.farmCode) return
    const db = getFirebaseDatabase()
    await push(ref(db, `farms/${this.farmCode}/events`), evt).catch(() => {})
  }
}
