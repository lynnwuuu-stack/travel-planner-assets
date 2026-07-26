// 微信小游戏入口（three-platformize 适配）
import * as THREE from 'three-platformize'
import { WechatGamePlatform } from 'three-platformize/src/WechatGamePlatform'
import * as CANNON from 'cannon-es'
import { createGame } from './core.js'

const canvas = wx.createCanvas()
const platform = new WechatGamePlatform(canvas)
THREE.PLATFORM.set(platform)

const info = wx.getSystemInfoSync()
const W = info.windowWidth
const H = info.windowHeight
const DPR = Math.min(2, info.pixelRatio || 2)
canvas.width = W * DPR
canvas.height = H * DPR

// ---- 音频（audio/ 下的原创合成 wav）----
let sound = null
function initSound () {
  if (sound) return
  sound = {}
  try {
    ;['click', 'match', 'win', 'lose'].forEach(n => {
      const a = wx.createInnerAudioContext()
      a.src = 'audio/' + n + '.wav'
      sound[n] = a
    })
    const bgm = wx.createInnerAudioContext()
    bgm.src = 'audio/bgm.wav'
    bgm.loop = true
    bgm.volume = 0.6
    sound.bgm = bgm
  } catch (e) { sound = {} }
}
function play (n) {
  const a = sound && sound[n]
  if (!a) return
  try { a.stop(); a.play() } catch (e) {}
}
let bgmOn = false
function startBgm () {
  initSound()
  if (bgmOn || !sound.bgm) return
  try { sound.bgm.play(); bgmOn = true } catch (e) {}
}

const game = createGame({
  THREE,
  CANNON,
  canvas,
  W,
  H,
  DPR,
  makeCanvas: (w, h) => {
    const c = wx.createCanvas()
    c.width = w
    c.height = h
    return c
  },
  play,
  startBgm
})

wx.onTouchStart(e => {
  const t = e.touches[0]
  game.onTap(t.clientX, t.clientY)
})

function loop (t) {
  game.frame(t)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
