// 浏览器版音频：WebAudio 现场合成（与微信版 wav 同一乐谱）
const NOTE = { C3: 130.81, F3: 174.61, G3: 196, A3: 220, C4: 261.63, E4: 329.63, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 }

let AC = null, master = null, muted = false
const buffers = {}
let bgmStarted = false

function oscV (type, ph) {
  if (type === 'sine') return Math.sin(2 * Math.PI * ph)
  if (type === 'tri') { const p = ph % 1; return 4 * Math.abs(p - 0.5) - 1 }
  return (ph % 1) < 0.5 ? 1 : -1
}
function addNote (data, sr, t0, dur, f0, vol, type, f1) {
  const start = Math.floor(t0 * sr), len = Math.floor(dur * sr)
  let ph = 0
  for (let i = 0; i < len; i++) {
    const t = i / len
    ph += (f1 ? f0 + (f1 - f0) * t : f0) / sr
    const env = Math.min(1, t / 0.06) * Math.pow(1 - t, 1.5)
    const idx = start + i
    if (idx < data.length) data[idx] += oscV(type, ph) * vol * env
  }
}
function makeBuf (dur, build) {
  const sr = AC.sampleRate
  const b = AC.createBuffer(1, Math.ceil(dur * sr), sr)
  build(b.getChannelData(0), sr)
  return b
}
export function initAudio () {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return }
  AC = new (window.AudioContext || window.webkitAudioContext)()
  master = AC.createGain()
  master.gain.value = muted ? 0 : 0.8
  master.connect(AC.destination)
  const N = NOTE
  buffers.click = makeBuf(0.12, (d, sr) => addNote(d, sr, 0, 0.09, 660, 0.5, 'sine', 990))
  buffers.match = makeBuf(0.4, (d, sr) => {
    addNote(d, sr, 0, 0.1, N.E5, 0.42, 'sine')
    addNote(d, sr, 0.09, 0.1, N.G5, 0.42, 'sine')
    addNote(d, sr, 0.18, 0.16, N.C6, 0.45, 'sine')
  })
  buffers.win = makeBuf(0.75, (d, sr) => {
    addNote(d, sr, 0, 0.12, N.C5, 0.35, 'tri')
    addNote(d, sr, 0.11, 0.12, N.E5, 0.35, 'tri')
    addNote(d, sr, 0.22, 0.12, N.G5, 0.35, 'tri')
    addNote(d, sr, 0.33, 0.35, N.C6, 0.4, 'tri')
    addNote(d, sr, 0.33, 0.35, N.E5, 0.18, 'sine')
  })
  buffers.plop = makeBuf(0.18, (d, sr) => {
    addNote(d, sr, 0, 0.13, 300, 0.45, 'sine', 85)
    addNote(d, sr, 0.02, 0.08, 900, 0.12, 'sine', 300)
  })
  buffers.lose = makeBuf(0.6, (d, sr) => {
    addNote(d, sr, 0, 0.2, N.E4, 0.35, 'tri')
    addNote(d, sr, 0.2, 0.32, N.C4, 0.35, 'tri', N.C4 * 0.92)
  })
  const step = 0.225
  buffers.bgm = makeBuf(64 * step, (d, sr) => {
    const mel = [
      N.C5, N.E5, N.G5, N.E5, N.A5, N.G5, N.E5, N.D5, N.C5, N.E5, N.G5, N.A5, N.G5, 0, N.E5, 0,
      N.A5, N.C6, N.A5, N.G5, N.E5, N.G5, N.E5, N.D5, N.C5, N.D5, N.E5, N.D5, N.C5, 0, 0, 0,
      N.G5, N.E5, N.D5, N.C5, N.D5, N.E5, N.G5, N.A5, N.G5, N.E5, N.D5, N.C5, N.D5, 0, N.E5, 0,
      N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.A5, N.G5, N.E5, N.D5, N.C5, N.D5, N.C5, 0, 0, 0
    ]
    mel.forEach((f, i) => { if (f) addNote(d, sr, i * step, step * 1.05, f, 0.16, 'tri') })
    const bass = [N.C3, N.C3, N.F3, N.C3, N.A3, N.F3, N.G3, N.C3, N.F3, N.F3, N.G3, N.G3, N.A3, N.F3, N.G3, N.C3]
    bass.forEach((f, i) => addNote(d, sr, i * 4 * step, 4 * step * 0.9, f, 0.14, 'sine'))
    for (let i = 0; i < 64; i += 2) addNote(d, sr, (i + 1) * step, 0.03, 2200, 0.03, 'square')
  })
}
export function play (n) {
  if (!AC || !buffers[n]) return
  const s = AC.createBufferSource()
  s.buffer = buffers[n]
  s.connect(master)
  s.start()
}
export function startBgm () {
  initAudio()
  if (bgmStarted || !buffers.bgm) return
  bgmStarted = true
  const s = AC.createBufferSource()
  s.buffer = buffers.bgm
  s.loop = true
  const g = AC.createGain()
  g.gain.value = 0.55
  s.connect(g)
  g.connect(master)
  s.start()
}
export function toggleMute () {
  muted = !muted
  if (master) master.gain.value = muted ? 0 : 0.8
  return muted
}
export function setMute (m) {
  muted = m
  if (master) master.gain.value = muted ? 0 : 0.8
}
