export interface PartnerProfile {
  id: string
  name: string
  color: string
  badge: string
}

export const PARTNER_COLORS = [
  { id: 'sage', hex: '#4f8a5b', label: 'Sage' },
  { id: 'rose', hex: '#d95b76', label: 'Blossom' },
  { id: 'honey', hex: '#d98a2b', label: 'Honey' },
  { id: 'berry', hex: '#7b61b8', label: 'Berry' },
  { id: 'sky', hex: '#3e84b8', label: 'Sky' },
  { id: 'coral', hex: '#d96b43', label: 'Coral' },
] as const

export const PARTNER_BADGES = [
  '🌻',
  '🍓',
  '🐝',
  '🐮',
  '🌸',
  '🦊',
  '🐱',
  '🐰',
] as const

export const COUPLE_EMOTES = [
  { emoji: '❤️', label: 'Love' },
  { emoji: '🥰', label: 'Cozy' },
  { emoji: '🌱', label: 'Grow' },
  { emoji: '💧', label: 'Water' },
  { emoji: '🐮', label: 'Moo!' },
  { emoji: '🌾', label: 'Harvest' },
  { emoji: '🌙', label: 'Sleepy' },
  { emoji: '✨', label: 'Sparkle' },
] as const

export function sanitizeFarmCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12)
}

export function isValidFarmCode(code: string): boolean {
  return /^[A-Z0-9]{3,12}$/.test(code)
}

export function sanitizePartnerName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 18)
  return cleaned || 'Farmer'
}

export function sanitizeFarmName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 32)
  return cleaned || 'Cozy Farm'
}

export function createPlayerId(): string {
  const rand = Math.random().toString(36).slice(2, 10)
  const time = Date.now().toString(36).slice(-4)
  return `p_${rand}${time}`
}
