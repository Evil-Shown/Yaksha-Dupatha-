// All sound is synthesised, so there are no audio files to load.
let ctx, master, noiseBuffer

export let soundOn = false
try {soundOn=localStorage.getItem('yaksha.effects')==='on'}catch{}
let playing=false
export function mix(active){
  playing=active
  if(master)master.gain.value=soundOn && playing && !document.hidden ? .38 : 0
}
export function toggleEffects(){
  soundOn=!soundOn
  try{localStorage.setItem('yaksha.effects',soundOn?'on':'off')}catch{}
  if(soundOn)initAudio()
  mix(playing)
}
document.addEventListener('visibilitychange',()=>mix(playing))
window.addEventListener('pagehide',()=>mix(false))
export function initAudio() {
  if(!soundOn)return
  if (ctx) return ctx.resume()
  ctx = new AudioContext()
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination)
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
}

export function tone(freq, dur = 0.3, vol = 0.08, type = 'triangle', slide = 1, delay = 0) {
  if (!ctx || !soundOn || !playing || document.hidden) return
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02)
}

export function burst(freq, dur, vol, q = 1, slide = 1, delay = 0) {
  if (!ctx || !soundOn || !playing || document.hidden) return
  const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noiseBuffer; f.type = 'bandpass'; f.Q.value = q
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq * slide, t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur)
}

export const sfx = {
  step: () => burst(260 + Math.random() * 160, 0.09, 0.09, 1.2),
  swing: () => burst(700, 0.22, 0.22, 2.5, 3.5),
  hit: () => { burst(1600, 0.12, 0.3, 0.8, 0.3); tone(120, 0.18, 0.25, 'square', 0.4) },
  block: () => { tone(900, 0.2, 0.12, 'square', 0.7); tone(1340, 0.25, 0.08, 'sine') },
  hurt: () => tone(170, 0.3, 0.2, 'sawtooth', 0.5),
  roll: () => burst(300, 0.35, 0.18, 0.7, 2),
  die: () => { burst(500, 0.6, 0.22, 3, 0.2); tone(90, 0.6, 0.15, 'sawtooth', 0.3) },
  knock: () => [0, 0.55, 1.1].forEach(d => { tone(90, 0.25, 0.4, 'sine', 0.5, d); burst(200, 0.15, 0.25, 2, 1, d) }),
  done: () => [392, 523, 659].forEach((f, i) => tone(f, 0.7, 0.07, 'sine', 1, i * 0.11)),

  cast: () => tone(220, 0.5, 0.12, 'sine', 3),
  roar: () => { tone(70, 1.6, 0.3, 'sawtooth', 0.6); burst(180, 1.6, 0.3, 1, 0.5) },
}

