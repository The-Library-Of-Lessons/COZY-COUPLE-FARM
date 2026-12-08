import React, { Suspense, useState } from 'react'
import { WoodPanel } from '../../components/WoodPanel.js'
import { CoupleShuffleTable } from './CoupleShuffleTable.js'

const BotShuffleLazy = React.lazy(() =>
  import('./BotShuffleLazy.js').then(m => ({ default: m.BotShuffleLazy }))
)

export const ShuffleView: React.FC = () => {
  const [mode, setMode] = useState<'couple' | 'bot'>('couple')

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title="🃏 Farmhand Shuffle"
        subtitle="Play live 1v1 against your partner or challenge the classic AI Bot"
        actions={
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`btn-cozy ${mode === 'couple' ? 'btn-love' : ''}`}
              onClick={() => setMode('couple')}
            >
              💕 1v1 Couple
            </button>
            <button
              type="button"
              className={`btn-cozy ${mode === 'bot' ? 'btn-primary' : ''}`}
              onClick={() => setMode('bot')}
            >
              🤖 Classic vs Bot
            </button>
          </div>
        }
      >
        {mode === 'couple' ? (
          <CoupleShuffleTable />
        ) : (
          <Suspense
            fallback={
              <div className="wood-card">Loading Farmhand Shuffle Bot table...</div>
            }
          >
            <BotShuffleLazy />
          </Suspense>
        )}
      </WoodPanel>
    </div>
  )
}
