// =============================================================
// 萌宠叠叠乐（暂定名）— 三消 / 3-Tiles 玩法
// 日系可爱风：全部小动物由代码绘制（原创），无第三方美术素材
// 纯 Canvas + 原生 JS，可直接在微信开发者工具运行
// =============================================================

// ---------- 画布与屏幕适配 ----------
const sys = wx.getSystemInfoSync()
const SW = sys.windowWidth          // 逻辑宽度（CSS 像素）
const SH = sys.windowHeight         // 逻辑高度
const DPR = sys.pixelRatio || 2     // 设备像素比

const canvas = wx.createCanvas()
canvas.width = SW * DPR
canvas.height = SH * DPR
const ctx = canvas.getContext('2d')
ctx.scale(DPR, DPR)

// ---------- 游戏参数 ----------
const TITLE = '萌宠叠叠乐'          // 暂定名，之后随时可改
const TILE = Math.floor(SW / 7)     // 每张牌的边长
const SLOT_COUNT = 7                // 底部槽位数量
const MATCH = 3                     // 三个相同即可消除

// 小动物花色表：日系马卡龙配色（tint=牌底色 line=描边色）
const ANIMALS = [
  { key: 'cat',    name: '小猫', body: '#fff4e0', line: '#d9a066', tint: '#fff3e0' },
  { key: 'dog',    name: '小狗', body: '#e8c39a', line: '#b08a5e', tint: '#f7e8d5' },
  { key: 'rabbit', name: '小兔', body: '#ffffff', line: '#d98ca6', tint: '#ffeef4' },
  { key: 'bear',   name: '小熊', body: '#c99b6f', line: '#96703f', tint: '#f0e2d0' },
  { key: 'frog',   name: '青蛙', body: '#a8d878', line: '#6faa46', tint: '#ebf6dd' },
  { key: 'pig',    name: '小猪', body: '#ffc7cf', line: '#e08a99', tint: '#ffe9ec' },
  { key: 'panda',  name: '熊猫', body: '#ffffff', line: '#5a5a5a', tint: '#f0f0f2' },
  { key: 'chick',  name: '小鸡', body: '#ffe066', line: '#e0a92e', tint: '#fff8d9' }
]

// ---------- 游戏状态 ----------
let tiles = []
let slots = []
let state = 'playing' // playing | win | lose
let restartRect = null

// ---------- 音效（文件由 tools/gen_audio.js 生成，均为原创合成音频） ----------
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
function playS (n) {
  const a = sound && sound[n]
  if (!a) return
  try { a.stop(); a.play() } catch (e) {}
}
let bgmStarted = false
function startBgm () {
  if (bgmStarted || !sound || !sound.bgm) return
  try { sound.bgm.play(); bgmStarted = true } catch (e) {}
}

// ---------- 关卡生成 ----------
function buildLevel () {
  tiles = []
  slots = []
  state = 'playing'

  const kindCount = 6                   // 先用 6 种，之后按关卡递增
  const groupsPerKind = 3               // 每种 3 组 × 3 张 = 9 张
  const pool = []
  for (let k = 0; k < kindCount; k++) {
    for (let g = 0; g < groupsPerKind * MATCH; g++) pool.push(k)
  }
  shuffle(pool)

  const layers = 4
  const boardTop = 130
  const boardH = SH - 270 - boardTop
  let idx = 0
  const perLayer = Math.ceil(pool.length / layers)

  for (let layer = 0; layer < layers; layer++) {
    const cols = 5
    const rows = Math.ceil(perLayer / cols)
    const offset = (layer % 2) * (TILE / 2)
    const gridW = cols * TILE
    const startX = (SW - gridW) / 2 + offset
    const startY = boardTop + layer * (TILE * 0.35)

    for (let r = 0; r < rows && idx < pool.length; r++) {
      for (let c = 0; c < cols && idx < pool.length; c++) {
        const jitterX = (Math.random() - 0.5) * TILE * 0.4
        const jitterY = (Math.random() - 0.5) * TILE * 0.4
        tiles.push({
          id: idx,
          kind: pool[idx],
          x: clamp(startX + c * TILE + jitterX, 8, SW - TILE - 8),
          y: clamp(startY + r * (TILE * 0.9) + jitterY, boardTop, boardTop + boardH),
          layer,
          removed: false,
          inSlot: false
        })
        idx++
      }
    }
  }
}

