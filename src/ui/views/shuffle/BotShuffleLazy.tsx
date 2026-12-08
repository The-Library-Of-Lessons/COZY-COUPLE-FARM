import React, { useEffect, useMemo, useRef, useState } from 'react'
import { ThemeProvider } from '@mui/material/styles'
import Button from '@mui/material/Button'
import {
  deserializeMatch,
  lightTheme,
  Match,
  MatchState,
  serializeMatch,
  starterDeck,
} from '@jeremyckahn/farmhand-shuffle'
import shufflePkg from '@jeremyckahn/farmhand-shuffle/package.json'
import { FARMHAND_SHUFFLE_BOT_PLAYER_ID } from '../../../farmhand/constants.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'

const SHUFFLE_LIB_VERSION = shufflePkg.version
const CHECKPOINT_STATES = [
  MatchState.WAITING_FOR_PLAYER_SETUP_ACTION,
  MatchState.WAITING_FOR_PLAYER_TURN_ACTION,
] as const

type CheckpointMatchState = (typeof CHECKPOINT_STATES)[number]

export const BotShuffleLazy: React.FC = () => {
  const { state, dispatch } = useFarm()
  const [wagerInput, setWagerInput] = useState(0)
  const [matchPhase, setMatchPhase] = useState<'wager' | 'playing'>(
    state?.farmhandShuffle.isMatchInProgress ? 'playing' : 'wager'
  )
  const activeWagerRef = useRef(state?.farmhandShuffle.wager ?? 0)
  if (state?.farmhandShuffle.isMatchInProgress) {
    activeWagerRef.current = state.farmhandShuffle.wager
  }

  const userPlayerId = state?.playerId || 'shared-farm'

  const playerSeeds = useMemo(
    () => [
      { id: userPlayerId, deck: starterDeck() },
      { id: FARMHAND_SHUFFLE_BOT_PLAYER_ID, deck: starterDeck() },
    ],
    [userPlayerId]
  )

  const initialMatch = useMemo(():
    | { matchState: CheckpointMatchState; match: any; botState: any }
    | 'error'
    | undefined => {
    const serialized = state?.farmhandShuffle.serializedMatch
    if (!serialized) return undefined
    if (serialized.libraryVersion !== SHUFFLE_LIB_VERSION) return 'error'
    const ms = serialized.matchState
    if (
      ms !== MatchState.WAITING_FOR_PLAYER_SETUP_ACTION &&
      ms !== MatchState.WAITING_FOR_PLAYER_TURN_ACTION
    ) {
      return 'error'
    }
    try {
      return {
        matchState: ms,
        match: deserializeMatch(serialized.match),
        botState: serialized.botState,
      }
    } catch {
      return 'error'
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchPhase])

  useEffect(() => {
    if (initialMatch === 'error') {
      void dispatch({ type: 'SHUFFLE_REFUND_UNRESUMABLE' })
      setMatchPhase('wager')
    }
  }, [initialMatch, dispatch])

  if (!state) return null

  if (matchPhase === 'wager') {
    return (
      <div className="wood-card" style={{ maxWidth: 420, display: 'grid', gap: 10 }}>
        <div style={{ fontWeight: 800 }}>🤖 Classic Farmhand Shuffle vs Bot</div>
        <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
          Wager shared farm funds (win double!) or play for free ($0).
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input
            type="number"
            min={0}
            max={Math.floor(state.money)}
            step={10}
            className="input-cozy"
            style={{ maxWidth: 140 }}
            value={wagerInput}
            onChange={e =>
              setWagerInput(
                Math.max(0, Math.min(state.money, Number(e.target.value) || 0))
              )
            }
          />
          <button
            type="button"
            className="btn-cozy btn-primary"
            onClick={() => {
              void dispatch({ type: 'SHUFFLE_PLACE_WAGER', wager: wagerInput })
              setMatchPhase('playing')
            }}
          >
            Start Match ({moneyString(wagerInput)})
          </button>
        </div>
      </div>
    )
  }

  return (
    <ThemeProvider theme={lightTheme}>
      <div style={{ minHeight: 520, borderRadius: 12, overflow: 'hidden' }}>
        <Match
          playerSeeds={playerSeeds}
          userPlayerId={userPlayerId}
          initialMatch={initialMatch === 'error' ? undefined : initialMatch}
          useGenericPlayerLabels
          hideScrollbar
          hideDefaultGameOverActions
          onMatchEnd={winnerId => {
            void dispatch({
              type: 'SHUFFLE_SETTLE_MATCH',
              winnerId,
              userPlayerId,
            })
          }}
          onCheckpoint={({ matchState, match, botState }) => {
            void dispatch({
              type: 'SHUFFLE_SAVE_CHECKPOINT',
              serializedMatch: {
                libraryVersion: SHUFFLE_LIB_VERSION,
                matchState,
                match: serializeMatch(match),
                botState,
                userPlayerId,
                opponentPlayerId: FARMHAND_SHUFFLE_BOT_PLAYER_ID,
              },
            })
          }}
          renderGameOverContent={winnerId => {
            const w = activeWagerRef.current
            const isWin = winnerId === userPlayerId
            return (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <p>
                  {w === 0
                    ? 'Match complete!'
                    : winnerId === null
                      ? `Draw — ${moneyString(w)} refunded.`
                      : isWin
                        ? `You won ${moneyString(w * 2)}!`
                        : `You lost ${moneyString(w)}.`}
                </p>
                <Button
                  variant="contained"
                  onClick={() => {
                    setWagerInput(0)
                    setMatchPhase('wager')
                  }}
                >
                  Back to Wager
                </Button>
              </div>
            )
          }}
        />
      </div>
    </ThemeProvider>
  )
}
