import React from 'react'
import { itemsMap } from '../../../farmhand/data/maps.js'
import { integerString } from '../../../farmhand/utils/integerString.js'
import { moneyString } from '../../../farmhand/utils/moneyString.js'
import { useFarm } from '../../../state/FarmProvider.js'
import { WoodPanel } from '../../components/WoodPanel.js'

export const StatsPanel: React.FC = () => {
  const { state } = useFarm()
  if (!state) return null

  const totalCropsHarvested = Object.values(state.cropsHarvested).reduce<number>(
    (sum, n) => sum + (n ?? 0),
    0
  )
  const totalItemsSold = Object.values(state.itemsSold).reduce<number>(
    (sum, n) => sum + (n ?? 0),
    0
  )
  const topSold = Object.entries(state.itemsSold)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  return (
    <WoodPanel title="📊 Farm Statistics">
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
          marginBottom: 10,
        }}
      >
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Crops Harvested</div>
          <strong>{integerString(totalCropsHarvested)}</strong>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Items Sold</div>
          <strong>{integerString(totalItemsSold)}</strong>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Best Day Profit</div>
          <strong>{moneyString(state.recordSingleDayProfit)}</strong>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>7-Day Avg Profit</div>
          <strong>{moneyString(state.record7dayProfitAverage)}</strong>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Trees Chopped</div>
          <strong>{integerString(state.treesChopped)}</strong>
        </div>
        <div className="wood-card">
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-soft)' }}>Shuffle Wins</div>
          <strong>
            {state.farmhandShuffle.totalWins} / {state.farmhandShuffle.totalMatchesPlayed}
          </strong>
        </div>
      </div>

      {topSold.length > 0 && (
        <div style={{ fontSize: '0.84rem', color: 'var(--ink-soft)' }}>
          <strong>Top Sellers:</strong>{' '}
          {topSold
            .map(([id, qty]) => `${itemsMap[id]?.name ?? id} (${qty})`)
            .join(' • ')}
        </div>
      )}
    </WoodPanel>
  )
}