// ---------- 遮挡判定 ----------
function isCovered (t) {
  const area = TILE * TILE
  for (const o of tiles) {
    if (o === t || o.removed || o.inSlot) continue
    const higher = o.layer > t.layer || (o.layer === t.layer && o.id > t.id)
    if (!higher) continue
    const ix = Math.max(0, Math.min(t.x + TILE, o.x + TILE) - Math.max(t.x, o.x))
    const iy = Math.max(0, Math.min(t.y + TILE, o.y + TILE) - Math.max(t.y, o.y))
    if (ix * iy > area * 0.18) return true
  }
  return false
}

// ---------- 点击一张牌 → 进入槽位 ----------
function pickTile (t) {
  if (slots.length >= SLOT_COUNT) return
  t.inSlot = true
  slots.push(t)
  slots.sort((a, b) => a.kind - b.kind || a.id - b.id)

  const matched = resolveMatches()
  playS(matched ? 'match' : 'click')
  checkEnd()
}

// ---------- 三连消除，返回是否发生了消除 ----------
function resolveMatches () {
  const count = {}
  slots.forEach(s => { count[s.kind] = (count[s.kind] || 0) + 1 })
  let matched = false
  Object.keys(count).forEach(k => {
    if (count[k] >= MATCH) {
      matched = true
      let removeN = Math.floor(count[k] / MATCH) * MATCH
      slots = slots.filter(s => {
        if (s.kind === Number(k) && removeN > 0) {
          s.removed = true
          removeN--
          return false
        }
        return true
      })
    }
  })
  return matched
}

// ---------- 胜负判定 ----------
function checkEnd () {
  if (tiles.every(t => t.removed)) { state = 'win'; playS('win'); return }
  if (slots.length >= SLOT_COUNT) { state = 'lose'; playS('lose') }
}

// ---------- 触摸处理 ----------
wx.onTouchStart(e => {
  initSound()
  startBgm()

  const p = e.touches[0]
  const x = p.clientX
  const y = p.clientY

  if (state !== 'playing') {
    if (restartRect && hit(restartRect, x, y)) buildLevel()
    return
  }

  const candidates = tiles
    .filter(t => !t.removed && !t.inSlot &&
      x >= t.x && x <= t.x + TILE && y >= t.y && y <= t.y + TILE)
    .sort((a, b) => b.layer - a.layer || b.id - a.id)

  for (const t of candidates) {
    if (!isCovered(t)) { pickTile(t); break }
  }
})

// ---------- 背景圆点（固定位置，日系波点） ----------
const dots = []
;(function () {
  for (let i = 0; i < 40; i++) {
    dots.push({
      x: (i * 97) % SW,
      y: (i * 173) % SH,
      r: 6 + (i * 31) % 14
    })
  }
})()

// ---------- 渲染 ----------
function render () {
  // 奶油色渐变背景 + 波点
  const bg = ctx.createLinearGradient(0, 0, 0, SH)
  bg.addColorStop(0, '#fff7ec')
  bg.addColorStop(1, '#ffe9ef')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, SW, SH)
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  for (const d of dots) {
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 标题
  ctx.fillStyle = '#8a6d5c'
  ctx.font = 'bold 27px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(TITLE, SW / 2, 62)
  const left = tiles.filter(t => !t.removed).length
  ctx.font = '15px sans-serif'
  ctx.fillStyle = '#bda394'
  ctx.fillText(`还剩 ${left} 只小可爱`, SW / 2, 96)

  // 牌堆（按层从下到上）
  const ordered = tiles.filter(t => !t.removed && !t.inSlot)
    .sort((a, b) => a.layer - b.layer || a.id - b.id)
  for (const t of ordered) {
    drawTile(t.x, t.y, t.kind, isCovered(t))
  }

  // 底部槽位托盘
  const slotY = SH - 155
  const barW = SLOT_COUNT * TILE
  const barX = (SW - barW) / 2
  ctx.fillStyle = '#ffffff'
  roundRect(barX - 10, slotY - 10, barW + 20, TILE + 20, 16)
  ctx.fill()
  ctx.strokeStyle = '#f0cfae'
  ctx.lineWidth = 3
  roundRect(barX - 10, slotY - 10, barW + 20, TILE + 20, 16)
  ctx.stroke()
  for (let i = 0; i < SLOT_COUNT; i++) {
    ctx.fillStyle = '#fdf0e0'
    roundRect(barX + i * TILE + 3, slotY + 3, TILE - 6, TILE - 6, 10)
    ctx.fill()
  }
  slots.forEach((s, i) => drawTile(barX + i * TILE, slotY, s.kind, false))

  if (state !== 'playing') drawOverlay()
}

