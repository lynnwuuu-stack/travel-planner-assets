// =============================================================
// 抓大鹅（Catch the Goose）— 三消 / 3-Tiles 玩法原型
// 纯 Canvas + 原生 JS，无需任何框架，可直接在微信开发者工具运行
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
ctx.scale(DPR, DPR)                 // 之后所有绘制都用逻辑坐标即可

// ---------- 游戏参数 ----------
const KINDS = ['🐤', '🦆', '🐥', '🦢', '🐣', '🪿', '🐔', '🦉'] // 不同“鹅”的花色
const TILE = Math.floor(SW / 7)     // 每张牌的边长
const SLOT_COUNT = 7                // 底部槽位数量（满 7 且无法消除即失败）
const MATCH = 3                     // 三个相同即可消除

// ---------- 游戏状态 ----------
let tiles = []        // 牌堆中的牌
let slots = []        // 底部槽位里的牌
let state = 'playing' // playing | win | lose
let restartRect = null

// ---------- 关卡生成 ----------
function buildLevel () {
  tiles = []
  slots = []
  state = 'playing'

  // 选用的花色数量（越多越难）
  const kindCount = 6
  const kinds = KINDS.slice(0, kindCount)

  // 每种花色数量必须是 3 的倍数，保证可以被消完
  const groupsPerKind = 3               // 每种花色 3 组 = 9 张
  const pool = []
  kinds.forEach(k => {
    for (let g = 0; g < groupsPerKind * MATCH; g++) pool.push(k)
  })
  shuffle(pool)

  // 把牌分层堆叠：层数越高越“压在上面”
  const layers = 4
  const boardTop = 120
  const boardH = SH - 260 - boardTop
  let idx = 0
  const perLayer = Math.ceil(pool.length / layers)

  for (let layer = 0; layer < layers; layer++) {
    // 每层用一个带抖动的网格摆放，层与层之间半格错位形成遮挡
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

// ---------- 遮挡判定：上层牌是否压住了当前牌 ----------
function isCovered (t) {
  const area = TILE * TILE
  for (const o of tiles) {
    if (o === t || o.removed || o.inSlot) continue
    // 更高层，或同层但更靠后（后画在上面）
    const higher = o.layer > t.layer || (o.layer === t.layer && o.id > t.id)
    if (!higher) continue
    const ix = Math.max(0, Math.min(t.x + TILE, o.x + TILE) - Math.max(t.x, o.x))
    const iy = Math.max(0, Math.min(t.y + TILE, o.y + TILE) - Math.max(t.y, o.y))
    if (ix * iy > area * 0.18) return true   // 重叠面积超过 18% 视为被压住
  }
  return false
}

// ---------- 点击一张牌 → 进入槽位 ----------
function pickTile (t) {
  if (slots.length >= SLOT_COUNT) return
  t.inSlot = true

  // 同花色的牌在槽位里聚拢排列，便于凑三消
  slots.push(t)
  slots.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.id - b.id))

  resolveMatches()
  checkEnd()
}

// ---------- 检查槽位内的三连消除 ----------
function resolveMatches () {
  const count = {}
  slots.forEach(s => { count[s.kind] = (count[s.kind] || 0) + 1 })
  Object.keys(count).forEach(k => {
    if (count[k] >= MATCH) {
      let removeN = Math.floor(count[k] / MATCH) * MATCH
      slots = slots.filter(s => {
        if (s.kind === k && removeN > 0) {
          s.removed = true
          removeN--
          return false
        }
        return true
      })
    }
  })
}

// ---------- 胜负判定 ----------
function checkEnd () {
  if (tiles.every(t => t.removed)) { state = 'win'; return }
  if (slots.length >= SLOT_COUNT) { state = 'lose' }
}

// ---------- 触摸处理 ----------
wx.onTouchStart(e => {
  const p = e.touches[0]
  const x = p.clientX
  const y = p.clientY

  if (state !== 'playing') {
    if (restartRect && hit(restartRect, x, y)) buildLevel()
    return
  }

  // 从最上层往下找第一张“点中且未被压住”的牌
  const candidates = tiles
    .filter(t => !t.removed && !t.inSlot &&
      x >= t.x && x <= t.x + TILE && y >= t.y && y <= t.y + TILE)
    .sort((a, b) => b.layer - a.layer || b.id - a.id)

  for (const t of candidates) {
    if (!isCovered(t)) { pickTile(t); break }
  }
})

// ---------- 渲染 ----------
function render () {
  // 背景
  ctx.fillStyle = '#f4f7d9'
  ctx.fillRect(0, 0, SW, SH)

  // 标题栏
  ctx.fillStyle = '#5a7d2a'
  ctx.font = 'bold 26px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('抓大鹅', SW / 2, 60)
  const left = tiles.filter(t => !t.removed).length
  ctx.font = '15px sans-serif'
  ctx.fillStyle = '#888'
  ctx.fillText(`剩余 ${left} 只`, SW / 2, 92)

  // 牌堆（按层从下到上绘制）
  const ordered = tiles.filter(t => !t.removed && !t.inSlot)
    .sort((a, b) => a.layer - b.layer || a.id - b.id)
  for (const t of ordered) {
    const covered = isCovered(t)
    drawTile(t.x, t.y, t.kind, covered)
  }

  // 底部槽位框
  const slotY = SH - 150
  const barW = SLOT_COUNT * TILE
  const barX = (SW - barW) / 2
  ctx.fillStyle = '#e6c48a'
  roundRect(barX - 8, slotY - 8, barW + 16, TILE + 16, 12)
  ctx.fill()
  for (let i = 0; i < SLOT_COUNT; i++) {
    ctx.fillStyle = '#d9b06a'
    roundRect(barX + i * TILE + 2, slotY + 2, TILE - 4, TILE - 4, 8)
    ctx.fill()
  }
  // 槽位里的牌
  slots.forEach((s, i) => drawTile(barX + i * TILE, slotY, s.kind, false))

  // 结算遮罩
  if (state !== 'playing') drawOverlay()
}

function drawTile (x, y, kind, covered) {
  ctx.fillStyle = covered ? '#c9c9c9' : '#ffffff'
  ctx.strokeStyle = covered ? '#a8a8a8' : '#7bbd4a'
  ctx.lineWidth = 2
  roundRect(x + 2, y + 2, TILE - 4, TILE - 4, 8)
  ctx.fill()
  ctx.stroke()
  ctx.globalAlpha = covered ? 0.4 : 1
  ctx.font = `${TILE * 0.5}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(kind, x + TILE / 2, y + TILE / 2)
  ctx.globalAlpha = 1
}

function drawOverlay () {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'
  ctx.fillRect(0, 0, SW, SH)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 40px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(state === 'win' ? '🎉 通关！' : '😵 槽位满了', SW / 2, SH / 2 - 40)

  const bw = 160, bh = 54
  restartRect = { x: (SW - bw) / 2, y: SH / 2 + 20, w: bw, h: bh }
  ctx.fillStyle = '#7bbd4a'
  roundRect(restartRect.x, restartRect.y, bw, bh, 27)
  ctx.fill()
  ctx.fillStyle = '#fff'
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
