// =============================================================
// 捞鱼趣 v3 — 贴纸风小生物（统一语言：粗描边 + 明亮平涂 + 大眼睛）
// 俯视、朝右；draw(g, S, sway)，sway ∈ [-1,1] 摆动
// =============================================================

const OUTLINE = '#5b4632'

function pen (g, S) {
  g.strokeStyle = OUTLINE
  g.lineWidth = S * 0.028
  g.lineJoin = 'round'
  g.lineCap = 'round'
}
// 卡通大眼
function eye (g, x, y, r) {
  g.fillStyle = '#ffffff'
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = OUTLINE
  g.stroke()
  g.fillStyle = '#3a2d22'
  g.beginPath(); g.arc(x + r * 0.25, y, r * 0.55, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#ffffff'
  g.beginPath(); g.arc(x + r * 0.05, y - r * 0.3, r * 0.22, 0, Math.PI * 2); g.fill()
}
function cheek (g, x, y, r) {
  g.fillStyle = 'rgba(255,130,140,0.45)'
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
}
function glint (g, x, y, rx, ry, rot) {
  g.save()
  g.translate(x, y)
  g.rotate(rot || -0.5)
  g.scale(rx / ry, 1)
  g.fillStyle = 'rgba(255,255,255,0.55)'
  g.beginPath(); g.arc(0, 0, ry, 0, Math.PI * 2); g.fill()
  g.restore()
}
function ell (g, x, y, rx, ry) {
  g.save()
  g.translate(x, y)
  g.scale(rx / ry, 1)
  g.beginPath()
  g.arc(0, 0, ry, 0, Math.PI * 2)
  g.restore()
}

// ---------- 🐠 红金鱼 ----------
export function drawGoldfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 14 * u
  pen(g, S)
  // 双尾（圆润大扇叶）
  const lobe = (dir) => {
    g.fillStyle = '#ffb066'
    g.beginPath()
    g.moveTo(104 * u, (128 + dir * 10) * u)
    g.quadraticCurveTo(52 * u, (128 + dir * 26) * u + sw, 34 * u, (128 + dir * 62) * u + sw * 1.5)
    g.quadraticCurveTo(64 * u, (128 + dir * 46) * u + sw, 88 * u, (128 + dir * 30) * u + sw * 0.4)
    g.quadraticCurveTo(98 * u, (128 + dir * 18) * u, 104 * u, (128 + dir * 10) * u)
    g.closePath()
    g.fill()
    g.stroke()
  }
  lobe(-1); lobe(1)
  // 身体（胖水滴）
  g.fillStyle = '#ff8c3f'
  g.beginPath()
  g.moveTo(210 * u, 128 * u)
  g.bezierCurveTo(210 * u, 88 * u, 172 * u, 76 * u, 146 * u, 80 * u)
  g.bezierCurveTo(108 * u, 86 * u, 92 * u, 112 * u, 92 * u, 128 * u)
  g.bezierCurveTo(92 * u, 144 * u, 108 * u, 170 * u, 146 * u, 176 * u)
  g.bezierCurveTo(172 * u, 180 * u, 210 * u, 168 * u, 210 * u, 128 * u)
  g.closePath()
  g.fill()
  g.stroke()
  // 底部暗面（贴身体下缘的月牙）
  g.save()
  g.clip()
  g.fillStyle = 'rgba(200,80,20,0.28)'
  ell(g, 150 * u, 182 * u, 66 * u, 26 * u)
  g.fill()
  // 奶油肚
  g.fillStyle = '#ffe6c4'
  ell(g, 168 * u, 164 * u, 40 * u, 18 * u)
  g.fill()
  g.restore()
  // 侧鳍
  const fin = (dir) => {
    g.fillStyle = '#ffb066'
    g.save()
    g.translate(148 * u, (128 + dir * 46) * u)
    g.rotate(dir * (0.5 + sway * 0.1))
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-16 * u, dir * 20 * u, -4 * u, dir * 32 * u)
    g.quadraticCurveTo(12 * u, dir * 22 * u, 14 * u, dir * 4 * u)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  }
  fin(-1); fin(1)
  // 眼睛 + 腮红 + 嘴
  eye(g, 180 * u, 106 * u, 13 * u)
  eye(g, 180 * u, 150 * u, 13 * u)
  cheek(g, 200 * u, 118 * u, 7 * u)
  cheek(g, 200 * u, 138 * u, 7 * u)
  g.strokeStyle = OUTLINE
  g.lineWidth = 5 * u
  g.beginPath(); g.arc(207 * u, 128 * u, 6 * u, -0.6, 0.6); g.stroke()
  glint(g, 150 * u, 92 * u, 26 * u, 10 * u, -0.2)
}

