import React from 'react'
import achievements from '../../farmhand/data/achievements.js'
import { useFarm } from '../../state/FarmProvider.js'
import { WoodPanel } from '../components/WoodPanel.js'

export const AchievementsView: React.FC = () => {
  const { state } = useFarm()
  if (!state) return null

  const doneCount = achievements.filter(
    a => state.completedAchievements[a.id]
  ).length

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 960, margin: '0 auto' }}>
      <WoodPanel
        title={`🏆 Shared Achievements (${doneCount}/${achievements.length})`}
        subtitle="Permanent milestones & rewards unlocked together"
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 10,
          }}
        >
          {achievements.map(ach => {
            const done = Boolean(state.completedAchievements[ach.id])
            const progress = !done ? ach.getProgress?.(state) : undefined
            return (
              <div
                key={ach.id}
                className="wood-card"
                style={{
                  opacity: done ? 1 : 0.78,
                  borderColor: done ? 'var(--accent-gold)' : 'var(--wood-mid)',
                }}
              >
                <div style={{ fontWeight: 800 }}>
                  {done ? '🌟' : '🔒'} {ach.name}
                </div>
                <div style={{ fontSize: '0.82rem', margin: '4px 0' }}>
                  {ach.description}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                  Reward: {ach.rewardDescription}
                </div>
                {progress && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', marginTop: 4 }}>
                    Progress: {Math.floor(progress.currentValue)} / {progress.goal}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </WoodPanel>
    </div>
  )
}