// ---------- 单张牌 ----------
function drawTile (x, y, kind, covered) {
  const a = ANIMALS[kind]
  ctx.fillStyle = covered ? '#e3ddd6' : a.tint
  ctx.strokeStyle = covered ? '#bab2a9' : a.line
  ctx.lineWidth = 2
  roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 10)
  ctx.fill()
  ctx.stroke()

  if (covered) ctx.globalAlpha = 0.45
  drawAnimal(kind, x + TILE / 2, y + TILE * 0.56, TILE * 0.30)
  ctx.globalAlpha = 1

  if (covered) {
    ctx.fillStyle = 'rgba(120,110,100,0.28)'
    roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 10)
    ctx.fill()
  }
}

// =============================================================
// 小动物绘制（全部原创，用基本图形拼出日系可爱脸）
// cx, cy = 脸中心；r = 脸半径
// =============================================================
function drawAnimal (kind, cx, cy, r) {
  const a = ANIMALS[kind]
  ctx.lineWidth = Math.max(1.5, r * 0.09)
  ctx.strokeStyle = a.line

  switch (a.key) {
    case 'cat': drawCat(cx, cy, r, a); break
    case 'dog': drawDog(cx, cy, r, a); break
    case 'rabbit': drawRabbit(cx, cy, r, a); break
    case 'bear': drawBear(cx, cy, r, a); break
    case 'frog': drawFrog(cx, cy, r, a); break
    case 'pig': drawPig(cx, cy, r, a); break
    case 'panda': drawPanda(cx, cy, r, a); break
    case 'chick': drawChick(cx, cy, r, a); break
  }
}

// --- 通用五官：豆豆眼 + 腮红 + 小嘴 ---
function faceParts (cx, cy, r, opt) {
  opt = opt || {}
  // 豆豆眼（低位小圆眼是日系可爱的关键）
  if (!opt.noEyes) {
    ctx.fillStyle = '#4a3b32'
    dot(cx - r * 0.38, cy - r * 0.05, r * 0.10)
    dot(cx + r * 0.38, cy - r * 0.05, r * 0.10)
    ctx.fillStyle = '#ffffff'
    dot(cx - r * 0.41, cy - r * 0.09, r * 0.035)
    dot(cx + r * 0.35, cy - r * 0.09, r * 0.035)
  }
  // 腮红
  ctx.fillStyle = 'rgba(255,150,170,0.5)'
  dot(cx - r * 0.58, cy + r * 0.25, r * 0.16)
  dot(cx + r * 0.58, cy + r * 0.25, r * 0.16)
  // 小嘴（ω 形或微笑弧）
  if (!opt.noMouth) {
    ctx.strokeStyle = '#b5806b'
    ctx.lineWidth = Math.max(1.2, r * 0.06)
    if (opt.omega) {
      arcStroke(cx - r * 0.10, cy + r * 0.26, r * 0.10, 0, Math.PI)
      arcStroke(cx + r * 0.10, cy + r * 0.26, r * 0.10, 0, Math.PI)
    } else {
      arcStroke(cx, cy + r * 0.22, r * 0.12, 0.15 * Math.PI, 0.85 * Math.PI)
    }
  }
}

function drawCat (cx, cy, r, a) {
  // 三角耳（画在脸后面）
  tri(cx - r * 0.85, cy - r * 0.45, cx - r * 0.65, cy - r * 1.15, cx - r * 0.15, cy - r * 0.75, a.body, a.line)
  tri(cx + r * 0.85, cy - r * 0.45, cx + r * 0.65, cy - r * 1.15, cx + r * 0.15, cy - r * 0.75, a.body, a.line)
  tri(cx - r * 0.68, cy - r * 0.60, cx - r * 0.60, cy - r * 0.95, cx - r * 0.35, cy - r * 0.70, '#ffb3c1', null)
  tri(cx + r * 0.68, cy - r * 0.60, cx + r * 0.60, cy - r * 0.95, cx + r * 0.35, cy - r * 0.70, '#ffb3c1', null)
  faceCircle(cx, cy, r, a)
  // 胡须
  ctx.strokeStyle = a.line
  ctx.lineWidth = Math.max(1, r * 0.05)
  line(cx - r * 1.25, cy + r * 0.05, cx - r * 0.75, cy + r * 0.10)
  line(cx - r * 1.22, cy + r * 0.30, cx - r * 0.73, cy + r * 0.28)
  line(cx + r * 0.75, cy + r * 0.10, cx + r * 1.25, cy + r * 0.05)
  line(cx + r * 0.73, cy + r * 0.28, cx + r * 1.22, cy + r * 0.30)
  faceParts(cx, cy, r, { omega: true })
}