// ---------- 🫧 泡泡鱼（圆滚滚淡蓝小胖鱼） ----------
export function drawBubblefish (g, S, sway) {
  const u = S / 256
  const sw = sway * 12 * u
  pen(g, S)
  // 小扇尾
  const lobe = (dir) => {
    g.fillStyle = '#b8d8f5'
    g.beginPath()
    g.moveTo(96 * u, (128 + dir * 6) * u)
    g.quadraticCurveTo(58 * u, (128 + dir * 18) * u + sw, 46 * u, (128 + dir * 40) * u + sw * 1.4)
    g.quadraticCurveTo(70 * u, (128 + dir * 26) * u + sw, 90 * u, (128 + dir * 14) * u)
    g.closePath()
    g.fill()
    g.stroke()
  }
  lobe(-1); lobe(1)
  // 圆身体
  g.fillStyle = '#8fc4f0'
  g.beginPath()
  g.arc(146 * u, 128 * u, 58 * u, 0, Math.PI * 2)
  g.fill()
  g.stroke()
  g.save()
  g.clip()
  g.fillStyle = 'rgba(70,120,190,0.25)'
  ell(g, 146 * u, 178 * u, 62 * u, 24 * u)
  g.fill()
  g.fillStyle = '#e8f4ff'
  ell(g, 160 * u, 156 * u, 34 * u, 16 * u)
  g.fill()
  g.restore()
  // 小鳍
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#b8d8f5'
    g.save()
    g.translate(140 * u, (128 + d * 52) * u)
    g.rotate(d * (0.6 + sway * 0.1))
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-12 * u, d * 16 * u, -2 * u, d * 26 * u)
    g.quadraticCurveTo(10 * u, d * 16 * u, 11 * u, d * 3 * u)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  })
  // 嘟嘴
  g.fillStyle = '#f0a8b8'
  g.beginPath(); g.arc(202 * u, 128 * u, 9 * u, 0, Math.PI * 2); g.fill()
  g.strokeStyle = OUTLINE
  g.stroke()
  // 吐泡泡
  g.strokeStyle = OUTLINE
  g.lineWidth = 4 * u
  ;[[222, 108, 7], [234, 90, 5]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u + sw * 0.4, r * u, 0, Math.PI * 2); g.stroke()
  })
  // 大眼睛
  eye(g, 172 * u, 104 * u, 14 * u)
  eye(g, 172 * u, 152 * u, 14 * u)
  cheek(g, 190 * u, 146 * u, 7 * u)
  cheek(g, 190 * u, 110 * u, 7 * u)
  glint(g, 128 * u, 100 * u, 22 * u, 9 * u, -0.3)
}

