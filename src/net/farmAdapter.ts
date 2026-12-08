import { CoupleShuffleAction, CoupleShuffleMatch } from '../core/coupleShuffle.js'
import { FarmAction, SharedFarmState } from '../core/farmActions.js'
import { PartnerProfile } from '../core/profile.js'
import { stageFocusType } from '../farmhand/enums.js'

export interface PresenceState extends PartnerProfile {
  zone: stageFocusType
  cursorX: number
  cursorY: number
  hoveredX: number | null
  hoveredY: number | null
  activeTool: string
  sleepReady: boolean
  lastSeen: number
}

export interface FarmFeedEvent {
  id: string
  type: 'emote' | 'activity'
  actorId: string
  actorName: string
  actorColor: string
  emoji?: string
  text?: string
  at: number
}

export interface ConnectFarmOptions {
  farmCode: string
  farmName: string
  profile: PartnerProfile
  onState: (state: SharedFarmState) => void
  onPresence: (partners: Record<string, PresenceState>) => void
  onEvent: (event: FarmFeedEvent) => void
  onShuffle: (match: CoupleShuffleMatch | null) => void
  onError: (err: Error) => void
}

export interface FarmAdapter {
  readonly mode: 'online' | 'solo'
  connect(opts: ConnectFarmOptions): Promise<void>
  disconnect(): void
  getServerNow(): number
  dispatchAction(action: FarmAction): Promise<SharedFarmState | null>
  updatePresence(patch: Partial<Omit<PresenceState, 'id' | 'lastSeen'>>): void
  sendEmote(emoji: string): Promise<void>
  toggleSleepReady(): Promise<void>
  dispatchShuffleAction(action: CoupleShuffleAction): Promise<void>
  resetShuffle(): Promise<void>
}
