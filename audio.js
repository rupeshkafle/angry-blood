// WebAudio synth for Angry Blood, with motion accessibility sync.
let ctx = null
let noiseBuf = null
let lastSoundState = null

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    const len = Math.floor(ctx.sampleRate * 0.5)
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
  }
  return ctx
}

function applyMotionPreference() {
  const b = window.__bloodAudio
  if (!b?.e?.set_motion) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
  try { b.e.set_motion(b.handle, reduce ? 1 : 0) } catch {}
}

function applySoundState(state) {
  if (lastSoundState === state) return
  lastSoundState = state
  const c = ctx
  if (!c) return
  try {
    if (state) {
      if (c.state === 'running') c.suspend().catch(() => {})
    } else if (c.state === 'suspended') {
      c.resume().catch(() => {})
    }
  } catch {}
}

window.addEventListener('pointerdown', () => { applySoundState(window.__bloodAudio?.e?.sound_state?.(window.__bloodAudio.handle)); ensureCtx()?.resume?.().catch?.(() => {}) }, { capture: true })
window.addEventListener('keydown', () => { applySoundState(window.__bloodAudio?.e?.sound_state?.(window.__bloodAudio.handle)); ensureCtx()?.resume?.().catch?.(() => {}) }, { capture: true })
window.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', applyMotionPreference)

function tone(freq, endFreq, dur, type, vol, delay = 0) {
  const c = ensureCtx()
  if (!c || c.state !== 'running') return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(20, freq), t0)
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

function noise(dur, freq, q, vol, delay = 0) {
  const c = ensureCtx()
  if (!c || !noiseBuf || c.state !== 'running') return
  const t0 = c.currentTime + delay
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  const f = c.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = q
  const g = c.createGain()
  g.gain.setValueAtTime(vol, t0)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  src.connect(f).connect(g).connect(c.destination)
  src.start(t0)
  src.stop(t0 + dur + 0.02)
}

function play(mask) {
  if (mask & 1) {
    noise(0.22, 900, 0.7, 0.25)
    tone(260, 90, 0.22, 'sawtooth', 0.16)
    tone(620, 300, 0.08, 'triangle', 0.12)
  }
  if (mask & 2) {
    tone(150, 70, 0.11, 'sine', 0.3)
    noise(0.06, 1200, 1.2, 0.18)
  }
  if (mask & 4) {
    noise(0.16, 700, 0.8, 0.32)
    noise(0.1, 2200, 1.0, 0.20, 0.04)
    tone(180, 60, 0.14, 'square', 0.10)
  }
  if (mask & 8) {
    tone(700, 260, 0.20, 'square', 0.14)
    tone(520, 900, 0.12, 'triangle', 0.10, 0.12)
    noise(0.09, 1500, 1.5, 0.12)
  }
  if (mask & 64) {
    tone(90, 45, 0.16, 'sine', 0.28)
    noise(0.08, 300, 0.6, 0.12)
  }
  if (mask & 16) {
    const notes = [523, 659, 784, 1047]
    for (let i = 0; i < notes.length; i++) {
      tone(notes[i], notes[i], 0.16, 'triangle', 0.18, i * 0.13)
      tone(notes[i] * 0.5, notes[i] * 0.5, 0.16, 'sine', 0.10, i * 0.13)
    }
  }
  if (mask & 32) {
    tone(300, 110, 0.45, 'sawtooth', 0.16)
    tone(220, 80, 0.45, 'square', 0.08, 0.05)
  }
}

setInterval(() => {
  const b = window.__bloodAudio
  if (!b) return
  try {
    const sound = b.e.sound_state ? b.e.sound_state(b.handle) : 0
    applySoundState((sound >>> 0) !== 0)
    const mask = b.e.take_sound(b.handle)
    if (mask) {
      window.__sfxLog = (window.__sfxLog || 0) | (mask >>> 0)
      if ((sound >>> 0) === 0) play(mask >>> 0)
    }
  } catch {}
}, 40)

const ready = setInterval(() => {
  if (window.__bloodAudio?.e) {
    applyMotionPreference()
    clearInterval(ready)
  }
}, 50)
