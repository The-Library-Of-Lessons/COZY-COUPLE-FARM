import { season } from '../farmhand/enums.js'
import { getCurrentSeason } from '../farmhand/utils/getCurrentSeason.js'
import {
  LIGHTNING_ROD_DESTROYED_MESSAGE,
  LIGHTNING_ROD_REPLANTED_MESSAGE,
  LIGHTNING_ROD_STRUCK_MESSAGE,
  RAIN_MESSAGE,
  STORM_DESTROYS_SCARECROWS_MESSAGE,
  STORM_MESSAGE,
} from '../farmhand/strings.js'

export type SeasonThemeId = 'spring' | 'summer' | 'fall' | 'winter'
export type WeatherMode = 'clear' | 'rain' | 'storm'

export interface SeasonVisualMeta {
  id: SeasonThemeId
  season: season
  label: string
  emoji: string
  particleKind: 'petals' | 'fireflies' | 'leaves' | 'snow'
  weather: WeatherMode
}

const SEASON_META: Record<
  season,
  Omit<SeasonVisualMeta, 'weather'>
> = {
  [season.SPRING]: {
    id: 'spring',
    season: season.SPRING,
    label: 'Spring',
    emoji: '🌸',
    particleKind: 'petals',
  },
  [season.SUMMER]: {
    id: 'summer',
    season: season.SUMMER,
    label: 'Summer',
    emoji: '☀️',
    particleKind: 'fireflies',
  },
  [season.FALL]: {
    id: 'fall',
    season: season.FALL,
    label: 'Autumn',
    emoji: '🍂',
    particleKind: 'leaves',
  },
  [season.WINTER]: {
    id: 'winter',
    season: season.WINTER,
    label: 'Winter',
    emoji: '❄️',
    particleKind: 'snow',
  },
}

const STORM_MESSAGES = new Set<string>([
  STORM_MESSAGE,
  STORM_DESTROYS_SCARECROWS_MESSAGE,
  LIGHTNING_ROD_STRUCK_MESSAGE,
  LIGHTNING_ROD_DESTROYED_MESSAGE,
  LIGHTNING_ROD_REPLANTED_MESSAGE,
])

export function detectWeatherFromNotifications(
  notifications: farmhand.notification[] = []
): WeatherMode {
  for (const n of notifications) {
    if (STORM_MESSAGES.has(n.message)) return 'storm'
  }
  for (const n of notifications) {
    if (n.message === RAIN_MESSAGE) return 'rain'
  }
  return 'clear'
}

export function getSeasonVisualMeta(
  dayCount: number,
  newDayNotifications: farmhand.notification[] = []
): SeasonVisualMeta {
  const current = getCurrentSeason(Math.max(1, dayCount))
  const base = SEASON_META[current] ?? SEASON_META[season.SPRING]
  return {
    ...base,
    weather: detectWeatherFromNotifications(newDayNotifications),
  }
}
