export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void
  }
  const doc = document as Document & { webkitFullscreenEnabled?: boolean }
  return Boolean(
    (document.fullscreenEnabled || doc.webkitFullscreenEnabled) &&
      (el.requestFullscreen || el.webkitRequestFullscreen)
  )
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false
  const doc = document as Document & { webkitFullscreenElement?: Element | null }
  return Boolean(document.fullscreenElement || doc.webkitFullscreenElement)
}

export function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return Boolean(
    nav.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches
  )
}

export async function toggleFullscreen(
  onIosFallback?: () => void
): Promise<boolean> {
  if (typeof document === 'undefined') return false
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void
  }
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void
  }

  if (isFullscreenActive()) {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen()
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen()
      }
    } catch {
      // Ignore browser exit errors
    }
    return false
  }

  if (isFullscreenSupported()) {
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen({ navigationUI: 'hide' })
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen()
      }
      return true
    } catch {
      // Ignore rejected fullscreen request
    }
  }

  if (isIosSafari() && !isStandaloneMode() && onIosFallback) {
    onIosFallback()
  }
  return false
}
