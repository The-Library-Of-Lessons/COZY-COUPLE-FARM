import React from 'react'
import { items as itemImages, pixel } from '../../farmhand/img/index.js'

interface PixelSpriteProps {
  src?: string | null
  itemId?: string
  alt?: string
  size?: number
  className?: string
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  src,
  itemId,
  alt = '',
  size = 36,
  className = '',
}) => {
  const resolved =
    src || (itemId ? itemImages[itemId] : undefined) || pixel

  return (
    <img
      src={resolved}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      className={`pixel-sprite ${className}`}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
  )
}