// ---------- 🐢 小乌龟 ----------
export function drawTurtle (g, S, sway) {
  const u = S / 256
  const paddle = sway * 0.16
  pen(g, S)
  // 四肢
  const limb = (x, y, ang) => {
    g.save()
    g.translate(x * u, y * u)
    g.rotate(ang + (y < 128 ? -paddle : paddle))
    g.fillStyle = '#a5d986'
    ell(g, 0, 0, 24 * u, 12 * u)
    g.fill()
    g.stroke()
    g.restore()
  }
  limb(94, 80, -0.85)
  limb(94, 176, 0.85)
  limb(176, 76, 0.85)
  limb(176, 180, -0.85)
  // 尾巴
  g.fillStyle = '#a5d986'
  g.beginPath()
  g.moveTo(70 * u, 120 * u)
  g.quadraticCurveTo(46 * u, (128 + sway * 5) * u, 70 * u, 136 * u)
  g.closePath()
  g.fill()
  g.stroke()
  // 头
  g.fillStyle = '#a5d986'
  ell(g, 198 * u, 128 * u, 27 * u, 21 * u)
  g.fill()
  g.stroke()
  eye(g, 206 * u, 117 * u, 8 * u)
  eye(g, 206 * u, 139 * u, 8 * u)
  g.strokeStyle = OUTLINE
  g.lineWidth = 4 * u
  g.beginPath(); g.arc(212 * u, 128 * u, 5 * u, -0.5, 0.5); g.stroke()
  // 壳（亮绿 + 奶油缘）
  pen(g, S)
  g.fillStyle = '#d8eec2'
  g.beginPath(); g.arc(128 * u, 128 * u, 66 * u, 0, Math.PI * 2); g.fill()
  g.stroke()
  g.fillStyle = '#6fbf5a'
  g.beginPath(); g.arc(128 * u, 128 * u, 52 * u, 0, Math.PI * 2); g.fill()
  g.stroke()
  // 壳纹（简洁六角 + 辐条）
  g.strokeStyle = 'rgba(52,90,40,0.55)'
  g.lineWidth = 3.5 * u
  g.beginPath()
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26
    const px = 128 * u + Math.cos(a) * 24 * u
    const py = 128 * u + Math.sin(a) * 24 * u
    i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)
  }
  g.stroke()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26
    g.beginPath()
    g.moveTo(128 * u + Math.cos(a) * 24 * u, 128 * u + Math.sin(a) * 24 * u)
    g.lineTo(128 * u + Math.cos(a) * 49 * u, 128 * u + Math.sin(a) * 49 * u)
    g.stroke()
  }
  glint(g, 108 * u, 104 * u, 20 * u, 9 * u, -0.35)
}

// ---------- 🐸 小青蛙（替代蝌蚪） ----------
export function drawFrog (g, S, sway) {
  const u = S / 256
  const kick = sway * 0.25
  pen(g, S)
  // 后腿（蹬水）
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(86 * u, (128 + d * 34) * u)
    g.rotate(d * (2.4 + kick))
    g.fillStyle = '#8fd873'
    ell(g, 0, 0, 26 * u, 11 * u)
    g.fill()
    g.stroke()
    // 蹼
    g.fillStyle = '#a5e888'
    g.beginPath()
    g.moveTo(22 * u, 0)
    g.lineTo(40 * u, -8 * u)
    g.lineTo(40 * u, 8 * u)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  })
  // 前腿（小短手）
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(168 * u, (128 + d * 40) * u)
    g.rotate(d * 0.8)
    g.fillStyle = '#8fd873'
    ell(g, 0, 0, 14 * u, 8 * u)
    g.fill()
    g.stroke()
    g.restore()
  })
  // 身体
  g.fillStyle = '#7ccb5f'
  ell(g, 132 * u, 128 * u, 58 * u, 48 * u)
  g.fill()
  g.stroke()
  g.save()
  g.clip()
  g.fillStyle = 'rgba(60,120,40,0.22)'
  ell(g, 132 * u, 170 * u, 60 * u, 22 * u)
  g.fill()
  // 背上斑点
  g.fillStyle = 'rgba(60,130,45,0.5)'
  ;[[112, 112, 7], [140, 100, 5], [118, 146, 5]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 头顶泡泡眼（青蛙标志）
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#7ccb5f'
    g.beginPath()
    g.arc(172 * u, (128 + d * 30) * u, 20 * u, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    eye(g, 174 * u, (128 + d * 30) * u, 12 * u)
  })
  cheek(g, 186 * u, 108 * u, 6 * u)
  cheek(g, 186 * u, 148 * u, 6 * u)
  // 呆萌笑
  g.strokeStyle = OUTLINE
  g.lineWidth = 4.5 * u
  g.beginPath(); g.arc(186 * u, 128 * u, 9 * u, -0.9, 0.9); g.stroke()
  glint(g, 116 * u, 102 * u, 20 * u, 8 * u, -0.3)
}

