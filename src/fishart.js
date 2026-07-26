// =============================================================
// 捞鱼趣 v4 — 写实卡通风（抓大鹅式）海洋物件 16 种
// 俯视、朝右；draw(g, S, sway)；渐变塑体积 + 细描边 + 半透鳍
// =============================================================

// ---------- 通用工具 ----------
function ell (g, x, y, rx, ry, rot) {
  g.save()
  g.translate(x, y)
  if (rot) g.rotate(rot)
  g.scale(rx / ry, 1)
  g.beginPath()
  g.arc(0, 0, ry, 0, Math.PI * 2)
  g.restore()
}
// 三段径向渐变（左上受光）
function vol (g, x, y, r, c0, c1, c2) {
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.15)
  gr.addColorStop(0, c0)
  gr.addColorStop(0.55, c1)
  gr.addColorStop(1, c2)
  return gr
}
// 写实小眼：深瞳 + 双高光 + 细环
function reye (g, x, y, r) {
  g.fillStyle = '#20150e'
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.35)'
  g.lineWidth = r * 0.22
  g.beginPath(); g.arc(x, y, r * 0.82, 0, Math.PI * 2); g.stroke()
  g.fillStyle = '#ffffff'
  g.beginPath(); g.arc(x - r * 0.3, y - r * 0.35, r * 0.32, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(x + r * 0.25, y + r * 0.3, r * 0.14, 0, Math.PI * 2); g.fill()
}
function glint (g, x, y, rx, ry, rot, a) {
  g.save()
  g.translate(x, y)
  g.rotate(rot || -0.5)
  g.scale(rx / ry, 1)
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, ry)
  gr.addColorStop(0, 'rgba(255,255,255,' + (a || 0.5) + ')')
  gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr
  g.beginPath(); g.arc(0, 0, ry, 0, Math.PI * 2); g.fill()
  g.restore()
}
function cheek (g, x, y, r) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, 'rgba(255,120,120,0.4)')
  gr.addColorStop(1, 'rgba(255,120,120,0)')
  g.fillStyle = gr
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
}
// 标准鱼身路径（吻端 nose→尾柄 back，宽 w）
function fishPath (g, u, nose, back, w) {
  const mid = (nose + back) / 2
  g.beginPath()
  g.moveTo(nose * u, 128 * u)
  g.bezierCurveTo(nose * u, (128 - w * 0.85) * u, (mid + 18) * u, (128 - w) * u, mid * u, (128 - w) * u)
  g.bezierCurveTo((back + 22) * u, (128 - w * 0.72) * u, back * u, (128 - w * 0.3) * u, back * u, 128 * u)
  g.bezierCurveTo(back * u, (128 + w * 0.3) * u, (back + 22) * u, (128 + w * 0.72) * u, mid * u, (128 + w) * u)
  g.bezierCurveTo((mid + 18) * u, (128 + w) * u, nose * u, (128 + w * 0.85) * u, nose * u, 128 * u)
  g.closePath()
}
// 鳞片纹
function scales (g, u, cx, cy, color, rows, cols, r0) {
  g.strokeStyle = color
  g.lineWidth = 2 * u
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const x = (cx - 16 + j * 16 + (i % 2) * 8) * u
      const y = (cy - (rows - 1) * 7 + i * 14) * u
      g.beginPath()
      g.arc(x, y, r0 * u, 0.25 * Math.PI, 0.75 * Math.PI)
      g.stroke()
    }
  }
}
// 半透鳍（带鳍条）
function fin (g, u, x, y, rot, len, wid, rgba0, rgba1, rays) {
  g.save()
  g.translate(x * u, y * u)
  g.rotate(rot)
  const gr = g.createLinearGradient(0, 0, len * u, 0)
  gr.addColorStop(0, rgba0)
  gr.addColorStop(1, rgba1)
  g.fillStyle = gr
  g.beginPath()
  g.moveTo(0, -wid * 0.25 * u)
  g.quadraticCurveTo(len * 0.6 * u, -wid * u, len * u, -wid * 0.35 * u)
  g.quadraticCurveTo(len * 0.85 * u, wid * 0.35 * u, 0, wid * 0.35 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(120,60,20,0.22)'
  g.lineWidth = 1.6 * u
  for (let i = 0; i < rays; i++) {
    const t = (i + 1) / (rays + 1)
    g.beginPath()
    g.moveTo(2 * u, 0)
    g.quadraticCurveTo(len * 0.55 * u, -wid * u * (t - 0.35), len * 0.95 * u, -wid * u * (t * 0.8 - 0.35))
    g.stroke()
  }
  g.restore()
}

// ---------- 🐠 红金鱼（琉金） ----------
export function drawGoldfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 15 * u
  // 双飘尾（半透，带鳍条）
  const lobe = (dir) => {
    const gr = g.createLinearGradient(105 * u, 128 * u, 24 * u, 128 * u)
    gr.addColorStop(0, 'rgba(240,100,35,0.9)')
    gr.addColorStop(1, 'rgba(255,170,110,0.4)')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(106 * u, (128 + dir * 10) * u)
    g.quadraticCurveTo(54 * u, (128 + dir * 30) * u + sw, 26 * u, (128 + dir * 62) * u + sw * 1.6)
    g.quadraticCurveTo(42 * u, (128 + dir * 32) * u + sw, 46 * u, (128 + dir * 14) * u + sw * 0.5)
    g.quadraticCurveTo(72 * u, (128 + dir * 8) * u, 100 * u, 128 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(190,75,20,0.35)'
    g.lineWidth = 1.8 * u
    for (let i = 1; i <= 3; i++) {
      g.beginPath()
      g.moveTo(100 * u, 128 * u + dir * 6 * u)
      g.quadraticCurveTo(60 * u, (128 + dir * (12 + i * 8)) * u + sw, (32 + i * 4) * u, (128 + dir * (30 + i * 10)) * u + sw * 1.4)
      g.stroke()
    }
  }
  lobe(-1); lobe(1)
  // 身体
  fishPath(g, u, 212, 96, 46)
  g.fillStyle = vol(g, 150 * u, 122 * u, 62 * u, '#ffc888', '#ff8636', '#c8500f')
  g.fill()
  g.strokeStyle = 'rgba(140,55,10,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  fishPath(g, u, 212, 96, 46)
  g.clip()
  // 底部暗面 + 白肚
  g.fillStyle = 'rgba(150,55,8,0.28)'
  ell(g, 152 * u, 172 * u, 66 * u, 24 * u)
  g.fill()
  g.fillStyle = 'rgba(255,235,205,0.55)'
  ell(g, 166 * u, 160 * u, 36 * u, 13 * u)
  g.fill()
  // 背脊高光带
  g.fillStyle = 'rgba(255,235,190,0.4)'
  ell(g, 158 * u, 96 * u, 44 * u, 10 * u, 0.08)
  g.fill()
  scales(g, u, 150, 122, 'rgba(150,60,15,0.18)', 3, 5, 7)
  g.restore()
  // 背鳍（俯视中脊）
  g.fillStyle = 'rgba(240,110,45,0.65)'
  ell(g, 146 * u, 128 * u, 30 * u, 5 * u)
  g.fill()
  // 侧鳍
  fin(g, u, 152, 86, -1.85 - sway * 0.1, 30, 16, 'rgba(255,140,70,0.75)', 'rgba(255,190,140,0.35)', 3)
  fin(g, u, 152, 170, 1.85 + sway * 0.1, 30, 16, 'rgba(255,140,70,0.75)', 'rgba(255,190,140,0.35)', 3)
  // 眼睛
  reye(g, 184 * u, 105 * u, 9 * u)
  reye(g, 184 * u, 151 * u, 9 * u)
  cheek(g, 202 * u, 116 * u, 8 * u)
  cheek(g, 202 * u, 140 * u, 8 * u)
  g.strokeStyle = 'rgba(140,55,10,0.6)'
  g.lineWidth = 3.5 * u
  g.beginPath(); g.arc(210 * u, 128 * u, 5 * u, -0.6, 0.6); g.stroke()
  glint(g, 150 * u, 98 * u, 30 * u, 11 * u, -0.15, 0.45)
}

// ---------- 🎏 小锦鲤（红白） ----------
export function drawKoi (g, S, sway) {
  drawKoiBase(g, S, sway, {
    body: ['#fffdf6', '#f7ecda', '#d8c3a4'],
    patch: '#e8502e',
    patch2: '#2c2a28',
    tail0: 'rgba(250,240,225,0.9)',
    tail1: 'rgba(255,150,110,0.4)',
    sparkle: false
  })
}
// ---------- ✨ 黄金锦鲤（稀有） ----------
export function drawGoldenKoi (g, S, sway) {
  drawKoiBase(g, S, sway, {
    body: ['#fff3c8', '#ffd25e', '#cf9a1c'],
    patch: '#f0a018',
    patch2: '#e87f22',
    tail0: 'rgba(255,220,120,0.95)',
    tail1: 'rgba(255,240,180,0.45)',
    sparkle: true
  })
}
function drawKoiBase (g, S, sway, cfg) {
  const u = S / 256
  const sw = sway * 16 * u
  // 单飘尾
  const gr = g.createLinearGradient(100 * u, 128 * u, 26 * u, 128 * u)
  gr.addColorStop(0, cfg.tail0)
  gr.addColorStop(1, cfg.tail1)
  g.fillStyle = gr
  g.beginPath()
  g.moveTo(100 * u, 116 * u)
  g.quadraticCurveTo(54 * u, 100 * u + sw, 30 * u, 82 * u + sw * 1.5)
  g.quadraticCurveTo(48 * u, 128 * u + sw * 0.5, 30 * u, 172 * u + sw * 1.3)
  g.quadraticCurveTo(54 * u, 154 * u + sw, 100 * u, 140 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(160,110,60,0.3)'
  g.lineWidth = 1.8 * u
  ;[-1, 0, 1].forEach(d => {
    g.beginPath()
    g.moveTo(96 * u, (128 + d * 8) * u)
    g.quadraticCurveTo(58 * u, (118 + d * 22) * u + sw, 36 * u, (104 + d * 34) * u + sw * 1.3)
    g.stroke()
  })
  // 修长身体
  fishPath(g, u, 214, 94, 36)
  g.fillStyle = vol(g, 154 * u, 122 * u, 62 * u, cfg.body[0], cfg.body[1], cfg.body[2])
  g.fill()
  g.strokeStyle = 'rgba(120,90,50,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  fishPath(g, u, 214, 94, 36)
  g.clip()
  // 红斑（软边）
  const patch = (x, y, rx, ry, c) => {
    const pg = g.createRadialGradient(x * u, y * u, 1, x * u, y * u, Math.max(rx, ry) * u)
    pg.addColorStop(0, c)
    pg.addColorStop(0.82, c)
    pg.addColorStop(1, c + '00')
    g.fillStyle = pg
    ell(g, x * u, y * u, rx * u, ry * u)
    g.fill()
  }
  patch(128, 142, 26, 18, cfg.patch)
  patch(172, 104, 22, 15, cfg.patch)
  patch(148, 118, 9, 7, cfg.patch2)
  g.fillStyle = 'rgba(120,90,50,0.16)'
  ell(g, 154 * u, 158 * u, 60 * u, 16 * u)
  g.fill()
  scales(g, u, 150, 124, 'rgba(140,105,60,0.15)', 3, 5, 6)
  g.restore()
  // 金色闪光
  if (cfg.sparkle) {
    g.fillStyle = 'rgba(255,255,240,0.9)'
    ;[[150, 108, 6], [178, 136, 4.5], [122, 128, 4]].forEach(([x, y, r]) => {
      g.save()
      g.translate(x * u, y * u)
      g.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const rr = i % 2 === 0 ? r * u : r * 0.32 * u
        i === 0 ? g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
      }
      g.closePath()
      g.fill()
      g.restore()
    })
  }
  // 触须（锦鲤特征）
  g.strokeStyle = 'rgba(120,90,50,0.55)'
  g.lineWidth = 2.2 * u
  g.beginPath(); g.moveTo(210 * u, 136 * u); g.quadraticCurveTo(220 * u, 142 * u, 218 * u, 150 * u); g.stroke()
  g.beginPath(); g.moveTo(210 * u, 120 * u); g.quadraticCurveTo(220 * u, 114 * u, 218 * u, 106 * u); g.stroke()
  // 侧鳍
  fin(g, u, 158, 94, -1.9 - sway * 0.1, 26, 13, 'rgba(250,225,195,0.8)', 'rgba(255,200,150,0.3)', 3)
  fin(g, u, 158, 162, 1.9 + sway * 0.1, 26, 13, 'rgba(250,225,195,0.8)', 'rgba(255,200,150,0.3)', 3)
  reye(g, 190 * u, 111 * u, 7.5 * u)
  reye(g, 190 * u, 145 * u, 7.5 * u)
  glint(g, 158 * u, 100 * u, 28 * u, 9 * u, -0.12, 0.5)
}

// ---------- 🐟 小丑鱼（侧视经典造型，一眼认出的 Nemo 形） ----------
export function drawClownfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 10 * u
  const dark = 'rgba(35,25,20,0.85)'
  // 尾鳍（扇形，黑边）
  g.fillStyle = '#ff8c3a'
  g.beginPath()
  g.moveTo(92 * u, 128 * u)
  g.quadraticCurveTo(58 * u, (100 + 0) * u + sw, 42 * u, (92 + 0) * u + sw * 1.3)
  g.quadraticCurveTo(56 * u, 128 * u + sw * 0.4, 42 * u, 164 * u + sw * 1.2)
  g.quadraticCurveTo(58 * u, 156 * u + sw, 92 * u, 128 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = dark
  g.lineWidth = 4.5 * u
  g.stroke()
  // 身体（圆润三角，头大尾细）
  const body = () => {
    g.beginPath()
    g.moveTo(214 * u, 126 * u)
    g.bezierCurveTo(206 * u, 92 * u, 172 * u, 72 * u, 138 * u, 80 * u)
    g.bezierCurveTo(108 * u, 88 * u, 90 * u, 112 * u, 88 * u, 128 * u)
    g.bezierCurveTo(90 * u, 146 * u, 108 * u, 170 * u, 140 * u, 176 * u)
    g.bezierCurveTo(174 * u, 182 * u, 206 * u, 160 * u, 214 * u, 130 * u)
    g.closePath()
  }
  body()
  g.fillStyle = vol(g, 150 * u, 110 * u, 70 * u, '#ffb266', '#ff7f2e', '#d15410')
  g.fill()
  g.strokeStyle = dark
  g.lineWidth = 4.5 * u
  g.stroke()
  g.save()
  body()
  g.clip()
  // 三道白带（黑边，标志性）
  const band = (x, w, curve) => {
    g.fillStyle = '#fdf8f0'
    g.beginPath()
    g.moveTo((x - w) * u, 62 * u)
    g.quadraticCurveTo((x - w - curve) * u, 128 * u, (x - w) * u, 190 * u)
    g.lineTo((x + w) * u, 190 * u)
    g.quadraticCurveTo((x + w - curve) * u, 128 * u, (x + w) * u, 62 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = dark
    g.lineWidth = 3.5 * u
    g.stroke()
  }
  band(178, 10, 14)
  band(136, 13, 6)
  band(100, 8, -4)
  // 底部暗面
  g.fillStyle = 'rgba(140,60,10,0.25)'
  ell(g, 150 * u, 176 * u, 66 * u, 22 * u)
  g.fill()
  g.restore()
  // 背鳍（顶部，黑边）
  g.fillStyle = '#ff9a4a'
  g.beginPath()
  g.moveTo(118 * u, 86 * u)
  g.quadraticCurveTo(140 * u, (58 - sw / u) * u, 172 * u, 78 * u)
  g.quadraticCurveTo(146 * u, 76 * u, 122 * u, 92 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = dark
  g.lineWidth = 4 * u
  g.stroke()
  // 胸鳍（身侧一片）
  g.save()
  g.translate(150 * u, 138 * u)
  g.rotate(0.5 + sway * 0.12)
  g.fillStyle = '#ff9a4a'
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(-8 * u, 22 * u, 6 * u, 34 * u)
  g.quadraticCurveTo(16 * u, 18 * u, 14 * u, 2 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = dark
  g.lineWidth = 3.5 * u
  g.stroke()
  g.restore()
  // 单只大眼（侧视）+ 嘴
  reye(g, 188 * u, 108 * u, 11 * u)
  cheek(g, 200 * u, 130 * u, 7 * u)
  g.strokeStyle = dark
  g.lineWidth = 3.5 * u
  g.beginPath(); g.arc(208 * u, 138 * u, 7 * u, 0.5, 1.8); g.stroke()
  glint(g, 148 * u, 92 * u, 30 * u, 10 * u, -0.2, 0.45)
}

// ---------- 🎐 小水母（半透伞盖 + 飘带触手） ----------
export function drawJellyfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 12 * u
  // 长触手（4 根细飘带）
  g.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 20
    g.strokeStyle = i % 2 ? 'rgba(220,140,190,0.55)' : 'rgba(180,120,200,0.5)'
    g.lineWidth = 4 * u
    g.beginPath()
    g.moveTo((128 + off) * u, 138 * u)
    g.quadraticCurveTo((128 + off + sw / u * (i % 2 ? 1 : -1)) * u, 172 * u, (128 + off * 1.4) * u + sw * (i % 2 ? 1.4 : -1.2), 208 * u)
    g.stroke()
  }
  // 短褶皱裙边（4 片）
  for (let i = 0; i < 4; i++) {
    const off = (i - 1.5) * 22
    g.fillStyle = 'rgba(240,180,220,0.6)'
    g.beginPath()
    g.moveTo((116 + off) * u, 136 * u)
    g.quadraticCurveTo((128 + off) * u, (158 + Math.abs(sw / u) * 0.6) * u, (140 + off) * u, 136 * u)
    g.closePath()
    g.fill()
  }
  // 伞盖（半透明穹顶 + 波浪缘）
  const dome = () => {
    g.beginPath()
    g.moveTo(74 * u, 128 * u)
    g.bezierCurveTo(74 * u, 74 * u, 100 * u, 56 * u, 128 * u, 56 * u)
    g.bezierCurveTo(156 * u, 56 * u, 182 * u, 74 * u, 182 * u, 128 * u)
    // 波浪下缘（3 个圆弧）
    g.quadraticCurveTo(168 * u, 122 * u, 155 * u, 132 * u)
    g.quadraticCurveTo(141 * u, 122 * u, 128 * u, 132 * u)
    g.quadraticCurveTo(114 * u, 122 * u, 101 * u, 132 * u)
    g.quadraticCurveTo(88 * u, 122 * u, 74 * u, 128 * u)
    g.closePath()
  }
  dome()
  g.save()
  g.globalAlpha = 0.88
  g.fillStyle = vol(g, 112 * u, 88 * u, 66 * u, '#ffd9ec', '#e8a8cc', '#b070a0')
  g.fill()
  g.restore()
  g.strokeStyle = 'rgba(150,90,130,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  dome()
  g.clip()
  // 内部发光 + 纵向纹
  g.fillStyle = 'rgba(255,240,250,0.5)'
  ell(g, 128 * u, 94 * u, 34 * u, 22 * u)
  g.fill()
  g.strokeStyle = 'rgba(180,110,160,0.3)'
  g.lineWidth = 2 * u
  ;[-24, 0, 24].forEach(off => {
    g.beginPath()
    g.moveTo((128 + off) * u, 64 * u)
    g.quadraticCurveTo((128 + off * 1.3) * u, 100 * u, (128 + off * 1.1) * u, 128 * u)
    g.stroke()
  })
  g.restore()
  // 小脸
  reye(g, 112 * u, 106 * u, 7 * u)
  reye(g, 144 * u, 106 * u, 7 * u)
  cheek(g, 100 * u, 118 * u, 6 * u)
  cheek(g, 156 * u, 118 * u, 6 * u)
  g.strokeStyle = 'rgba(150,90,130,0.6)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(128 * u, 116 * u, 6 * u, 0.2, Math.PI - 0.2); g.stroke()
  glint(g, 106 * u, 78 * u, 20 * u, 10 * u, -0.4, 0.6)
}

// ---------- 🫧 泡泡鱼（银蓝小胖鱼） ----------
export function drawBubblefish (g, S, sway) {
  const u = S / 256
  const sw = sway * 12 * u
  const lobe = (dir) => {
    g.fillStyle = 'rgba(150,190,230,0.75)'
    g.beginPath()
    g.moveTo(98 * u, (128 + dir * 6) * u)
    g.quadraticCurveTo(60 * u, (128 + dir * 18) * u + sw, 48 * u, (128 + dir * 40) * u + sw * 1.4)
    g.quadraticCurveTo(72 * u, (128 + dir * 26) * u + sw, 92 * u, (128 + dir * 14) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(70,110,160,0.35)'
    g.lineWidth = 1.8 * u
    g.stroke()
  }
  lobe(-1); lobe(1)
  g.beginPath()
  g.arc(148 * u, 128 * u, 56 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 148 * u, 124 * u, 60 * u, '#e8f4ff', '#a4c9ea', '#5d8cbc')
  g.fill()
  g.strokeStyle = 'rgba(60,95,140,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  g.beginPath(); g.arc(148 * u, 128 * u, 56 * u, 0, Math.PI * 2); g.clip()
  g.fillStyle = 'rgba(50,85,130,0.2)'
  ell(g, 148 * u, 172 * u, 60 * u, 22 * u)
  g.fill()
  g.fillStyle = 'rgba(255,255,255,0.5)'
  ell(g, 158 * u, 152 * u, 30 * u, 12 * u)
  g.fill()
  scales(g, u, 146, 120, 'rgba(70,110,160,0.18)', 3, 5, 6)
  g.restore()
  fin(g, u, 144, 80, -1.8 - sway * 0.1, 24, 12, 'rgba(160,200,240,0.8)', 'rgba(200,230,255,0.3)', 3)
  fin(g, u, 144, 176, 1.8 + sway * 0.1, 24, 12, 'rgba(160,200,240,0.8)', 'rgba(200,230,255,0.3)', 3)
  // 嘟嘴 + 泡泡
  g.fillStyle = '#e8a8b8'
  g.beginPath(); g.arc(202 * u, 128 * u, 8 * u, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(150,90,110,0.6)'
  g.lineWidth = 2 * u
  g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.7)'
  g.lineWidth = 2.5 * u
  ;[[220, 108, 7], [232, 90, 5]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u + sw * 0.4, r * u, 0, Math.PI * 2); g.stroke()
  })
  reye(g, 172 * u, 106 * u, 10 * u)
  reye(g, 172 * u, 150 * u, 10 * u)
  cheek(g, 190 * u, 142 * u, 7 * u)
  cheek(g, 190 * u, 114 * u, 7 * u)
  glint(g, 132 * u, 100 * u, 22 * u, 9 * u, -0.3, 0.55)
}

// ---------- 🐢 小海龟 ----------
export function drawTurtle (g, S, sway) {
  const u = S / 256
  const paddle = sway * 0.16
  const limb = (x, y, ang) => {
    g.save()
    g.translate(x * u, y * u)
    g.rotate(ang + (y < 128 ? -paddle : paddle))
    ell(g, 0, 0, 25 * u, 12 * u)
    g.fillStyle = vol(g, -4 * u, -3 * u, 22 * u, '#b8dc96', '#8cba68', '#5d8842')
    g.fill()
    g.strokeStyle = 'rgba(60,100,40,0.5)'
    g.lineWidth = 2.5 * u
    g.stroke()
    // 鳍状纹
    g.strokeStyle = 'rgba(60,100,40,0.3)'
    g.lineWidth = 1.8 * u
    g.beginPath(); g.moveTo(-10 * u, -4 * u); g.lineTo(16 * u, -3 * u); g.stroke()
    g.beginPath(); g.moveTo(-10 * u, 4 * u); g.lineTo(16 * u, 3 * u); g.stroke()
    g.restore()
  }
  limb(94, 80, -0.85)
  limb(94, 176, 0.85)
  limb(176, 76, 0.85)
  limb(176, 180, -0.85)
  g.fillStyle = '#8cba68'
  g.beginPath()
  g.moveTo(70 * u, 120 * u)
  g.quadraticCurveTo(46 * u, (128 + sway * 5) * u, 70 * u, 136 * u)
  g.closePath()
  g.fill()
  // 头
  ell(g, 198 * u, 128 * u, 27 * u, 21 * u)
  g.fillStyle = vol(g, 192 * u, 122 * u, 26 * u, '#c2e2a0', '#96c472', '#638e48')
  g.fill()
  g.strokeStyle = 'rgba(60,100,40,0.5)'
  g.lineWidth = 2.5 * u
  g.stroke()
  reye(g, 206 * u, 117 * u, 6.5 * u)
  reye(g, 206 * u, 139 * u, 6.5 * u)
  g.strokeStyle = 'rgba(60,100,40,0.55)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(212 * u, 128 * u, 5 * u, -0.5, 0.5); g.stroke()
  // 壳：奶油缘 + 主壳
  g.beginPath(); g.arc(128 * u, 128 * u, 66 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 118 * u, 118 * u, 70 * u, '#f0e8c8', '#ddd0a4', '#b0a276')
  g.fill()
  g.strokeStyle = 'rgba(90,80,50,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  // 缘板刻痕
  g.strokeStyle = 'rgba(120,105,65,0.4)'
  g.lineWidth = 2 * u
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    g.beginPath()
    g.moveTo(128 * u + Math.cos(a) * 56 * u, 128 * u + Math.sin(a) * 56 * u)
    g.lineTo(128 * u + Math.cos(a) * 65 * u, 128 * u + Math.sin(a) * 65 * u)
    g.stroke()
  }
  g.beginPath(); g.arc(128 * u, 128 * u, 54 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 116 * u, 114 * u, 58 * u, '#a4d078', '#6ea84c', '#3f7030')
  g.fill()
  g.strokeStyle = 'rgba(50,85,35,0.6)'
  g.lineWidth = 2.5 * u
  g.stroke()
  // 盾板纹（中六角+辐条）+ 每块高光
  g.strokeStyle = 'rgba(38,66,26,0.55)'
  g.lineWidth = 3 * u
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
    g.lineTo(128 * u + Math.cos(a) * 51 * u, 128 * u + Math.sin(a) * 51 * u)
    g.stroke()
    // 高光点
    const ha = a + Math.PI / 6
    g.fillStyle = 'rgba(220,245,190,0.35)'
    ell(g, 128 * u + Math.cos(ha) * 38 * u - 3 * u, 128 * u + Math.sin(ha) * 38 * u - 3 * u, 7 * u, 4 * u, ha)
    g.fill()
  }
  glint(g, 108 * u, 102 * u, 22 * u, 9 * u, -0.35, 0.4)
}

