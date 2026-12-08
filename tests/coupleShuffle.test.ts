import { describe, expect, test } from 'vitest'
import {
  applyCoupleShuffleAction,
  CoupleShuffleMatch,
  maskShuffleForPlayer,
  SHUFFLE_CARDS,
} from '../src/core/coupleShuffle.js'

describe('coupleShuffle 1v1 engine', () => {
  test('runs lobby -> setup -> turns -> rain/harvest -> masks opponent hand', () => {
    const now = 1_700_000_000_000
    let match: CoupleShuffleMatch | null = applyCoupleShuffleAction(
      null,
      {
        type: 'CREATE_LOBBY',
        playerId: 'p_one',
        name: 'Adrian',
        color: '#4f8a5b',
        wager: 10,
      },
      now
    )
    expect(match?.status).toBe('lobby')

    match = applyCoupleShuffleAction(
      match,
      {
        type: 'JOIN_LOBBY',
        playerId: 'p_two',
        name: 'Mia',
        color: '#d95b76',
      },
      now + 10
    )
    expect(match?.status).toBe('setup')

    const p1CropIdx = match!.players.p_one.hand.findIndex(
      cid => SHUFFLE_CARDS[cid]?.kind === 'crop'
    )
    const p2CropIdx = match!.players.p_two.hand.findIndex(
      cid => SHUFFLE_CARDS[cid]?.kind === 'crop'
    )
    expect(p1CropIdx).toBeGreaterThanOrEqual(0)
    expect(p2CropIdx).toBeGreaterThanOrEqual(0)

    match = applyCoupleShuffleAction(
      match,
      { type: 'SETUP_PLANT', playerId: 'p_one', handIndex: p1CropIdx, slotIndex: 0 },
      now + 20
    )
    match = applyCoupleShuffleAction(
      match,
      { type: 'SETUP_PLANT', playerId: 'p_two', handIndex: p2CropIdx, slotIndex: 0 },
      now + 30
    )

    expect(match?.status).toBe('playing')
    expect(match?.currentPlayerId).toBe('p_one')

    const maskedForP1 = maskShuffleForPlayer(match!, 'p_one')
    expect(maskedForP1.players.p_two.hand.every(c => c === 'hidden')).toBe(true)
    expect(maskedForP1.players.p_one.hand.some(c => c !== 'hidden')).toBe(true)

    match = applyCoupleShuffleAction(
      match,
      { type: 'END_TURN', playerId: 'p_one' },
      now + 40
    )
    expect(match?.currentPlayerId).toBe('p_two')
    expect(match?.players.p_two.money).toBe(95)

    match = applyCoupleShuffleAction(
      match,
      { type: 'FORFEIT', playerId: 'p_two' },
      now + 50
    )
    expect(match?.status).toBe('finished')
    expect(match?.winnerId).toBe('p_one')
  })
})
