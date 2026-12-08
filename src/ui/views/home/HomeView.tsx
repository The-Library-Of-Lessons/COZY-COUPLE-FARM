import React from 'react'
import { LoanPanel } from './LoanPanel.js'
import { LogPanel } from './LogPanel.js'
import { OverviewPanel } from './OverviewPanel.js'
import { SettingsPanel } from './SettingsPanel.js'
import { StatsPanel } from './StatsPanel.js'

export const HomeView: React.FC = () => (
  <div style={{ display: 'grid', gap: 14, maxWidth: 960, margin: '0 auto' }}>
    <OverviewPanel />
    <LoanPanel />
    <StatsPanel />
    <LogPanel />
    <SettingsPanel />
  </div>
)
