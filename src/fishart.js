// =============================================================
// 夜市捞鱼 — 水中小生物插画（俯视、朝右、原创手绘代码）
// 每个 draw(g, S, sway) ：sway ∈ [-1,1] 控制尾巴/肢体摆动
// =============================================================

function gloss (g, x, y, rx, ry, rot, alpha) {
  g.save()
  g.translate(x, y)
  g.rotate(rot || -0.5)
  g.scale(rx / ry, 1)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, ry)
  gr.addColorStop(0, 'rgba(255,255,255,' + (alpha || 0.5) + ')')
  gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr
  g.beginPath()
  g.arc(0, 0, ry, 0, Math.PI * 2)
  g.fill()
  g.restore()
}
function ell (g, x, y, rx, ry, fill, stroke, lw) {
  g.save()
  g.translate(x, y)
  g.scale(rx / ry, 1)
  g.beginPath()
  g.arc(0, 0, ry, 0, Math.PI * 2)
  g.restore()
  if (fill) { g.fillStyle = fill; g.fill() }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 2; g.stroke() }
}

// ---------- 🐠 红金鱼：飘逸双尾 ----------
export function drawGoldfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 16 * u
  // 双尾（后画身体盖住根部，宽大飘逸）
  const tail = (dir) => {
    const grd = g.createLinearGradient(110 * u, 128 * u, 20 * u, 128 * u)
    grd.addColorStop(0, 'rgba(240,90,30,0.95)')
    grd.addColorStop(1, 'rgba(255,150,90,0.55)')
    g.fillStyle = grd
    g.beginPath()
    g.moveTo(110 * u, 128 * u + dir * 12 * u)
    g.quadraticCurveTo(58 * u, (128 + dir * 44) * u + sw, 22 * u, (128 + dir * 64) * u + sw * 1.6)
    g.quadraticCurveTo(40 * u, (128 + dir * 30) * u + sw, 44 * u, (128 + dir * 12) * u + sw * 0.6)
    g.quadraticCurveTo(70 * u, (128 + dir * 10) * u + sw * 0.3, 102 * u, 128 * u)
    g.closePath()
    g.fill()
    // 尾纹
    g.strokeStyle = 'rgba(220,70,20,0.5)'
    g.lineWidth = 2.5 * u
    g.beginPath()
    g.moveTo(100 * u, 128 * u + dir * 6 * u)
    g.quadraticCurveTo(62 * u, (128 + dir * 30) * u + sw, 34 * u, (128 + dir * 48) * u + sw * 1.5)
    g.stroke()
  }
  tail(-1); tail(1)
  // 身体（水滴形）
  const body = g.createRadialGradient(165 * u, 108 * u, 8 * u, 152 * u, 130 * u, 78 * u)
  body.addColorStop(0, '#ffb26b')
  body.addColorStop(0.55, '#ff7f36')
  body.addColorStop(1, '#e04f14')
  g.fillStyle = body
  g.beginPath()
  g.moveTo(206 * u, 128 * u)
  g.bezierCurveTo(206 * u, 92 * u, 172 * u, 82 * u, 146 * u, 86 * u)
  g.bezierCurveTo(112 * u, 92 * u, 98 * u, 112 * u, 98 * u, 128 * u)
  g.bezierCurveTo(98 * u, 144 * u, 112 * u, 164 * u, 146 * u, 170 * u)
  g.bezierCurveTo(172 * u, 174 * u, 206 * u, 164 * u, 206 * u, 128 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(190,60,10,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 白肚（贴身体下缘，柔和）
  ell(g, 148 * u, 156 * u, 26 * u, 9 * u, 'rgba(255,244,230,0.55)')
  // 侧鳍（俯视左右各一）
  const fin = (dir) => {
    g.fillStyle = 'rgba(255,150,90,0.8)'
    g.save()
    g.translate(150 * u, (128 + dir * 44) * u)
    g.rotate(dir * (0.65 + sway * 0.12))
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-14 * u, dir * 22 * u, -4 * u, dir * 34 * u)
    g.quadraticCurveTo(8 * u, dir * 20 * u, 12 * u, dir * 4 * u)
    g.closePath()
    g.fill()
    g.restore()
  }
  fin(-1); fin(1)
  // 头顶眼睛（俯视两侧）
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#2c1a12'
    g.beginPath(); g.arc(184 * u, (128 + d * 22) * u, 7 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath(); g.arc(182 * u, (126 + d * 22) * u, 2.6 * u, 0, Math.PI * 2); g.fill()
  })
  // 背脊高光
  gloss(g, 168 * u, 104 * u, 34 * u, 14 * u, -0.25, 0.45)
}