function drawDog (cx, cy, r, a) {
  // 垂耳（两侧椭圆）
  ellipseFill(cx - r * 0.85, cy - r * 0.15, r * 0.32, r * 0.60, '#c89b6d', a.line)
  ellipseFill(cx + r * 0.85, cy - r * 0.15, r * 0.32, r * 0.60, '#c89b6d', a.line)
  faceCircle(cx, cy, r, a)
  // 鼻子
  ctx.fillStyle = '#7a5a40'
  ellipseFill(cx, cy + r * 0.12, r * 0.13, r * 0.09, '#7a5a40', null)
  faceParts(cx, cy, r, { noMouth: false })
}

function drawRabbit (cx, cy, r, a) {
  // 长耳
  ellipseFill(cx - r * 0.42, cy - r * 1.05, r * 0.24, r * 0.62, a.body, a.line)
  ellipseFill(cx + r * 0.42, cy - r * 1.05, r * 0.24, r * 0.62, a.body, a.line)
  ellipseFill(cx - r * 0.42, cy - r * 1.02, r * 0.11, r * 0.42, '#ffc7d4', null)
  ellipseFill(cx + r * 0.42, cy - r * 1.02, r * 0.11, r * 0.42, '#ffc7d4', null)
  faceCircle(cx, cy, r, a)
  // 粉鼻
  ctx.fillStyle = '#ff9aa8'
  dot(cx, cy + r * 0.10, r * 0.08)
  faceParts(cx, cy, r, { omega: true })
}

function drawBear (cx, cy, r, a) {
  // 圆耳
  circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.30, a.body, a.line)
  circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.30, a.body, a.line)
  circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.15, '#e8cfae', null)
  circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.15, '#e8cfae', null)
  faceCircle(cx, cy, r, a)
  // 浅色口鼻
  ellipseFill(cx, cy + r * 0.22, r * 0.34, r * 0.26, '#efdcbe', null)
  ctx.fillStyle = '#6b4e35'
  dot(cx, cy + r * 0.10, r * 0.09)
  faceParts(cx, cy, r, { noMouth: true })
  ctx.strokeStyle = '#6b4e35'
  ctx.lineWidth = Math.max(1.2, r * 0.06)
  arcStroke(cx, cy + r * 0.26, r * 0.10, 0.15 * Math.PI, 0.85 * Math.PI)
}

function drawFrog (cx, cy, r, a) {
  // 头顶泡泡眼
  circleFill(cx - r * 0.52, cy - r * 0.80, r * 0.30, a.body, a.line)
  circleFill(cx + r * 0.52, cy - r * 0.80, r * 0.30, a.body, a.line)
  faceCircle(cx, cy, r, a)
  ctx.fillStyle = '#4a3b32'
  dot(cx - r * 0.52, cy - r * 0.82, r * 0.11)
  dot(cx + r * 0.52, cy - r * 0.82, r * 0.11)
  ctx.fillStyle = '#ffffff'
  dot(cx - r * 0.56, cy - r * 0.86, r * 0.04)
  dot(cx + r * 0.48, cy - r * 0.86, r * 0.04)
  // 大微笑
  faceParts(cx, cy, r, { noEyes: true, noMouth: true })
  ctx.strokeStyle = '#5e8f3a'
  ctx.lineWidth = Math.max(1.4, r * 0.07)
  arcStroke(cx, cy + r * 0.05, r * 0.38, 0.12 * Math.PI, 0.88 * Math.PI)
}

function drawPig (cx, cy, r, a) {
  // 小三角耳
  tri(cx - r * 0.80, cy - r * 0.50, cx - r * 0.50, cy - r * 1.00, cx - r * 0.15, cy - r * 0.70, a.body, a.line)
  tri(cx + r * 0.80, cy - r * 0.50, cx + r * 0.50, cy - r * 1.00, cx + r * 0.15, cy - r * 0.70, a.body, a.line)
  faceCircle(cx, cy, r, a)
  // 猪鼻
  ellipseFill(cx, cy + r * 0.15, r * 0.30, r * 0.20, '#ff9fb0', a.line)
  ctx.fillStyle = '#d96a80'
  dot(cx - r * 0.11, cy + r * 0.15, r * 0.05)
  dot(cx + r * 0.11, cy + r * 0.15, r * 0.05)
  faceParts(cx, cy, r, { noMouth: true })
}

