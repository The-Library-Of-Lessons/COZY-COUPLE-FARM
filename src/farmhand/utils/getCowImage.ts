import { animals, pixel } from '../img/index.js'
import { cowColors } from '../enums.js'
import { COW_COLORS_HEX_MAP } from '../constants.js'
import { convertStringToInteger } from './convertStringToInteger.js'

const cachedCowImages: Record<string, string> = {}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return {
    r: match ? parseInt(match[1], 16) : 255,
    g: match ? parseInt(match[2], 16) : 255,
    b: match ? parseInt(match[3], 16) : 255,
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = err => reject(err)
    img.src = src
  })
}

async function colorizeCowTemplate(
  cowTemplate: string,
  color: cowColors,
  isBlinking: boolean
): Promise<string> {
  if (color === cowColors.RAINBOW) {
    return isBlinking ? animals.cow.rainbowBlinking : animals.cow.rainbow
  }

  const cacheKey = `${color}_${isBlinking ? 'b' : 'o'}_${cowTemplate}`
  if (cachedCowImages[cacheKey]) return cachedCowImages[cacheKey]

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return cowTemplate || pixel
  }

  try {
    const img = await loadImage(cowTemplate)
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth || img.width || 32
    canvas.height = img.naturalHeight || img.height || 32
    const ctx = canvas.getContext('2d')
    if (!ctx) return cowTemplate || pixel

    ctx.drawImage(img, 0, 0)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const { data } = imageData
    const rgb = hexToRgb(COW_COLORS_HEX_MAP[color])

    for (let i = 0; i < data.length; i += 4) {
      // Replace template mask #666666 (rgb(102, 102, 102)) with cow coat color
      if (data[i] === 102 && data[i + 1] === 102 && data[i + 2] === 102 && data[i + 3] > 0) {
        data[i] = rgb.r
        data[i + 1] = rgb.g
        data[i + 2] = rgb.b
      }
    }

    ctx.putImageData(imageData, 0, 0)
    const result = canvas.toDataURL('image/png')
    cachedCowImages[cacheKey] = result
    return result
  } catch {
    return cowTemplate || pixel
  }
}

export const getCowImage = async (
  cow: farmhand.cow,
  { isBlinking = false }: { isBlinking?: boolean } = {}
): Promise<string> => {
  const cowIdNumber = convertStringToInteger(cow.id)
  const { variations, blinkingVariations } = animals.cow
  const cowVariations = isBlinking ? blinkingVariations : variations
  const cowTemplate = cowVariations[cowIdNumber % cowVariations.length]

  return colorizeCowTemplate(cowTemplate, cow.color, isBlinking)
}