// ---------- 🐡 黑摩尔（泡泡眼小黑鱼） ----------
export function drawBlackmoor (g, S, sway) {
  const u = S / 256
  const sw = sway * 14 * u
  // 小双尾
  const tail = (dir) => {
    g.fillStyle = 'rgba(70,74,88,0.9)'
    g.beginPath()
    g.moveTo(98 * u, 128 * u + dir * 6 * u)
    g.quadraticCurveTo(58 * u, (128 + dir * 28) * u + sw, 36 * u, (128 + dir * 44) * u + sw * 1.5)
    g.quadraticCurveTo(58 * u, (128 + dir * 16) * u + sw, 92 * u, 128 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(150,156,175,0.5)'
    g.lineWidth = 2.5 * u
    g.beginPath()
    g.moveTo(92 * u, 128 * u + dir * 5 * u)
    g.quadraticCurveTo(60 * u, (128 + dir * 24) * u + sw, 42 * u, (128 + dir * 36) * u + sw * 1.4)
    g.stroke()
  }
  tail(-1); tail(1)
  // 圆滚滚身体
  const body = g.createRadialGradient(158 * u, 108 * u, 8 * u, 144 * u, 130 * u, 66 * u)
  body.addColorStop(0, '#6a6f80')
  body.addColorStop(0.6, '#3a3e4c')
  body.addColorStop(1, '#1c1e28')
  g.fillStyle = body
  g.beginPath()
  g.arc(144 * u, 128 * u, 54 * u, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = 'rgba(16,18,26,0.7)'
  g.lineWidth = 3 * u
  g.stroke()
  // 小胸鳍
  ;[-1, 1].forEach(d => {
    g.fillStyle = 'rgba(90,96,112,0.85)'
    g.save()
    g.translate(140 * u, (128 + d * 50) * u)
    g.rotate(d * (0.7 + sway * 0.12))
    ell(g, 0, 0, 14 * u, 7 * u, 'rgba(90,96,112,0.85)')
    g.restore()
  })
  // 招牌泡泡眼（凸出两侧）
  ;[-1, 1].forEach(d => {
    const ex = 172 * u
    const ey = (128 + d * 34) * u
    const eg = g.createRadialGradient(ex - 5 * u, ey - 5 * u, 2 * u, ex, ey, 19 * u)
    eg.addColorStop(0, '#8b91a5')
    eg.addColorStop(1, '#2c2f3c')
    g.fillStyle = eg
    g.beginPath(); g.arc(ex, ey, 18 * u, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(16,18,26,0.6)'
    g.lineWidth = 2.5 * u
    g.stroke()
    g.fillStyle = '#0c0d12'
    g.beginPath(); g.arc(ex + 3 * u, ey, 9 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath(); g.arc(ex - 1 * u, ey - 4 * u, 3.6 * u, 0, Math.PI * 2); g.fill()
  })
  gloss(g, 132 * u, 106 * u, 26 * u, 12 * u, -0.3, 0.3)
}

// ---------- 🐢 小乌龟 ----------
export function drawTurtle (g, S, sway) {
  const u = S / 256
  const paddle = sway * 0.18
  // 四肢（划水摆动）
  const limb = (x, y, ang) => {
    g.save()
    g.translate(x * u, y * u)
    g.rotate(ang + (y < 128 ? -paddle : paddle))
    const lg = g.createLinearGradient(0, -10 * u, 0, 10 * u)
    lg.addColorStop(0, '#9fce7d')
    lg.addColorStop(1, '#6f9e50')
    g.fillStyle = lg
    ell(g, 0, 0, 24 * u, 12 * u, null)
    g.fill()
    g.strokeStyle = 'rgba(74,110,48,0.7)'
    g.lineWidth = 2.5 * u
    g.stroke()
    g.restore()
  }
  limb(92, 78, -0.85)
  limb(92, 178, 0.85)
  limb(178, 74, 0.85)
  limb(178, 182, -0.85)
  // 小尾巴
  g.fillStyle = '#7fae5e'
  g.beginPath()
  g.moveTo(66 * u, 120 * u)
  g.lineTo(40 * u, 128 * u + sway * 6 * u)
  g.lineTo(66 * u, 136 * u)
  g.closePath()
  g.fill()
  // 头
  const hg = g.createRadialGradient(206 * u, 118 * u, 4 * u, 200 * u, 128 * u, 30 * u)
  hg.addColorStop(0, '#a5d685')
  hg.addColorStop(1, '#71a052')
  g.fillStyle = hg
  ell(g, 198 * u, 128 * u, 26 * u, 20 * u, null)
  g.fill()
  g.strokeStyle = 'rgba(74,110,48,0.7)'
  g.lineWidth = 2.5 * u
  g.stroke()
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#22301a'
    g.beginPath(); g.arc(208 * u, (128 + d * 9) * u, 4 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fff'
    g.beginPath(); g.arc(206.5 * u, (126.5 + d * 9) * u, 1.6 * u, 0, Math.PI * 2); g.fill()
  })
  // 龟壳
  const shell = g.createRadialGradient(112 * u, 106 * u, 8 * u, 128 * u, 130 * u, 78 * u)
  shell.addColorStop(0, '#8cc06a')
  shell.addColorStop(0.7, '#5d8c42')
  shell.addColorStop(1, '#436830')
  g.fillStyle = shell
  g.beginPath()
  g.arc(128 * u, 128 * u, 64 * u, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = '#33501f'
  g.lineWidth = 4 * u
  g.stroke()
  // 壳缘浅环
  g.strokeStyle = 'rgba(210,235,180,0.5)'
  g.lineWidth = 7 * u
  g.beginPath()
  g.arc(128 * u, 128 * u, 55 * u, 0, Math.PI * 2)
  g.stroke()
  // 中央六角 + 放射纹
  g.strokeStyle = 'rgba(40,64,24,0.65)'
  g.lineWidth = 3 * u
  g.beginPath()
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26
    const px = 128 * u + Math.cos(a) * 26 * u
    const py = 128 * u + Math.sin(a) * 26 * u
    i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)
  }
  g.stroke()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26
    g.beginPath()
    g.moveTo(128 * u + Math.cos(a) * 26 * u, 128 * u + Math.sin(a) * 26 * u)
    g.lineTo(128 * u + Math.cos(a) * 51 * u, 128 * u + Math.sin(a) * 51 * u)
    g.stroke()
  }
  gloss(g, 108 * u, 104 * u, 26 * u, 13 * u, -0.35, 0.4)
}

// ---------- 🌑 蝌蚪（最小最快） ----------
export function drawTadpole (g, S, sway) {
  const u = S / 256
  const sw = sway * 26 * u
  // 摆动尾巴（三段变细）
  g.lineCap = 'round'
  const segs = [
    [150, 128, 108, 128 + sw * 0.3, 22],
    [108, 128 + sw * 0.3, 68, 128 + sw * 0.8, 13],
    [68, 128 + sw * 0.8, 34, 128 + sw * 1.4, 6]
  ]
  segs.forEach(([x0, y0, x1, y1, w]) => {
    g.strokeStyle = 'rgba(46,50,60,0.92)'
    g.lineWidth = w * u
    g.beginPath()
    g.moveTo(x0 * u, y0 * u)
    g.quadraticCurveTo(((x0 + x1) / 2) * u, ((y0 + y1) / 2 + sw * 0.2) * u, x1 * u, y1 * u)
    g.stroke()
  })
  // 圆脑袋
  const body = g.createRadialGradient(172 * u, 112 * u, 5 * u, 162 * u, 128 * u, 52 * u)
  body.addColorStop(0, '#5a606e')
  body.addColorStop(0.6, '#33363f')
  body.addColorStop(1, '#1b1d24')
  g.fillStyle = body
  g.beginPath()
  g.arc(162 * u, 128 * u, 44 * u, 0, Math.PI * 2)
  g.fill()
  // 眼睛
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#f2f4f8'
    g.beginPath(); g.arc(180 * u, (128 + d * 16) * u, 7 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#0c0d12'
    g.beginPath(); g.arc(183 * u, (128 + d * 16) * u, 3.6 * u, 0, Math.PI * 2); g.fill()
  })
  gloss(g, 150 * u, 110 * u, 20 * u, 10 * u, -0.3, 0.4)
}

