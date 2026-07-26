// 浏览器预览入口（捞鱼趣 v8）
import { createGame } from './fishcore.js'
import { play, startBgm, setMute } from './audio-web.js'

const canvas = document.getElementById('game')
const W = Math.min(400, window.innerWidth - 50)
const H = Math.min(Math.floor(window.innerHeight - 130), Math.floor(W * 1.85))
const DPR = Math.min(2, window.devicePixelRatio || 1)
canvas.width = W * DPR
canvas.height = H * DPR
canvas.style.width = W + 'px'
canvas.style.height = H + 'px'

const game = createGame({
  canvas,
  W,
  H,
  DPR,
  makeCanvas: (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  },
  play,
  startBgm,
  setMute,
  storage: {
    get: k => Number(localStorage.getItem('lyq_' + k)) || 0,
    set: (k, v) => localStorage.setItem('lyq_' + k, v)
  }
})
window.__game = game

canvas.addEventListener('pointerdown', e => {
  const rect = canvas.getBoundingClientRect()
  game.onTap(e.clientX - rect.left, e.clientY - rect.top)
})

const muteBtn = document.getElementById('mute')
const muteLabel = m => (m ? '🔇 声音关' : '🔊 声音开')
muteBtn.textContent = muteLabel(game.isMuted())
muteBtn.addEventListener('click', () => {
  muteBtn.textContent = muteLabel(game.toggleMuted())
})

function loop (t) {
  game.frame(t)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