function drawPanda (cx, cy, r, a) {
  // 黑耳
  circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.28, '#3d3d3d', null)
  circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.28, '#3d3d3d', null)
  faceCircle(cx, cy, r, a)
  // 黑眼斑（斜椭圆）+ 白瞳点
  ellipseFillRot(cx - r * 0.38, cy - r * 0.02, r * 0.20, r * 0.28, -0.35, '#3d3d3d')
  ellipseFillRot(cx + r * 0.38, cy - r * 0.02, r * 0.20, r * 0.28, 0.35, '#3d3d3d')
  ctx.fillStyle = '#ffffff'
  dot(cx - r * 0.36, cy - r * 0.05, r * 0.055)
  dot(cx + r * 0.40, cy - r * 0.05, r * 0.055)
  ctx.fillStyle = '#3d3d3d'
  dot(cx, cy + r * 0.16, r * 0.09)
  faceParts(cx, cy, r, { noEyes: true, noMouth: true })
  ctx.strokeStyle = '#3d3d3d'
  ctx.lineWidth = Math.max(1.2, r * 0.06)
  arcStroke(cx, cy + r * 0.30, r * 0.10, 0.15 * Math.PI, 0.85 * Math.PI)
}

function drawChick (cx, cy, r, a) {
  // 呆毛
  ctx.strokeStyle = a.line
  ctx.lineWidth = Math.max(1.4, r * 0.07)
  ctx.beginPath()
  ctx.moveTo(cx, cy - r * 0.95)
  ctx.quadraticCurveTo(cx + r * 0.25, cy - r * 1.35, cx + r * 0.05, cy - r * 1.45)
  ctx.stroke()
  faceCircle(cx, cy, r, a)
  // 橙色小尖嘴
  tri(cx - r * 0.14, cy + r * 0.08, cx + r * 0.14, cy + r * 0.08, cx, cy + r * 0.30, '#ff9f2e', null)
  faceParts(cx, cy, r, { noMouth: true })
}

// --- 基础图形工具 ---
function faceCircle (cx, cy, r, a) {
  circleFill(cx, cy, r, a.body, a.line)
}
function circleFill (x, y, r, fill, stroke) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
}
function dot (x, y, r) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}
function arcStroke (x, y, r, a0, a1) {
  ctx.beginPath()
  ctx.arc(x, y, r, a0, a1)
  ctx.stroke()
}
function line (x0, y0, x1, y1) {
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.stroke()
}
function tri (x0, y0, x1, y1, x2, y2, fill, stroke) {
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.closePath()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
}
function ellipseFill (x, y, rx, ry, fill, stroke) {
  ellipseFillRot(x, y, rx, ry, 0, fill, stroke)
}
function ellipseFillRot (x, y, rx, ry, rot, fill, stroke) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(rx / ry, 1)
  ctx.beginPath()
  ctx.arc(0, 0, ry, 0, Math.PI * 2)
  ctx.restore()
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
}

// ---------- 结算遮罩 ----------
function drawOverlay () {
  ctx.fillStyle = 'rgba(90,70,60,0.5)'
  ctx.fillRect(0, 0, SW, SH)
  // 白色圆角卡片
  const cw = SW * 0.78
  const chh = 220
  const cxx = (SW - cw) / 2
  const cyy = SH / 2 - chh / 2
  ctx.fillStyle = '#fffdf8'
  roundRect(cxx, cyy, cw, chh, 20)
  ctx.fill()

  ctx.fillStyle = '#8a6d5c'
  ctx.font = 'bold 30px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(state === 'win' ? '全部接回家啦！' : '托盘满了…', SW / 2, cyy + 70)

  const bw = 170; const bh = 54
  restartRect = { x: (SW - bw) / 2, y: cyy + chh - 90, w: bw, h: bh }
  ctx.fillStyle = '#ff9e9e'
  roundRect(restartRect.x, restartRect.y, bw, bh, 27)
  ctx.fill()
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 22px sans-serif'
  ctx.fillText('再来一局', SW / 2, restartRect.y + bh / 2)
}

// ---------- 工具函数 ----------
function roundRect (x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
function hit (rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h
}
function shuffle (arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
}
function clamp (v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// ---------- 主循环 ----------
function loop () {
  render()
  requestAnimationFrame(loop)
}

buildLevel()
loop()
