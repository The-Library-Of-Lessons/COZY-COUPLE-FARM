import React from 'react'

interface WoodPanelProps {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  children: React.ReactNode
}

export const WoodPanel: React.FC<WoodPanelProps> = ({
  title,
  subtitle,
  actions,
  className = '',
  children,
}) => (
  <section className={`wood-panel ${className}`} style={{ padding: 14 }}>
    {(title || actions) && (
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 10,
          flexWrap: 'wrap',
        }}
      >
        <div>
          {title && (
            <h2
              className="font-pixel"
              style={{ margin: 0, fontSize: '1.35rem', lineHeight: 1.1 }}
            >
              {title}
            </h2>
          )}
          {subtitle && (
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-soft)' }}>
              {subtitle}
            </div>
          )}
        </div>
        {actions && <div style={{ display: 'flex', gap: 6 }}>{actions}</div>}
      </header>
    )}
    {children}
  </section>
)