// ---------- 🦐 小粉虾 ----------
export function drawShrimp (g, S, sway) {
  const u = S / 256
  pen(g, S)
  g.save()
  g.translate(128 * u, 122 * u)
  const R = 54 * u
  const a0 = -0.72 * Math.PI
  const a1 = 0.42 * Math.PI
  // 短触须
  g.strokeStyle = OUTLINE
  g.lineWidth = 4 * u
  const hx = Math.cos(a0) * R
  const hy = Math.sin(a0) * R
  ;[-1, 1].forEach((d, i) => {
    g.beginPath()
    g.moveTo(hx, hy - 6 * u)
    g.quadraticCurveTo(hx - 30 * u, hy - (26 + i * 10) * u + sway * 8 * u, hx - (48 + i * 10) * u, hy - (10 + d * 14) * u + sway * 10 * u)
    g.stroke()
  })
  // 身体：描边带 + 珊瑚粉填充带
  g.strokeStyle = OUTLINE
  g.lineWidth = 52 * u
  g.lineCap = 'round'
  g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke()
  g.strokeStyle = '#ff8f70'
  g.lineWidth = 42 * u
  g.beginPath(); g.arc(0, 0, R, a0, a1); g.stroke()
  // 虾节
  g.strokeStyle = 'rgba(200,80,50,0.5)'
  g.lineWidth = 4.5 * u
  for (let i = 1; i <= 4; i++) {
    const a = a0 + (a1 - a0) * (i / 5)
    g.save()
    g.translate(Math.cos(a) * R, Math.sin(a) * R)
    g.rotate(a)
    g.beginPath()
    g.moveTo(-17 * u, 0)
    g.lineTo(17 * u, 0)
    g.stroke()
    g.restore()
  }
  // 尾扇
  const ta = a1 + 0.16
  g.save()
  g.translate(Math.cos(ta) * R, Math.sin(ta) * R)
  g.rotate(ta + Math.PI / 2)
  g.fillStyle = '#ffb090'
  pen(g, S)
  ;[-1, 1].forEach(s => {
    g.beginPath()
    g.moveTo(0, -4 * u)
    g.quadraticCurveTo(s * 22 * u, 10 * u, s * 26 * u, 32 * u + sway * s * 4 * u)
    g.quadraticCurveTo(s * 6 * u, 26 * u, 0, 30 * u)
    g.closePath()
    g.fill()
    g.stroke()
  })
  g.restore()
  // 头部高光 + 眼睛
  glint(g, hx - 4 * u, hy - 10 * u, 14 * u, 7 * u, -0.4)
  eye(g, hx - 10 * u, hy - 14 * u, 8 * u)
  eye(g, hx + 12 * u, hy - 16 * u, 8 * u)
  cheek(g, hx - 20 * u, hy + 4 * u, 5 * u)
  g.restore()
}

