// 浏览器预览入口
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as CANNON from 'cannon-es'
import { createGame } from './core.js'
import { play, startBgm, toggleMute } from './audio-web.js'

// 把模型缩放到目标尺寸并居中（真实模型接入用）
function normalizeModel (root, targetSize) {
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const s = targetSize / Math.max(size.x, size.y, size.z)
  root.scale.setScalar(s)
  const box2 = new THREE.Box3().setFromObject(root)
  const center = box2.getCenter(new THREE.Vector3())
  root.position.sub(center)
  const wrap = new THREE.Group()
  wrap.add(root)
  return wrap
}

// 页面里内嵌的演示 GLB（base64），有则解析为模型覆盖
async function loadDemoModels () {
  const overrides = {}
  const b64 = window.__DEMO_GLB
  if (!b64) return overrides
  try {
    const bin = atob(b64)
    const buf = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
    const gltf = await new Promise((resolve, reject) => {
      new GLTFLoader().parse(buf.buffer, '', resolve, reject)
    })
    overrides.meatball = normalizeModel(gltf.scene, 1.0)
  } catch (e) { console.warn('demo model load failed', e) }
  return overrides
}

const canvas = document.getElementById('game')
const W = Math.min(400, window.innerWidth - 50)
const H = Math.min(Math.floor(window.innerHeight - 130), Math.floor(W * 1.85))
const DPR = Math.min(2, window.devicePixelRatio || 1)
canvas.style.width = W + 'px'
canvas.style.height = H + 'px'

loadDemoModels().then(modelOverrides => {
  const game = createGame({
    THREE,
    CANNON,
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
    modelOverrides
  })

  canvas.addEventListener('pointerdown', e => {
    const rect = canvas.getBoundingClientRect()
    game.onTap(e.clientX - rect.left, e.clientY - rect.top)
  })

  const muteBtn = document.getElementById('mute')
  muteBtn.addEventListener('click', () => {
    muteBtn.textContent = toggleMute() ? '🔇 声音关' : '🔊 声音开'
  })

  function loop (t) {
    game.frame(t)
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
})