// ---------- 🐸 小青蛙 ----------
export function drawFrog (g, S, sway) {
  const u = S / 256
  const kick = sway * 0.25
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(86 * u, (128 + d * 34) * u)
    g.rotate(d * (2.4 + kick))
    ell(g, 0, 0, 26 * u, 11 * u)
    g.fillStyle = vol(g, -5 * u, -4 * u, 24 * u, '#b0e088', '#7fc058', '#4f8c34')
    g.fill()
    g.strokeStyle = 'rgba(60,110,40,0.5)'
    g.lineWidth = 2.5 * u
    g.stroke()
    g.fillStyle = 'rgba(160,220,120,0.9)'
    g.beginPath()
    g.moveTo(22 * u, 0)
    g.lineTo(42 * u, -9 * u)
    g.lineTo(42 * u, 9 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(60,110,40,0.45)'
    g.stroke()
    g.restore()
  })
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(168 * u, (128 + d * 40) * u)
    g.rotate(d * 0.8)
    ell(g, 0, 0, 14 * u, 8 * u)
    g.fillStyle = '#8cc862'
    g.fill()
    g.strokeStyle = 'rgba(60,110,40,0.45)'
    g.lineWidth = 2.2 * u
    g.stroke()
    g.restore()
  })
  // 身体
  ell(g, 132 * u, 128 * u, 58 * u, 48 * u)
  g.fillStyle = vol(g, 120 * u, 116 * u, 62 * u, '#a8dc80', '#74b850', '#457e2c')
  g.fill()
  g.strokeStyle = 'rgba(55,100,35,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  ell(g, 132 * u, 128 * u, 58 * u, 48 * u)
  g.clip()
  g.fillStyle = 'rgba(45,85,28,0.25)'
  ell(g, 132 * u, 168 * u, 60 * u, 20 * u)
  g.fill()
  g.fillStyle = 'rgba(50,95,32,0.45)'
  ;[[110, 112, 7], [138, 100, 5], [116, 146, 5], [148, 138, 4]].forEach(([x, y, r]) => {
    ell(g, x * u, y * u, r * 1.3 * u, r * u, 0.4)
    g.fill()
  })
  g.restore()
  // 泡泡眼（金瞳横条瞳孔 = 真实蛙眼）
  ;[-1, 1].forEach(d => {
    g.beginPath()
    g.arc(172 * u, (128 + d * 30) * u, 20 * u, 0, Math.PI * 2)
    g.fillStyle = vol(g, 168 * u, (124 + d * 30) * u, 22 * u, '#b8e494', '#7fc058', '#4f8c34')
    g.fill()
    g.strokeStyle = 'rgba(55,100,35,0.5)'
    g.lineWidth = 2.5 * u
    g.stroke()
    // 金瞳
    g.fillStyle = '#f0c040'
    g.beginPath(); g.arc(174 * u, (128 + d * 30) * u, 11 * u, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(120,80,20,0.5)'
    g.lineWidth = 1.5 * u
    g.stroke()
    g.fillStyle = '#1c1208'
    ell(g, 174 * u, (128 + d * 30) * u, 4 * u, 9 * u, 0)
    g.fill()
    g.fillStyle = 'rgba(255,255,255,0.85)'
    g.beginPath(); g.arc(170 * u, (123 + d * 30) * u, 3 * u, 0, Math.PI * 2); g.fill()
  })
  cheek(g, 190 * u, 112 * u, 6 * u)
  cheek(g, 190 * u, 144 * u, 6 * u)
  g.strokeStyle = 'rgba(50,90,30,0.6)'
  g.lineWidth = 3.5 * u
  g.beginPath(); g.arc(188 * u, 128 * u, 8 * u, -0.9, 0.9); g.stroke()
  glint(g, 116 * u, 102 * u, 20 * u, 8 * u, -0.3, 0.4)
}

