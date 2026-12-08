const MUTED_KEY = 'cozy_farmhand_muted_v1'

let ctx: AudioContext | null = null
let muted =
  typeof localStorage !== 'undefined' &&
  localStorage.getItem(MUTED_KEY) === 'true'
let rainWanted = false
let rainNodes: {
  src: AudioBufferSourceNode
  filter: BiquadFilterNode
  gain: GainNode
} | null = null

function syncRainNode(): void {
  const shouldPlay = Boolean(rainWanted && !muted && ctx && ctx.state === 'running')
  if (shouldPlay && !rainNodes && ctx) {
    const sampleRate = ctx.sampleRate || 44100
    const len = sampleRate * 2
    const buf = ctx.createBuffer(1, len, sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 640

    const gain = ctx.createGain()
    gain.gain.value = 0.022

    src.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    src.start()
    rainNodes = { src, filter, gain }
  } else if (!shouldPlay && rainNodes) {
    try {
      rainNodes.src.stop()
      rainNodes.src.disconnect()
      rainNodes.filter.disconnect()
      rainNodes.gain.disconnect()
    } catch {
      // Ignore cleanup errors
    }
    rainNodes = null
  }
}

export function isAudioMuted(): boolean {
  return muted
}

export function toggleAudioMute(): boolean {
  muted = !muted
  try {
    localStorage.setItem(MUTED_KEY, muted ? 'true' : 'false')
  } catch {
    // Ignore storage errors
  }
  syncRainNode()
  return muted
}

export function unlockAudio(): void {
  if (typeof window === 'undefined') return
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (AC) ctx = new AC()
  }
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().then(syncRainNode).catch(() => {})
  } else {
    syncRainNode()
  }
}

export function setRainAmbience(active: boolean): void {
  rainWanted = active
  syncRainNode()
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = 'sine',
  vol = 0.1,
  slideTo?: number
): void {
  if (muted) return
  unlockAudio()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, now)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur)
  gain.gain.setValueAtTime(vol, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + dur)
}

export const SoundFX = {
  click: () => tone(520, 0.05, 'sine', 0.06, 620),
  plant: () => tone(420, 0.09, 'sine', 0.1, 610),
  water: () => {
    tone(520, 0.09, 'sine', 0.08, 760)
    setTimeout(() => tone(680, 0.1, 'sine', 0.07, 920), 55)
  },
  harvest: () => {
    tone(523, 0.09, 'triangle', 0.11)
    setTimeout(() => tone(659, 0.09, 'triangle', 0.11), 65)
    setTimeout(() => tone(784, 0.13, 'triangle', 0.12), 130)
  },
  coin: () => {
    tone(988, 0.07, 'sine', 0.09)
    setTimeout(() => tone(1319, 0.14, 'sine', 0.1), 70)
  },
  hug: () => {
    tone(587, 0.12, 'sine', 0.1, 880)
    setTimeout(() => tone(784, 0.18, 'sine', 0.1, 1046), 95)
  },
  moo: () => tone(165, 0.28, 'sawtooth', 0.06, 130),
  chop: () => tone(180, 0.11, 'triangle', 0.13, 92),
  mine: () => tone(310, 0.1, 'square', 0.06, 190),
  craft: () => {
    tone(440, 0.08, 'triangle', 0.1)
    setTimeout(() => tone(554, 0.1, 'triangle', 0.1), 70)
    setTimeout(() => tone(659, 0.14, 'triangle', 0.1), 140)
  },
  emote: () => tone(660, 0.11, 'sine', 0.08, 990),
  cardPlay: () => tone(480, 0.07, 'triangle', 0.08, 600),
  sleep: () => {
    tone(523, 0.18, 'sine', 0.08)
    setTimeout(() => tone(392, 0.26, 'sine', 0.07), 150)
  },
  levelUp: () => {
    ;[523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 85)
    })
  },
}
