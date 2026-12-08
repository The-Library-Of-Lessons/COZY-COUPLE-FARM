import React, { useState } from 'react'
import { WoodPanel } from '../../components/WoodPanel.js'
import { CowMarketTab } from './CowMarketTab.js'
import { MarketTab } from './MarketTab.js'
import { UpgradesTab } from './UpgradesTab.js'

type ShopTab = 'market' | 'upgrades' | 'cows'

export const ShopView: React.FC = () => {
  const [tab, setTab] = useState<ShopTab>('market')

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title="🛒 Village Market"
        subtitle="Daily fluctuating prices • Seasonal bonuses apply when selling harvests"
        actions={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn-cozy ${tab === 'market' ? 'btn-primary' : ''}`}
              onClick={() => setTab('market')}
            >
              🌱 Seeds &amp; Goods
            </button>
            <button
              type="button"
              className={`btn-cozy ${tab === 'upgrades' ? 'btn-primary' : ''}`}
              onClick={() => setTab('upgrades')}
            >
              🏗️ Expansions
            </button>
            <button
              type="button"
              className={`btn-cozy ${tab === 'cows' ? 'btn-primary' : ''}`}
              onClick={() => setTab('cows')}
            >
              🐮 Cow Market
            </button>
          </div>
        }
      >
        {tab === 'market' && <MarketTab />}
        {tab === 'upgrades' && <UpgradesTab />}
        {tab === 'cows' && <CowMarketTab />}
      </WoodPanel>
    </div>
  )
}