// ---------- 🦐 小河虾（半透明） ----------
export function drawRiverShrimp (g, S, sway) {
  const u = S / 256
  g.save()
  g.translate(128 * u, 120 * u)
  const R = 52 * u
  const a0 = -0.7 * Math.PI
  const a1 = 0.4 * Math.PI
  // 触须（先画，摆动）
  g.strokeStyle = 'rgba(255,170,140,0.7)'
  g.lineWidth = 3 * u
  ;[-1, 1].forEach((d, i) => {
    const hx = Math.cos(a0) * R
    const hy = Math.sin(a0) * R
    g.beginPath()
    g.moveTo(hx, hy)
    g.quadraticCurveTo(
      hx - 40 * u, hy - (30 + i * 16) * u + sway * 10 * u,
      hx - (76 + i * 12) * u, hy + (d * 18 - 20) * u + sway * 16 * u)
    g.stroke()
  })
  // 身体三层（半透明虾壳感）
  ;[['rgba(232,120,84,0.85)', 44], ['rgba(255,158,120,0.9)', 32], ['rgba(255,206,180,0.85)', 17]].forEach(([c, w]) => {
    g.strokeStyle = c
    g.lineWidth = w * u
    g.lineCap = 'round'
    g.beginPath()
    g.arc(0, 0, R, a0, a1)
    g.stroke()
  })
  // 虾节
  g.strokeStyle = 'rgba(200,90,55,0.55)'
  for (let i = 1; i <= 4; i++) {
    const a = a0 + (a1 - a0) * (i / 5)
    g.save()
    g.translate(Math.cos(a) * R, Math.sin(a) * R)
    g.rotate(a)
    g.lineWidth = 3.5 * u
    g.beginPath()
    g.moveTo(-18 * u, 0)
    g.lineTo(18 * u, 0)
    g.stroke()
    g.restore()
  }
  // 小脚（下侧几根）
  g.strokeStyle = 'rgba(255,170,140,0.65)'
  g.lineWidth = 2.5 * u
  for (let i = 0; i < 5; i++) {
    const a = a0 + (a1 - a0) * (0.25 + i * 0.14)
    const px = Math.cos(a) * (R + 16 * u)
    const py = Math.sin(a) * (R + 16 * u)
    g.beginPath()
    g.moveTo(px, py)
    g.lineTo(px + 4 * u, py + 14 * u + sway * 3 * u)
    g.stroke()
  }
  // 尾扇
  const ta = a1 + 0.15
  g.save()
  g.translate(Math.cos(ta) * R, Math.sin(ta) * R)
  g.rotate(ta + Math.PI / 2)
  g.fillStyle = 'rgba(255,158,120,0.8)'
  ;[-1, 1].forEach(s => {
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(s * 18 * u, 12 * u, s * 24 * u, 30 * u + sway * s * 4 * u)
    g.quadraticCurveTo(s * 7 * u, 24 * u, 0, 28 * u)
    g.closePath()
    g.fill()
  })
  g.restore()
  // 眼睛
  const hx = Math.cos(a0) * R
  const hy = Math.sin(a0) * R
  g.fillStyle = '#341f18'
  g.beginPath(); g.arc(hx - 8 * u, hy - 10 * u, 4 * u, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(hx + 8 * u, hy - 12 * u, 4 * u, 0, Math.PI * 2); g.fill()
  g.restore()
}

// ---------- 🎏 小锦鲤（白底红斑 + 丹顶） ----------
export function drawKoi (g, S, sway) {
  const u = S / 256
  const sw = sway * 18 * u
  // 单条飘尾
  const tg = g.createLinearGradient(100 * u, 128 * u, 20 * u, 128 * u)
  tg.addColorStop(0, 'rgba(250,240,230,0.95)')
  tg.addColorStop(1, 'rgba(255,150,110,0.5)')
  g.fillStyle = tg
  g.beginPath()
  g.moveTo(96 * u, 118 * u)
  g.quadraticCurveTo(56 * u, (108 + 0) * u + sw, 26 * u, (86 + 0) * u + sw * 1.6)
  g.quadraticCurveTo(44 * u, 128 * u + sw * 0.6, 24 * u, (168) * u + sw * 1.4)
  g.quadraticCurveTo(56 * u, (150) * u + sw, 96 * u, 138 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(220,120,80,0.4)'
  g.lineWidth = 2.5 * u
  g.beginPath()
  g.moveTo(90 * u, 128 * u)
  g.quadraticCurveTo(56 * u, 124 * u + sw, 32 * u, 116 * u + sw * 1.4)
  g.stroke()
  // 修长身体
  const body = g.createRadialGradient(160 * u, 108 * u, 6 * u, 150 * u, 128 * u, 76 * u)
  body.addColorStop(0, '#ffffff')
  body.addColorStop(0.7, '#f6ece2')
  body.addColorStop(1, '#e3d2c2')
  g.fillStyle = body
  g.beginPath()
  g.moveTo(212 * u, 128 * u)
  g.bezierCurveTo(212 * u, 100 * u, 178 * u, 92 * u, 150 * u, 94 * u)
  g.bezierCurveTo(114 * u, 98 * u, 92 * u, 116 * u, 92 * u, 128 * u)
  g.bezierCurveTo(92 * u, 140 * u, 114 * u, 158 * u, 150 * u, 162 * u)
  g.bezierCurveTo(178 * u, 164 * u, 212 * u, 156 * u, 212 * u, 128 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(200,170,140,0.6)'
  g.lineWidth = 3 * u
  g.stroke()
  // 红斑（裁剪进身体）
  g.save()
  g.beginPath()
  g.moveTo(212 * u, 128 * u)
  g.bezierCurveTo(212 * u, 100 * u, 178 * u, 92 * u, 150 * u, 94 * u)
  g.bezierCurveTo(114 * u, 98 * u, 92 * u, 116 * u, 92 * u, 128 * u)
  g.bezierCurveTo(92 * u, 140 * u, 114 * u, 158 * u, 150 * u, 162 * u)
  g.bezierCurveTo(178 * u, 164 * u, 212 * u, 156 * u, 212 * u, 128 * u)
  g.closePath()
  g.clip()
  g.fillStyle = '#ff7f42'
  ell(g, 128 * u, 148 * u, 26 * u, 18 * u, '#ff7f42')
  ell(g, 168 * u, 100 * u, 22 * u, 15 * u, '#ff9552')
  g.restore()
  // 丹顶红
  g.fillStyle = '#e8402a'
  g.beginPath()
  g.arc(186 * u, 118 * u, 11 * u, 0, Math.PI * 2)
  g.fill()
  // 侧鳍
  ;[-1, 1].forEach(d => {
    g.fillStyle = 'rgba(250,225,205,0.85)'
    g.save()
    g.translate(152 * u, (128 + d * 32) * u)
    g.rotate(d * (0.6 + sway * 0.1))
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-12 * u, d * 20 * u, -2 * u, d * 30 * u)
    g.quadraticCurveTo(8 * u, d * 18 * u, 10 * u, d * 4 * u)
    g.closePath()
    g.fill()
    g.restore()
  })
  // 眼睛
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#2c1a12'
    g.beginPath(); g.arc(192 * u, (128 + d * 17) * u, 6 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fff'
    g.beginPath(); g.arc(190 * u, (126 + d * 17) * u, 2.2 * u, 0, Math.PI * 2); g.fill()
  })
  gloss(g, 168 * u, 106 * u, 30 * u, 12 * u, -0.2, 0.5)
}

// ---------- 🦀 小螃蟹（横着走！） ----------
export function drawCrab (g, S, sway) {
  const u = S / 256
  const claw = sway * 0.15
  // 六条腿（三对，随 sway 摆）
  g.strokeStyle = '#d05a30'
  g.lineWidth = 7 * u
  g.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    ;[-1, 1].forEach(d => {
      const bx = 110 * u - i * 22 * u
      const by = (128 + d * 40) * u
      const wig = Math.sin(i * 2 + (d > 0 ? 0 : 1.5)) * 4 * u + sway * d * 5 * u
      g.beginPath()
      g.moveTo(bx, by)
      g.quadraticCurveTo(bx - 14 * u, by + d * 22 * u, bx - 20 * u + wig, by + d * 38 * u)
      g.stroke()
    })
  }
  // 两只大钳（前方，随 sway 开合）
  ;[-1, 1].forEach(d => {
    const ax = 178 * u
    const ay = (128 + d * 42) * u
    // 臂
    g.strokeStyle = '#e0662f'
    g.lineWidth = 12 * u
    g.beginPath()
    g.moveTo(150 * u, (128 + d * 30) * u)
    g.quadraticCurveTo(168 * u, (128 + d * 44) * u, ax, ay)
    g.stroke()
    // 钳（缺口朝前）
    const cg = g.createRadialGradient(ax + 6 * u, ay - 4 * u, 2 * u, ax + 10 * u, ay, 26 * u)
    cg.addColorStop(0, '#ff9a68')
    cg.addColorStop(1, '#d84f22')
    g.fillStyle = cg
    g.beginPath()
    g.arc(ax + 10 * u, ay, 21 * u, (0.45 + claw) * d, (Math.PI * 2 - (0.45 + claw)) * d, d < 0)
    g.lineTo(ax + 10 * u, ay)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(160,50,15,0.6)'
    g.lineWidth = 2.5 * u
    g.stroke()
  })
  // 壳身（宽椭圆）
  const body = g.createRadialGradient(122 * u, 108 * u, 6 * u, 128 * u, 130 * u, 66 * u)
  body.addColorStop(0, '#ff9560')
  body.addColorStop(0.65, '#ef6a33')
  body.addColorStop(1, '#c94d1e')
  g.save()
  g.translate(124 * u, 128 * u)
  g.scale(1.25, 1)
  g.beginPath()
  g.arc(0, 0, 46 * u, 0, Math.PI * 2)
  g.restore()
  g.fillStyle = body
  g.fill()
  g.strokeStyle = 'rgba(150,45,12,0.6)'
  g.lineWidth = 3 * u
  g.stroke()
  // 壳纹（浅弧）
  g.strokeStyle = 'rgba(255,200,170,0.4)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(118 * u, 122 * u, 26 * u, -2.4, -0.6); g.stroke()
  g.beginPath(); g.arc(122 * u, 136 * u, 32 * u, 0.6, 2.2); g.stroke()
  // 眼柄 + 眼睛（前缘两侧）
  ;[-1, 1].forEach(d => {
    g.strokeStyle = '#c94d1e'
    g.lineWidth = 4 * u
    g.beginPath()
    g.moveTo(166 * u, (128 + d * 14) * u)
    g.lineTo(180 * u, (128 + d * 20) * u)
    g.stroke()
    g.fillStyle = '#2c1a12'
    g.beginPath(); g.arc(184 * u, (128 + d * 21) * u, 7 * u, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fff'
    g.beginPath(); g.arc(182 * u, (126 + d * 21) * u, 2.6 * u, 0, Math.PI * 2); g.fill()
  })
  gloss(g, 112 * u, 108 * u, 26 * u, 12 * u, -0.3, 0.4)
}

// ---------- 注册表 ----------
// r: 命中/碰撞半径(逻辑px)  speed: 游速  spin: 转向活跃度
export const CREATURES = [
  { key: 'goldfish',  name: '红金鱼', draw: drawGoldfish,   r: 32, speed: 26, spin: 1.0, tint: '#ffe0cc', line: '#e0704f' },
  { key: 'blackmoor', name: '黑摩尔', draw: drawBlackmoor,  r: 30, speed: 20, spin: 0.8, tint: '#dfe2ea', line: '#4a4e5c' },
  { key: 'turtle',    name: '小乌龟', draw: drawTurtle,     r: 33, speed: 10, spin: 0.5, tint: '#e2f0d4', line: '#5d8c42' },
  { key: 'tadpole',   name: '蝌蚪',   draw: drawTadpole,    r: 20, speed: 46, spin: 1.8, tint: '#d8dbe4', line: '#33363f' },
  { key: 'shrimp',    name: '小河虾', draw: drawRiverShrimp, r: 27, speed: 32, spin: 1.4, tint: '#ffe7db', line: '#e87854' },
  { key: 'koi',       name: '小锦鲤', draw: drawKoi,        r: 31, speed: 30, spin: 0.9, tint: '#fff2e6', line: '#d9926a' },
  { key: 'crab',      name: '小螃蟹', draw: drawCrab,       r: 30, speed: 22, spin: 1.2, tint: '#ffe0d0', line: '#d05a30', sideways: true }
]