// ---------- 🦀 小螃蟹 ----------
export function drawCrab (g, S, sway) {
  const u = S / 256
  const open = sway * 4 * u
  // 腿（两节，带关节）
  for (let i = 0; i < 3; i++) {
    ;[-1, 1].forEach(d => {
      const bx = 112 - i * 20
      const by = 128 + d * 38
      const mx = bx - 10
      const my = by + d * 18
      const ex = bx - 16 + sway * d * 4
      const ey = by + d * 34
      g.strokeStyle = '#c14a1c'
      g.lineWidth = 8 * u
      g.lineCap = 'round'
      g.beginPath(); g.moveTo(bx * u, by * u); g.lineTo(mx * u, my * u); g.stroke()
      g.lineWidth = 6 * u
      g.beginPath(); g.moveTo(mx * u, my * u); g.lineTo(ex * u, ey * u); g.stroke()
      g.strokeStyle = 'rgba(255,170,120,0.5)'
      g.lineWidth = 2.5 * u
      g.beginPath(); g.moveTo(bx * u, by * u); g.lineTo(mx * u, my * u); g.stroke()
    })
  }
  // 钳
  ;[-1, 1].forEach(d => {
    const ax = 180
    const ay = 128 + d * 44
    g.strokeStyle = '#c14a1c'
    g.lineWidth = 12 * u
    g.beginPath()
    g.moveTo(150 * u, (128 + d * 28) * u)
    g.quadraticCurveTo(166 * u, (128 + d * 42) * u, ax * u, ay * u)
    g.stroke()
    // 大螯（两瓣）
    ell(g, (ax + 10) * u, ay * u - d * 6 * u - open * d, 16 * u, 12 * u, d * 0.3)
    g.fillStyle = vol(g, (ax + 6) * u, (ay - 8) * u, 18 * u, '#ff9d68', '#ee6b35', '#b8431a')
    g.fill()
    g.strokeStyle = 'rgba(140,50,15,0.55)'
    g.lineWidth = 2.5 * u
    g.stroke()
    ell(g, (ax + 13) * u, ay * u + d * 8 * u + open * d, 12 * u, 8 * u, d * 0.5)
    g.fillStyle = '#ee6b35'
    g.fill()
    g.stroke()
    // 螯上锯齿点
    g.fillStyle = 'rgba(140,50,15,0.4)'
    ;[0, 1, 2].forEach(i => {
      g.beginPath(); g.arc((ax + 4 + i * 8) * u, (ay - d * 12) * u - open * d, 1.8 * u, 0, Math.PI * 2); g.fill()
    })
  })
  // 壳身
  ell(g, 126 * u, 128 * u, 56 * u, 44 * u)
  g.fillStyle = vol(g, 114 * u, 116 * u, 58 * u, '#ff9963', '#ee6b35', '#b8431a')
  g.fill()
  g.strokeStyle = 'rgba(140,50,15,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  ell(g, 126 * u, 128 * u, 56 * u, 44 * u)
  g.clip()
  g.fillStyle = 'rgba(150,55,18,0.28)'
  ell(g, 126 * u, 162 * u, 58 * u, 20 * u)
  g.fill()
  // 壳面颗粒
  g.fillStyle = 'rgba(255,190,150,0.35)'
  ;[[104, 112, 3], [128, 104, 2.5], [148, 116, 3], [114, 134, 2.5], [140, 138, 3]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 眼柄 + 眼
  ;[-1, 1].forEach(d => {
    g.strokeStyle = '#c14a1c'
    g.lineWidth = 4.5 * u
    g.beginPath()
    g.moveTo(168 * u, (128 + d * 14) * u)
    g.lineTo(182 * u, (128 + d * 20) * u)
    g.stroke()
    reye(g, 186 * u, (128 + d * 22) * u, 7.5 * u)
  })
  cheek(g, 166 * u, 112 * u, 5 * u)
  cheek(g, 166 * u, 144 * u, 5 * u)
  glint(g, 108 * u, 106 * u, 22 * u, 9 * u, -0.3, 0.4)
}

// ---------- 🐙 小章鱼 ----------
export function drawOctopus (g, S, sway) {
  const u = S / 256
  // 八条触手（波浪摆动 + 吸盘点）
  for (let i = 0; i < 8; i++) {
    const spread = (i - 3.5) / 3.5           // -1..1
    const baseA = Math.PI * 0.5 + spread * 1.15  // 朝下扇形（画布下方=身后）
    const bx = 128 * u + Math.cos(baseA + Math.PI) * -20 * u
    const wob = sway * 10 * u * (i % 2 === 0 ? 1 : -1)
    const x0 = 128 * u + spread * 34 * u
    const y0 = 150 * u
    const x1 = x0 + spread * 30 * u + wob * 0.4
    const y1 = 195 * u
    const x2 = x0 + spread * 48 * u + wob
    const y2 = 226 * u
    g.strokeStyle = '#b06090'
    g.lineWidth = 13 * u
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo(x1, y1, x2, y2)
    g.stroke()
    g.strokeStyle = 'rgba(230,160,205,0.75)'
    g.lineWidth = 6 * u
    g.beginPath()
    g.moveTo(x0, y0 + 4 * u)
    g.quadraticCurveTo(x1, y1, x2, y2)
    g.stroke()
    // 吸盘
    g.fillStyle = 'rgba(255,225,245,0.8)'
    ;[0.45, 0.7, 0.92].forEach(t => {
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2
      const py = (1 - t) * (1 - t) * (y0 + 4 * u) + 2 * (1 - t) * t * y1 + t * t * y2
      g.beginPath(); g.arc(px, py, (3.4 - t * 1.6) * u, 0, Math.PI * 2); g.fill()
    })
  }
  // 圆脑袋
  ell(g, 128 * u, 108 * u, 56 * u, 52 * u)
  g.fillStyle = vol(g, 114 * u, 94 * u, 62 * u, '#f0b8dc', '#cf82b4', '#96517e')
  g.fill()
  g.strokeStyle = 'rgba(120,60,100,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  ell(g, 128 * u, 108 * u, 56 * u, 52 * u)
  g.clip()
  g.fillStyle = 'rgba(120,55,95,0.25)'
  ell(g, 128 * u, 148 * u, 58 * u, 20 * u)
  g.fill()
  // 头顶斑点
  g.fillStyle = 'rgba(150,80,125,0.4)'
  ;[[100, 84, 4], [128, 72, 5], [154, 86, 4], [112, 104, 3]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 大圆眼（章鱼眼横瞳）
  ;[-1, 1].forEach(d => {
    g.beginPath()
    g.arc((128 + d * 26) * u, 122 * u, 13 * u, 0, Math.PI * 2)
    g.fillStyle = '#fdf2f8'
    g.fill()
    g.strokeStyle = 'rgba(120,60,100,0.45)'
    g.lineWidth = 2 * u
    g.stroke()
    g.fillStyle = '#2a1420'
    ell(g, (128 + d * 26) * u, 122 * u, 8 * u, 5.5 * u)
    g.fill()
    g.fillStyle = '#ffffff'
    g.beginPath(); g.arc((124 + d * 26) * u, 118 * u, 2.6 * u, 0, Math.PI * 2); g.fill()
  })
  cheek(g, 96 * u, 132 * u, 7 * u)
  cheek(g, 160 * u, 132 * u, 7 * u)
  g.strokeStyle = 'rgba(120,60,100,0.55)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(128 * u, 138 * u, 6 * u, 0.2, Math.PI - 0.2); g.stroke()
  glint(g, 106 * u, 84 * u, 22 * u, 10 * u, -0.35, 0.5)
}

// ---------- 🐡 小河豚（sway=1 之外另有充气帧，见注册表） ----------
export function drawPuffer (g, S, sway, inflated) {
  const u = S / 256
  if (!inflated) {
    // 常态：椭圆小胖鱼 + 短刺
    const lobe = (dir) => {
      g.fillStyle = 'rgba(240,185,90,0.85)'
      g.beginPath()
      g.moveTo(96 * u, (128 + dir * 5) * u)
      g.quadraticCurveTo(66 * u, (128 + dir * 16) * u + sway * 8 * u, 56 * u, (128 + dir * 32) * u + sway * 12 * u)
      g.quadraticCurveTo(76 * u, (128 + dir * 20) * u, 92 * u, (128 + dir * 11) * u)
      g.closePath()
      g.fill()
    }
    lobe(-1); lobe(1)
    ell(g, 144 * u, 128 * u, 54 * u, 44 * u)
    g.fillStyle = vol(g, 130 * u, 114 * u, 58 * u, '#ffe9a0', '#f0bb44', '#c08a1e')
    g.fill()
    g.strokeStyle = 'rgba(150,105,25,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    g.save()
    ell(g, 144 * u, 128 * u, 54 * u, 44 * u)
    g.clip()
    g.fillStyle = 'rgba(150,100,20,0.22)'
    ell(g, 144 * u, 162 * u, 56 * u, 18 * u)
    g.fill()
    g.fillStyle = 'rgba(120,80,18,0.4)'
    ;[[120, 106, 4], [146, 98, 4.5], [168, 110, 4], [132, 124, 3.5]].forEach(([x, y, r]) => {
      g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
    })
    g.restore()
    // 短刺
    g.strokeStyle = 'rgba(150,105,25,0.55)'
    g.lineWidth = 2.5 * u
    for (let i = 0; i < 9; i++) {
      const a = -2.6 + i * 0.35
      const px = 144 * u + Math.cos(a) * 52 * u
      const py = 128 * u + Math.sin(a) * 42 * u
      g.beginPath()
      g.moveTo(px, py)
      g.lineTo(px + Math.cos(a) * 7 * u, py + Math.sin(a) * 7 * u)
      g.stroke()
    }
    reye(g, 180 * u, 110 * u, 8.5 * u)
    reye(g, 180 * u, 146 * u, 8.5 * u)
    g.strokeStyle = 'rgba(150,105,25,0.6)'
    g.lineWidth = 3 * u
    g.beginPath(); g.arc(196 * u, 128 * u, 5 * u, -0.6, 0.6); g.stroke()
    glint(g, 128 * u, 102 * u, 24 * u, 9 * u, -0.2, 0.5)
    return
  }
  // 充气态：大圆球 + 长刺 + 惊讶脸
  const cx2 = 132 * u, cy2 = 128 * u, R2 = 72 * u
  g.strokeStyle = 'rgba(150,105,25,0.6)'
  g.lineWidth = 4 * u
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    g.beginPath()
    g.moveTo(cx2 + Math.cos(a) * R2 * 0.94, cy2 + Math.sin(a) * R2 * 0.94)
    g.lineTo(cx2 + Math.cos(a) * (R2 + 16 * u), cy2 + Math.sin(a) * (R2 + 16 * u))
    g.stroke()
  }
  g.beginPath(); g.arc(cx2, cy2, R2, 0, Math.PI * 2)
  g.fillStyle = vol(g, cx2 - 18 * u, cy2 - 20 * u, R2 * 1.1, '#ffe9a0', '#f0bb44', '#c08a1e')
  g.fill()
  g.strokeStyle = 'rgba(150,105,25,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  g.beginPath(); g.arc(cx2, cy2, R2, 0, Math.PI * 2); g.clip()
  g.fillStyle = 'rgba(255,250,225,0.6)'
  ell(g, cx2 + 10 * u, cy2 + 34 * u, 48 * u, 24 * u)
  g.fill()
  g.fillStyle = 'rgba(120,80,18,0.4)'
  ;[[104, 96, 5], [140, 84, 5.5], [172, 100, 5], [112, 126, 4]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 惊讶眼 + O 嘴
  reye(g, 168 * u, 106 * u, 10 * u)
  reye(g, 168 * u, 150 * u, 10 * u)
  g.fillStyle = '#5a3a10'
  g.beginPath(); g.arc(196 * u, 128 * u, 7 * u, 0, Math.PI * 2); g.fill()
  glint(g, 112 * u, 96 * u, 26 * u, 11 * u, -0.25, 0.5)
}

// ---------- 🌊 小海马（竖直姿态） ----------
export function drawSeahorse (g, S, sway) {
  const u = S / 256
  const sw = sway * 8 * u
  // 背鳍（振动）
  g.fillStyle = 'rgba(255,200,110,0.65)'
  g.beginPath()
  g.moveTo(108 * u, 108 * u)
  g.quadraticCurveTo((88 - sw / u) * u, 128 * u, 106 * u, 152 * u)
  g.quadraticCurveTo(98 * u, 128 * u, 108 * u, 108 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(190,130,40,0.35)'
  g.lineWidth = 1.6 * u
  g.stroke()
  // 身体 S 形（头右上，尾下卷）
  g.fillStyle = vol(g, 130 * u, 100 * u, 80 * u, '#ffd98c', '#f0a83c', '#c07c1a')
  g.beginPath()
  g.moveTo(150 * u, 62 * u)                        // 头顶
  g.quadraticCurveTo(186 * u, 66 * u, 184 * u, 88 * u)   // 吻部上缘
  g.quadraticCurveTo(182 * u, 100 * u, 160 * u, 102 * u)
  g.quadraticCurveTo(168 * u, 128 * u, 158 * u, 158 * u) // 肚
  g.quadraticCurveTo(150 * u, 186 * u, 132 * u, 196 * u) // 尾干
  g.quadraticCurveTo(112 * u, 204 * u, 112 * u, 188 * u)
  g.quadraticCurveTo(112 * u, 176 * u, 126 * u, 176 * u) // 尾卷内钩
  g.quadraticCurveTo(134 * u, 174 * u, 132 * u, 162 * u)
  g.quadraticCurveTo(126 * u, 132 * u, 122 * u, 108 * u)
  g.quadraticCurveTo(118 * u, 78 * u, 150 * u, 62 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(170,110,30,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 体环纹
  g.strokeStyle = 'rgba(170,110,30,0.35)'
  g.lineWidth = 2 * u
  for (let i = 0; i < 6; i++) {
    const y = 108 + i * 15
    g.beginPath()
    g.moveTo((120 + i) * u, y * u)
    g.quadraticCurveTo(142 * u, (y + 4) * u, (162 - i * 2) * u, y * u)
    g.stroke()
  }
  // 冠 + 吻
  g.strokeStyle = 'rgba(170,110,30,0.6)'
  g.lineWidth = 3 * u
  g.beginPath(); g.moveTo(146 * u, 60 * u); g.lineTo(140 * u, 48 * u); g.stroke()
  g.beginPath(); g.moveTo(156 * u, 60 * u); g.lineTo(158 * u, 47 * u); g.stroke()
  // 眼
  reye(g, 158 * u, 82 * u, 7 * u)
  cheek(g, 172 * u, 92 * u, 5 * u)
  glint(g, 138 * u, 84 * u, 14 * u, 22 * u, 0.15, 0.4)
}

// ---------- 🐚 粉贝壳（sway: -1闭 0半开 1全开含珍珠） ----------
export function drawShell (g, S, sway) {
  const u = S / 256
  const openK = (sway + 1) / 2   // 0..1
  const gap = openK * 20 * u
  // 下壳
  const half = (flip, lift) => {
    g.save()
    g.translate(128 * u, 150 * u)
    g.scale(1, flip)
    g.translate(0, -lift)
    g.fillStyle = vol(g, -14 * u, -50 * u, 80 * u, '#ffd9e2', '#f5a8bc', '#cc7690')
    g.beginPath()
    g.moveTo(-58 * u, 0)
    g.quadraticCurveTo(-62 * u, -58 * u, 0, -74 * u)
    g.quadraticCurveTo(62 * u, -58 * u, 58 * u, 0)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(160,85,110,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    // 放射棱
    g.strokeStyle = 'rgba(160,85,110,0.35)'
    g.lineWidth = 2.2 * u
    for (let i = -3; i <= 3; i++) {
      g.beginPath()
      g.moveTo(i * 6 * u, -4 * u)
      g.quadraticCurveTo(i * 12 * u, -34 * u, i * 15 * u, -62 * u)
      g.stroke()
    }
    // 边缘波齿高光
    g.strokeStyle = 'rgba(255,235,242,0.7)'
    g.lineWidth = 2.5 * u
    g.beginPath()
    g.moveTo(-52 * u, -8 * u)
    g.quadraticCurveTo(-56 * u, -52 * u, 0, -66 * u)
    g.stroke()
    g.restore()
  }
  half(1, 0)          // 下壳
  // 开口内里 + 珍珠
  if (openK > 0.15) {
    g.fillStyle = '#fff4e8'
    ell(g, 128 * u, (128 - gap / u / 2) * u, 46 * u, gap * 0.55 + 6 * u)
    g.fill()
    if (openK > 0.6) {
      const px = 128 * u, py = (126 - gap / u / 2) * u
      g.beginPath(); g.arc(px, py, 11 * u, 0, Math.PI * 2)
      g.fillStyle = vol(g, px - 3 * u, py - 4 * u, 12 * u, '#ffffff', '#f0e8f5', '#c8b8cc')
      g.fill()
      glint(g, px - 3 * u, py - 4 * u, 4 * u, 3 * u, 0, 0.9)
    }
  }
  half(-1, gap)       // 上壳（抬起）
  glint(g, 100 * u, 86 * u, 22 * u, 9 * u, -0.4, 0.45)
}

// ---------- ⭐ 小海星 ----------
export function drawStarfish (g, S, sway) {
  const u = S / 256
  const cx = 128 * u, cy = 128 * u
  const R = 84 * u, r = 34 * u
  g.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2 + sway * 0.05
    const rr = i % 2 === 0 ? R : r
    const px = cx + Math.cos(a) * rr
    const py = cy + Math.sin(a) * rr
    if (i === 0) g.moveTo(px, py)
    else {
      const pa = ((i - 0.5) / 10) * Math.PI * 2 - Math.PI / 2 + sway * 0.05
      const pr = (rr === R ? r : R) * 1.02
      g.quadraticCurveTo(cx + Math.cos(pa) * pr, cy + Math.sin(pa) * pr, px, py)
    }
  }
  g.closePath()
  g.fillStyle = vol(g, cx - 20 * u, cy - 24 * u, R * 1.05, '#ffc180', '#f08a3c', '#c05e18')
  g.fill()
  g.strokeStyle = 'rgba(150,70,20,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  // 臂上颗粒
  g.fillStyle = 'rgba(255,220,180,0.55)'
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2
    ;[0.35, 0.55, 0.75].forEach(t => {
      g.beginPath()
      g.arc(cx + Math.cos(a) * R * t, cy + Math.sin(a) * R * t, (4 - t * 2.4) * u, 0, Math.PI * 2)
      g.fill()
    })
  }
  // 中心小脸
  reye(g, (128 - 12) * u, 122 * u, 5.5 * u)
  reye(g, (128 + 12) * u, 122 * u, 5.5 * u)
  cheek(g, 108 * u, 134 * u, 5 * u)
  cheek(g, 148 * u, 134 * u, 5 * u)
  g.strokeStyle = 'rgba(150,70,20,0.6)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(128 * u, 134 * u, 6 * u, 0.2, Math.PI - 0.2); g.stroke()
  glint(g, 108 * u, 100 * u, 18 * u, 8 * u, -0.4, 0.45)
}

// ---------- 🐟 小蓝鱼（沙丁小鱼） ----------
export function drawBluefish (g, S, sway) {
  const u = S / 256
  const sw = sway * 10 * u
  // 分叉尾
  g.fillStyle = 'rgba(140,180,215,0.85)'
  g.beginPath()
  g.moveTo(96 * u, 128 * u)
  g.lineTo(58 * u, (104 + 0) * u + sw)
  g.quadraticCurveTo(72 * u, 128 * u, 58 * u, 152 * u + sw)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(70,110,150,0.4)'
  g.lineWidth = 2 * u
  g.stroke()
  // 流线身体
  fishPath(g, u, 206, 92, 30)
  g.fillStyle = vol(g, 150 * u, 118 * u, 56 * u, '#e4f2fc', '#a9cbe4', '#6a92b8')
  g.fill()
  g.strokeStyle = 'rgba(70,110,150,0.45)'
  g.lineWidth = 2.5 * u
  g.stroke()
  g.save()
  fishPath(g, u, 206, 92, 30)
  g.clip()
  // 深色背线
  g.fillStyle = 'rgba(60,95,135,0.5)'
  ell(g, 150 * u, 102 * u, 56 * u, 10 * u, 0.05)
  g.fill()
  // 银亮侧线
  g.fillStyle = 'rgba(255,255,255,0.65)'
  ell(g, 152 * u, 130 * u, 48 * u, 5 * u, 0.03)
  g.fill()
  g.restore()
  fin(g, u, 150, 108, -1.9, 16, 8, 'rgba(170,205,235,0.8)', 'rgba(210,235,255,0.3)', 2)
  fin(g, u, 150, 148, 1.9, 16, 8, 'rgba(170,205,235,0.8)', 'rgba(210,235,255,0.3)', 2)
  reye(g, 184 * u, 116 * u, 7.5 * u)
  reye(g, 184 * u, 140 * u, 7.5 * u)
  glint(g, 150 * u, 108 * u, 22 * u, 7 * u, -0.1, 0.5)
}

// ---------- 🦐 小粉虾 ----------
export function drawShrimp (g, S, sway) {
  const u = S / 256
  g.save()
  g.translate(128 * u, 122 * u)
  const R = 54 * u
  const a0 = -0.72 * Math.PI
  const a1 = 0.42 * Math.PI
  const hx = Math.cos(a0) * R
  const hy = Math.sin(a0) * R
  // 长触须
  g.strokeStyle = 'rgba(200,90,60,0.5)'
  g.lineWidth = 2.5 * u
  ;[-1, 1].forEach((d, i) => {
    g.beginPath()
    g.moveTo(hx, hy - 6 * u)
    g.quadraticCurveTo(hx - 34 * u, hy - (28 + i * 10) * u + sway * 8 * u, hx - (58 + i * 10) * u, hy - (8 + d * 16) * u + sway * 10 * u)
    g.stroke()
  })
  // 身体弧带（外深内浅 = 体积）
  g.lineCap = 'round'
  ;[['rgba(220,100,70,0.95)', 46], ['#ff9d80', 36], ['rgba(255,200,180,0.9)', 18]].forEach(([c, w]) => {
    g.strokeStyle = c
    g.lineWidth = w * u
    g.beginPath()
    g.arc(0, 0, R, a0, a1)
    g.stroke()
  })
  // 节间线（略弯，更真实）
  g.strokeStyle = 'rgba(190,75,45,0.55)'
  g.lineWidth = 2.6 * u
  for (let i = 1; i <= 5; i++) {
    const a = a0 + (a1 - a0) * (i / 6)
    g.save()
    g.translate(Math.cos(a) * R, Math.sin(a) * R)
    g.rotate(a)
    g.beginPath()
    g.arc(0, -26 * u, 30 * u, 0.9, Math.PI - 0.9)
    g.stroke()
    g.restore()
  }
  // 游泳足（细密）
  g.strokeStyle = 'rgba(255,160,130,0.75)'
  g.lineWidth = 2.2 * u
  for (let i = 0; i < 6; i++) {
    const a = a0 + (a1 - a0) * (0.24 + i * 0.12)
    const px = Math.cos(a) * (R + 16 * u)
    const py = Math.sin(a) * (R + 16 * u)
    g.beginPath()
    g.moveTo(px, py)
    g.quadraticCurveTo(px + 3 * u, py + 8 * u, px + 5 * u, py + 13 * u + sway * 2.5 * u)
    g.stroke()
  }
  // 尾扇（层叠）
  const ta = a1 + 0.16
  g.save()
  g.translate(Math.cos(ta) * R, Math.sin(ta) * R)
  g.rotate(ta + Math.PI / 2)
  ;[[0, 1], [-0.45, 0.85], [0.45, 0.85]].forEach(([off, sc]) => {
    g.fillStyle = 'rgba(255,150,120,0.85)'
    g.save()
    g.rotate(off)
    g.scale(sc, sc)
    g.beginPath()
    g.moveTo(0, -2 * u)
    g.quadraticCurveTo(14 * u, 12 * u, 10 * u, 32 * u + sway * 3 * u)
    g.quadraticCurveTo(0, 26 * u, -10 * u, 32 * u + sway * 3 * u)
    g.quadraticCurveTo(-14 * u, 12 * u, 0, -2 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(200,85,55,0.4)'
    g.lineWidth = 1.8 * u
    g.stroke()
    g.restore()
  })
  g.restore()
  // 头部
  glint(g, hx - 4 * u, hy - 10 * u, 13 * u, 7 * u, -0.4, 0.45)
  g.fillStyle = '#1c0f0a'
  g.beginPath(); g.arc(hx - 9 * u, hy - 13 * u, 4.5 * u, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(hx + 11 * u, hy - 15 * u, 4.5 * u, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.8)'
  g.beginPath(); g.arc(hx - 10.5 * u, hy - 14.5 * u, 1.6 * u, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(hx + 9.5 * u, hy - 16.5 * u, 1.6 * u, 0, Math.PI * 2); g.fill()
  g.restore()
}

// =============================================================
// 注册表：tier 决定数量；行为标记控制游动方式
// count: 每种数量  r: 命中半径  speed: 游速
// =============================================================
export const CREATURES = [
  // —— 大件 ×6 ——
  { key: 'turtle',    name: '小海龟', draw: drawTurtle,    count: 6, r: 36, speed: 6, spin: 0.32, tint: '#e4f4d4', line: '#5d9c42' },
  { key: 'octopus',   name: '小章鱼', draw: drawOctopus,   count: 6, r: 38, speed: 8, spin: 0.42, tint: '#f8e4f0', line: '#b06090' },
  { key: 'puffer',    name: '小河豚', draw: drawPuffer,    count: 6, r: 34, speed: 9, spin: 0.5, tint: '#fdf2d0', line: '#c08a1e', inflate: true },
  // —— 中件 ×9 ——
  { key: 'goldfish',  name: '红金鱼', draw: drawGoldfish,  count: 9, r: 30, speed: 12, spin: 0.55, tint: '#ffe4cc', line: '#e0703f' },
  { key: 'koi',       name: '小锦鲤', draw: drawKoi,       count: 9, r: 31, speed: 12, spin: 0.5, tint: '#fff4e4', line: '#d9926a' },
  { key: 'clownfish', name: '小丑鱼', draw: drawClownfish, count: 9, r: 29, speed: 13, spin: 0.6, tint: '#ffe8d2', line: '#e0602a' },
  { key: 'bubblefish', name: '泡泡鱼', draw: drawBubblefish, count: 9, r: 29, speed: 10, spin: 0.45, tint: '#e4f0fc', line: '#5f92c8' },
  { key: 'crab',      name: '小螃蟹', draw: drawCrab,      count: 9, r: 30, speed: 10, spin: 0.6, tint: '#ffe2d4', line: '#d05a30', sideways: true },
  { key: 'frog',      name: '小青蛙', draw: drawFrog,      count: 9, r: 28, speed: 16, spin: 0.85, tint: '#e0f5d0', line: '#58a83c' },
  { key: 'seahorse',  name: '小海马', draw: drawSeahorse,  count: 9, r: 27, speed: 7, spin: 0.4, tint: '#fdedc8', line: '#c07c1a', upright: true },
  { key: 'shell',     name: '粉贝壳', draw: drawShell,     count: 9, r: 28, speed: 2,  spin: 0.2, tint: '#ffe6ec', line: '#cc7690', stationary: true },
  { key: 'starfish',  name: '小海星', draw: drawStarfish,  count: 9, r: 30, speed: 3,  spin: 0.2, tint: '#ffe8d0', line: '#c05e18', stationary: true, twirl: true },
  // —— 小件 ×12 ——
  { key: 'shrimp',    name: '小粉虾', draw: drawShrimp,    count: 12, r: 22, speed: 14, spin: 0.75, tint: '#ffe6da', line: '#e0704f' },
  { key: 'bluefish',  name: '小蓝鱼', draw: drawBluefish,  count: 12, r: 19, speed: 20, spin: 0.95, tint: '#e6f2fa', line: '#6a92b8', school: true },
  { key: 'jelly',     name: '小水母', draw: drawJellyfish, count: 12, r: 24, speed: 7, spin: 0.3, tint: '#fbe4f2', line: '#b06898', upright: true },
  // —— 彩蛋 ×3 ——
  { key: 'goldenkoi', name: '黄金锦鲤', draw: drawGoldenKoi, count: 3, r: 31, speed: 16, spin: 0.6, tint: '#fff6d4', line: '#cf9a1c', rare: true }
]
