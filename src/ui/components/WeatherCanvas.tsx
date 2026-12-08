import React, { useEffect, useRef } from 'react'
import { SeasonVisualMeta } from '../../core/seasonTheme.js'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  phase: number
}

export const WeatherCanvas: React.FC<{ meta: SeasonVisualMeta }> = ({
  meta,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const onResize = () => {
      if (!canvas) return
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
    }
    window.addEventListener('resize', onResize)

    const isRaining = meta.weather === 'rain' || meta.weather === 'storm'
    const count = isRaining ? 56 : 22
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: isRaining ? -1.4 : (Math.random() - 0.5) * 0.7,
      vy: isRaining ? 7 + Math.random() * 4 : 0.45 + Math.random() * 0.75,
      size: isRaining ? 12 + Math.random() * 6 : 3 + Math.random() * 4,
      alpha: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }))

    let flashAlpha = 0

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)

      if (meta.weather === 'storm' && Math.random() < 0.0025) {
        flashAlpha = 0.28
      }
      if (flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(255, 250, 230, ${flashAlpha})`
        ctx.fillRect(0, 0, w, h)
        flashAlpha *= 0.86
      }

      for (const p of particles) {
        p.x += p.vx + (isRaining ? 0 : Math.sin(t * 0.001 + p.phase) * 0.35)
        p.y += p.vy

        if (p.y > h + 20) {
          p.y = -15
          p.x = Math.random() * w
        }
        if (p.x < -20) p.x = w + 15
        if (p.x > w + 20) p.x = -15

        ctx.save()
        ctx.globalAlpha = p.alpha
        if (isRaining) {
          ctx.strokeStyle =
            meta.weather === 'storm' ? '#7aa4c9' : '#8ebde2'
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x - 3, p.y + p.size)
          ctx.stroke()
        } else if (meta.particleKind === 'petals') {
          ctx.fillStyle = '#f7a8b8'
          ctx.beginPath()
          ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, t * 0.001 + p.phase, 0, Math.PI * 2)
          ctx.fill()
        } else if (meta.particleKind === 'fireflies') {
          ctx.fillStyle = '#ffe066'
          ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 0.002 + p.phase))
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2)
          ctx.fill()
        } else if (meta.particleKind === 'leaves') {
          ctx.fillStyle = p.phase > 3 ? '#d97b38' : '#d4a338'
          ctx.fillRect(p.x, p.y, p.size, p.size * 0.7)
        } else {
          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
    }
  }, [meta.particleKind, meta.weather])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 15,
      }}
    />
  )
}