// ---------- 🎏 小锦鲤 ----------
export function drawKoi (g, S, sway) {
  const u = S / 256
  const sw = sway * 16 * u
  pen(g, S)
  // 单飘尾
  g.fillStyle = '#fff2e2'
  g.beginPath()
  g.moveTo(98 * u, 116 * u)
  g.quadraticCurveTo(52 * u, 100 * u + sw, 30 * u, 82 * u + sw * 1.5)
  g.quadraticCurveTo(48 * u, 128 * u + sw * 0.5, 30 * u, 172 * u + sw * 1.3)
  g.quadraticCurveTo(52 * u, 154 * u + sw, 98 * u, 140 * u)
  g.closePath()
  g.fill()
  g.stroke()
  // 修长身体
  g.fillStyle = '#fdf6ec'
  g.beginPath()
  g.moveTo(212 * u, 128 * u)
  g.bezierCurveTo(212 * u, 102 * u, 178 * u, 94 * u, 150 * u, 96 * u)
  g.bezierCurveTo(112 * u, 100 * u, 92 * u, 118 * u, 92 * u, 128 * u)
  g.bezierCurveTo(92 * u, 138 * u, 112 * u, 156 * u, 150 * u, 160 * u)
  g.bezierCurveTo(178 * u, 162 * u, 212 * u, 154 * u, 212 * u, 128 * u)
  g.closePath()
  g.fill()
  g.stroke()
  // 橙斑（裁剪）
  g.save()
  g.beginPath()
  g.moveTo(212 * u, 128 * u)
  g.bezierCurveTo(212 * u, 102 * u, 178 * u, 94 * u, 150 * u, 96 * u)
  g.bezierCurveTo(112 * u, 100 * u, 92 * u, 118 * u, 92 * u, 128 * u)
  g.bezierCurveTo(92 * u, 138 * u, 112 * u, 156 * u, 150 * u, 160 * u)
  g.bezierCurveTo(178 * u, 162 * u, 212 * u, 154 * u, 212 * u, 128 * u)
  g.closePath()
  g.clip()
  g.fillStyle = '#ff9552'
  ell(g, 124 * u, 146 * u, 24 * u, 16 * u)
  g.fill()
  ell(g, 166 * u, 102 * u, 20 * u, 13 * u)
  g.fill()
  g.fillStyle = 'rgba(200,120,60,0.18)'
  ell(g, 152 * u, 164 * u, 58 * u, 18 * u)
  g.fill()
  g.restore()
  // 丹顶
  g.fillStyle = '#f05038'
  g.beginPath(); g.arc(186 * u, 116 * u, 10 * u, 0, Math.PI * 2); g.fill()
  g.strokeStyle = OUTLINE
  g.lineWidth = 4 * u
  g.stroke()
  // 侧鳍
  pen(g, S)
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#ffe0c2'
    g.save()
    g.translate(154 * u, (128 + d * 30) * u)
    g.rotate(d * (0.55 + sway * 0.1))
    g.beginPath()
    g.moveTo(0, 0)
    g.quadraticCurveTo(-12 * u, d * 18 * u, -2 * u, d * 28 * u)
    g.quadraticCurveTo(9 * u, d * 16 * u, 10 * u, d * 3 * u)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  })
  eye(g, 190 * u, 112 * u, 10 * u)
  eye(g, 190 * u, 144 * u, 10 * u)
  cheek(g, 204 * u, 122 * u, 5 * u)
  cheek(g, 204 * u, 134 * u, 5 * u)
  glint(g, 156 * u, 102 * u, 24 * u, 8 * u, -0.2)
}

// ---------- 🦀 小螃蟹 ----------
export function drawCrab (g, S, sway) {
  const u = S / 256
  const open = sway * 4 * u
  pen(g, S)
  // 六条腿
  g.strokeStyle = OUTLINE
  g.lineWidth = 12 * u
  for (let i = 0; i < 3; i++) {
    ;[-1, 1].forEach(d => {
      const bx = 112 * u - i * 20 * u
      const by = (128 + d * 38) * u
      g.beginPath()
      g.moveTo(bx, by)
      g.quadraticCurveTo(bx - 12 * u, by + d * 20 * u, bx - 16 * u + sway * d * 4 * u, by + d * 34 * u)
      g.stroke()
    })
  }
  g.strokeStyle = '#ff7a52'
  g.lineWidth = 7 * u
  for (let i = 0; i < 3; i++) {
    ;[-1, 1].forEach(d => {
      const bx = 112 * u - i * 20 * u
      const by = (128 + d * 38) * u
      g.beginPath()
      g.moveTo(bx, by)
      g.quadraticCurveTo(bx - 12 * u, by + d * 20 * u, bx - 16 * u + sway * d * 4 * u, by + d * 34 * u)
      g.stroke()
    })
  }
  // 钳臂 + 圆钳（两瓣圆润钳指）
  ;[-1, 1].forEach(d => {
    const ax = 180 * u
    const ay = (128 + d * 44) * u
    g.strokeStyle = OUTLINE
    g.lineWidth = 17 * u
    g.beginPath()
    g.moveTo(150 * u, (128 + d * 28) * u)
    g.quadraticCurveTo(166 * u, (128 + d * 42) * u, ax, ay)
    g.stroke()
    g.strokeStyle = '#ff7a52'
    g.lineWidth = 11 * u
    g.beginPath()
    g.moveTo(150 * u, (128 + d * 28) * u)
    g.quadraticCurveTo(166 * u, (128 + d * 42) * u, ax, ay)
    g.stroke()
    pen(g, S)
    g.fillStyle = '#ff9568'
    ell(g, ax + 10 * u, ay - d * 6 * u - open * d, 15 * u, 11 * u)
    g.fill()
    g.stroke()
    ell(g, ax + 12 * u, ay + d * 8 * u + open * d, 12 * u, 9 * u)
    g.fill()
    g.stroke()
  })
  // 壳身
  g.fillStyle = '#ff7a52'
  ell(g, 126 * u, 128 * u, 56 * u, 44 * u)
  g.fill()
  g.stroke()
  g.save()
  g.clip()
  g.fillStyle = 'rgba(200,60,25,0.25)'
  ell(g, 126 * u, 166 * u, 58 * u, 20 * u)
  g.fill()
  g.restore()
  // 眼柄 + 大眼
  ;[-1, 1].forEach(d => {
    g.strokeStyle = OUTLINE
    g.lineWidth = 5 * u
    g.beginPath()
    g.moveTo(168 * u, (128 + d * 14) * u)
    g.lineTo(182 * u, (128 + d * 20) * u)
    g.stroke()
    eye(g, 188 * u, (128 + d * 22) * u, 10 * u)
  })
  cheek(g, 168 * u, 112 * u, 6 * u)
  cheek(g, 168 * u, 144 * u, 6 * u)
  // 小嘴
  g.strokeStyle = OUTLINE
  g.lineWidth = 4 * u
  g.beginPath(); g.arc(174 * u, 128 * u, 6 * u, -0.7, 0.7); g.stroke()
  glint(g, 108 * u, 106 * u, 22 * u, 9 * u, -0.3)
}

// ---------- 注册表 ----------
export const CREATURES = [
  { key: 'goldfish',   name: '红金鱼', draw: drawGoldfish,   r: 32, speed: 26, spin: 1.0, tint: '#ffe4cc', line: '#e0703f' },
  { key: 'bubblefish', name: '泡泡鱼', draw: drawBubblefish, r: 30, speed: 20, spin: 0.8, tint: '#ddeeff', line: '#5f92c8' },
  { key: 'turtle',     name: '小乌龟', draw: drawTurtle,     r: 33, speed: 10, spin: 0.5, tint: '#e4f4d4', line: '#5d9c42' },
  { key: 'frog',       name: '小青蛙', draw: drawFrog,       r: 28, speed: 42, spin: 1.6, tint: '#e0f5d0', line: '#58a83c' },
  { key: 'shrimp',     name: '小粉虾', draw: drawShrimp,     r: 27, speed: 32, spin: 1.4, tint: '#ffe6da', line: '#e0704f' },
  { key: 'koi',        name: '小锦鲤', draw: drawKoi,        r: 31, speed: 30, spin: 0.9, tint: '#fff4e4', line: '#d9926a' },
  { key: 'crab',       name: '小螃蟹', draw: drawCrab,       r: 30, speed: 22, spin: 1.2, tint: '#ffe2d4', line: '#d05a30', sideways: true }
]
