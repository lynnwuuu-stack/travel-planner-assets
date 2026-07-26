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
// ---------- 🐠 红金鱼（琉金：圆鼓身 + 双层大飘尾） ----------
export function drawGoldfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 20 * u          // 尾尖大摆幅
  const OUT = 'rgba(170,60,15,0.5)'
  const rootX = 106
  // ===== 双层大飘尾：先画外层浅橙纱尾（半透） =====
  ;[-1, 1].forEach(dir => {
    const gr = g.createLinearGradient(rootX * u, 128 * u, 22 * u, (128 + dir * 50) * u)
    gr.addColorStop(0, 'rgba(255,150,80,0.62)')
    gr.addColorStop(1, 'rgba(255,214,168,0.22)')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(rootX * u, (128 + dir * 4) * u)
    g.quadraticCurveTo(64 * u, (128 + dir * 28) * u + sw * 0.55, 20 * u, (128 + dir * 74) * u + sw * 1.7)
    g.quadraticCurveTo(40 * u, (128 + dir * 40) * u + sw * 0.9, 46 * u, (128 + dir * 16) * u + sw * 0.35)
    g.quadraticCurveTo(74 * u, (128 + dir * 7) * u + sw * 0.1, rootX * u, (128 + dir * 4) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(230,110,45,0.28)'
    g.lineWidth = 2 * u
    g.stroke()
  })
  // 内层深橙飘尾 + 鳍条
  ;[-1, 1].forEach(dir => {
    const gr = g.createLinearGradient(rootX * u, 128 * u, 34 * u, (128 + dir * 34) * u)
    gr.addColorStop(0, 'rgba(242,92,28,0.95)')
    gr.addColorStop(1, 'rgba(255,152,92,0.5)')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(rootX * u, (128 + dir * 3) * u)
    g.quadraticCurveTo(72 * u, (128 + dir * 18) * u + sw * 0.45, 34 * u, (128 + dir * 46) * u + sw * 1.25)
    g.quadraticCurveTo(56 * u, (128 + dir * 24) * u + sw * 0.55, 68 * u, (128 + dir * 10) * u + sw * 0.2)
    g.quadraticCurveTo(88 * u, (128 + dir * 4) * u, rootX * u, (128 + dir * 3) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(200,72,20,0.32)'
    g.lineWidth = 1.8 * u
    for (let i = 1; i <= 4; i++) {
      const t = i / 5
      g.beginPath()
      g.moveTo((rootX - 2) * u, (128 + dir * 4) * u)
      g.quadraticCurveTo(
        (68 - t * 8) * u, (128 + dir * (10 + t * 40)) * u + sw * 0.6,
        (44 - t * 22) * u, (128 + dir * (24 + t * 48)) * u + sw * (1.1 + t * 0.5))
      g.stroke()
    }
  })
  // ===== 身体：头小、身圆鼓、重心靠前的近球形 =====
  const body = () => {
    g.beginPath()
    g.moveTo(214 * u, 128 * u)
    g.bezierCurveTo(215 * u, 103 * u, 197 * u, 82 * u, 170 * u, 75 * u)
    g.bezierCurveTo(139 * u, 68 * u, 110 * u, 85 * u, 103 * u, 112 * u)
    g.bezierCurveTo(100 * u, 122 * u, 100 * u, 134 * u, 103 * u, 144 * u)
    g.bezierCurveTo(110 * u, 171 * u, 139 * u, 188 * u, 170 * u, 181 * u)
    g.bezierCurveTo(197 * u, 174 * u, 215 * u, 153 * u, 214 * u, 128 * u)
    g.closePath()
  }
  body()
  g.fillStyle = vol(g, 148 * u, 120 * u, 64 * u, '#ffd9a8', '#ff7a3c', '#c8420f')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  body()
  g.clip()
  // 下侧暗面 + 白肚泛光 + 背脊高光带
  g.fillStyle = 'rgba(165,48,8,0.28)'
  ell(g, 152 * u, 178 * u, 66 * u, 26 * u)
  g.fill()
  g.fillStyle = 'rgba(255,242,222,0.55)'
  ell(g, 168 * u, 158 * u, 34 * u, 13 * u, 0.12)
  g.fill()
  g.fillStyle = 'rgba(255,226,178,0.4)'
  ell(g, 156 * u, 94 * u, 42 * u, 11 * u, 0.1)
  g.fill()
  scales(g, u, 146, 124, 'rgba(185,66,16,0.16)', 3, 4, 8)
  g.restore()
  // ===== 背鳍：中脊立起一片，随游动轻摆 =====
  const dgr = g.createLinearGradient(112 * u, 128 * u, 176 * u, 128 * u)
  dgr.addColorStop(0, 'rgba(255,150,90,0.55)')
  dgr.addColorStop(1, 'rgba(240,95,32,0.9)')
  g.fillStyle = dgr
  g.beginPath()
  g.moveTo(176 * u, 128 * u)
  g.quadraticCurveTo(150 * u, 116 * u + sw * 0.25, 112 * u, 122 * u + sw * 0.5)
  g.quadraticCurveTo(144 * u, 131 * u + sw * 0.2, 176 * u, 128 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(255,214,170,0.5)'
  g.lineWidth = 1.8 * u
  g.beginPath()
  g.moveTo(172 * u, 127 * u)
  g.quadraticCurveTo(146 * u, 118 * u + sw * 0.25, 116 * u, 122.5 * u + sw * 0.5)
  g.stroke()
  // ===== 小巧胸鳍 =====
  fin(g, u, 176, 86, -1.95 - sway * 0.14, 24, 13, 'rgba(255,140,70,0.8)', 'rgba(255,195,150,0.35)', 3)
  fin(g, u, 176, 170, 1.95 + sway * 0.14, 24, 13, 'rgba(255,140,70,0.8)', 'rgba(255,195,150,0.35)', 3)
  // ===== 大眼 + 腮红 + 小嘴 =====
  reye(g, 191 * u, 103 * u, 10 * u)
  reye(g, 191 * u, 153 * u, 10 * u)
  cheek(g, 206 * u, 114 * u, 7 * u)
  cheek(g, 206 * u, 142 * u, 7 * u)
  g.strokeStyle = 'rgba(150,52,8,0.6)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(211 * u, 128 * u, 4.5 * u, -0.65, 0.65); g.stroke()
  glint(g, 150 * u, 98 * u, 32 * u, 12 * u, -0.12, 0.45)
  glint(g, 196 * u, 112 * u, 10 * u, 6 * u, -0.3, 0.4)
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
// ---------- 🐢 小海龟（俯视：黄绿裙边 + 草绿盾板壳 + 四鳍圆头） ----------
export function drawTurtle (g, S, sway) {
  const u = S / 256
  const paddle = sway * 0.2
  const cx = 116; const cy = 128
  const OUT = 'rgba(60,100,40,0.5)'
  // 小尾巴（壳后伸出，随摆动轻扫）
  g.fillStyle = '#a9cd7e'
  g.beginPath()
  g.moveTo(58 * u, 118 * u)
  g.quadraticCurveTo(36 * u, (123 + sway * 5) * u, 27 * u, (128 + sway * 7) * u)
  g.quadraticCurveTo(36 * u, (133 + sway * 5) * u, 58 * u, 138 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 2.5 * u
  g.stroke()
  // 四片圆润小鳍（前大后小、微微外摆，基部藏进裙边）
  const flip = (bx, by, ang, len, wid) => {
    g.save()
    g.translate(bx * u, by * u)
    g.rotate(ang)
    ell(g, len * 0.55 * u, 0, len * 0.62 * u, wid * u)
    g.fillStyle = vol(g, len * 0.4 * u, -wid * 0.4 * u, len * 0.72 * u, '#d9edb2', '#a9cd7e', '#6d9a4a')
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2.6 * u
    g.stroke()
    // 鳍面高光
    g.fillStyle = 'rgba(238,250,214,0.5)'
    ell(g, len * 0.52 * u, -wid * 0.34 * u, len * 0.36 * u, wid * 0.26 * u)
    g.fill()
    g.restore()
  }
  flip(152, 83, -0.55 - paddle, 46, 15)
  flip(152, 173, 0.55 + paddle, 46, 15)
  flip(78, 95, -2.6 + paddle * 0.8, 34, 12)
  flip(78, 161, 2.6 - paddle * 0.8, 34, 12)
  // 裙边环（浅黄绿，12 片波浪缘板）
  const N = 12
  g.beginPath()
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2 + 0.13
    const a1 = ((i + 1) / N) * Math.PI * 2 + 0.13
    const am = (a0 + a1) / 2
    if (i === 0) g.moveTo((cx + Math.cos(a0) * 68) * u, (cy + Math.sin(a0) * 68) * u)
    g.quadraticCurveTo(
      (cx + Math.cos(am) * 77) * u, (cy + Math.sin(am) * 77) * u,
      (cx + Math.cos(a1) * 68) * u, (cy + Math.sin(a1) * 68) * u)
  }
  g.closePath()
  g.fillStyle = vol(g, (cx - 12) * u, (cy - 14) * u, 74 * u, '#eef4ae', '#c7dc66', '#96ad38')
  g.fill()
  g.strokeStyle = 'rgba(100,125,35,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  // 缘板间小刻痕
  g.strokeStyle = 'rgba(110,135,45,0.35)'
  g.lineWidth = 2 * u
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + 0.13
    g.beginPath()
    g.moveTo((cx + Math.cos(a) * 58) * u, (cy + Math.sin(a) * 58) * u)
    g.lineTo((cx + Math.cos(a) * 66) * u, (cy + Math.sin(a) * 66) * u)
    g.stroke()
  }
  // 主壳（饱和草绿大圆）
  g.beginPath(); g.arc(cx * u, cy * u, 54 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, (cx - 10) * u, (cy - 12) * u, 58 * u, '#93d160', '#55a634', '#2c6b20')
  g.fill()
  g.strokeStyle = 'rgba(30,75,22,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 外圈 6 块梯形盾板（粗缝分隔 + 板内高光小弧，鼓包立体感）
  const step = Math.PI / 3
  for (let i = 0; i < 6; i++) {
    const p0 = i * step - Math.PI / 6 + 0.08
    const p1 = p0 + step - 0.16
    const am = (p0 + p1) / 2
    g.beginPath()
    g.arc(cx * u, cy * u, 49 * u, p0, p1)
    g.arc(cx * u, cy * u, 26 * u, p1, p0, true)
    g.closePath()
    g.fillStyle = 'rgba(190,235,130,0.22)'
    g.fill()
    g.strokeStyle = 'rgba(25,60,18,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    g.strokeStyle = 'rgba(230,248,190,0.45)'
    g.lineWidth = 3 * u
    g.lineCap = 'round'
    g.beginPath()
    g.arc(cx * u, cy * u, 42 * u, am - 0.24, am + 0.1)
    g.stroke()
  }
  // 中央大板块（微凸 + 高光弧）
  g.beginPath(); g.arc(cx * u, cy * u, 22 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, (cx - 5) * u, (cy - 6) * u, 24 * u, '#aade78', '#6cb843', '#3a7d27')
  g.fill()
  g.strokeStyle = 'rgba(25,60,18,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.strokeStyle = 'rgba(238,252,205,0.55)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(cx * u, cy * u, 14 * u, -2.7, -1.25); g.stroke()
  // 壳面光斑（左上受光 + 壳心亮点）
  glint(g, (cx - 20) * u, (cy - 26) * u, 30 * u, 15 * u, -0.55, 0.4)
  glint(g, (cx - 4) * u, (cy - 6) * u, 9 * u, 7 * u, -0.4, 0.5)
  // 圆头从壳前伸出（随摆动轻点头）
  const hy = 128 + sway * 3
  g.beginPath(); g.arc(204 * u, hy * u, 25 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 197 * u, (hy - 8) * u, 27 * u, '#dbeeb4', '#abd07c', '#6f9c4c')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  reye(g, 209 * u, (hy - 10) * u, 7.5 * u)
  reye(g, 209 * u, (hy + 10) * u, 7.5 * u)
  // 微笑 + 小鼻孔
  g.strokeStyle = 'rgba(60,100,40,0.6)'
  g.lineWidth = 2.5 * u
  g.lineCap = 'round'
  g.beginPath(); g.arc(216 * u, hy * u, 5.5 * u, -0.75, 0.75); g.stroke()
  g.fillStyle = 'rgba(55,95,35,0.55)'
  g.beginPath(); g.arc(225 * u, (hy - 4) * u, 1.7 * u, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(225 * u, (hy + 4) * u, 1.7 * u, 0, Math.PI * 2); g.fill()
  cheek(g, 202 * u, (hy - 19) * u, 7 * u)
  cheek(g, 202 * u, (hy + 19) * u, 7 * u)
  glint(g, 196 * u, (hy - 11) * u, 13 * u, 8 * u, -0.4, 0.5)
}

// ---------- 🐸 小青蛙 ----------
// ---------- 🐸 小青蛙（俯视蹲姿：鼓眼 + Z 形蛙腿） ----------
export function drawFrog (g, S, sway) {
  const u = S / 256
  const puff = 1 + sway * 0.035          // 呼吸：身体轻微鼓起
  const OUT = 'rgba(52,98,34,0.55)'
  // ---- 后腿（两侧 Z 形蹲姿：脚蹼→小腿→大腿，层层叠出折痕） ----
  ;[-1, 1].forEach(d => {
    const ax = 112 * u; const ay = (128 + d * 78) * u   // 踝
    const tips = [[148, 64], [154, 79], [146, 94]].map(([x, dy]) => [x * u, (128 + d * dy) * u])
    // 脚蹼（三趾间蹼膜）
    g.beginPath()
    g.moveTo(ax, ay)
    g.lineTo(tips[0][0], tips[0][1])
    g.quadraticCurveTo(146 * u, (128 + d * 71) * u, tips[1][0], tips[1][1])
    g.quadraticCurveTo(144 * u, (128 + d * 86) * u, tips[2][0], tips[2][1])
    g.closePath()
    g.fillStyle = '#96cf68'
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2.5 * u
    g.stroke()
    // 三趾 + 圆趾垫
    g.lineCap = 'round'
    tips.forEach(t => {
      g.strokeStyle = '#7cbe4e'
      g.lineWidth = 6 * u
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(t[0], t[1]); g.stroke()
      g.fillStyle = '#b4e08a'
      g.beginPath(); g.arc(t[0], t[1], 4 * u, 0, Math.PI * 2); g.fill()
    })
    // 小腿（从膝盖折回向前）
    ell(g, 88 * u, (128 + d * 72) * u, 27 * u, 11 * u, d * 0.27)
    g.fillStyle = '#69ac44'
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2.5 * u
    g.stroke()
    // 大腿（粗壮，压在小腿上形成折叠）
    ell(g, 90 * u, (128 + d * 54) * u, 31 * u, 17 * u, -d * 0.45)
    g.fillStyle = vol(g, 84 * u, (128 + d * 48) * u, 30 * u, '#aede82', '#78ba50', '#4b8a30')
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 3 * u
    g.stroke()
  })
  // ---- 前爪：头前侧两只小手（掌根压在身体下） ----
  ;[-1, 1].forEach(d => {
    const py = (128 + d * 38) * u
    g.lineCap = 'round'
    ;[[224, 26], [228, 38], [222, 50]].forEach(([x, dy]) => {
      const tx = x * u; const ty = (128 + d * dy) * u
      g.strokeStyle = '#8cc65e'
      g.lineWidth = 7 * u
      g.beginPath(); g.moveTo(202 * u, py); g.lineTo(tx, ty); g.stroke()
      g.fillStyle = '#b4e08a'
      g.beginPath(); g.arc(tx, ty, 3.5 * u, 0, Math.PI * 2); g.fill()
    })
    ell(g, 200 * u, py, 13 * u, 9 * u, d * 0.5)
    g.fillStyle = '#9ed46e'
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2.5 * u
    g.stroke()
  })
  // ---- 头身一体（宽圆，头端朝右；随 sway 鼓起） ----
  const body = () => {
    g.beginPath()
    g.moveTo(210 * u, 128 * u)
    g.bezierCurveTo(210 * u, 98 * u, 184 * u, 78 * u, 150 * u, 74 * u)
    g.bezierCurveTo(102 * u, 69 * u, 48 * u, 94 * u, 48 * u, 128 * u)
    g.bezierCurveTo(48 * u, 162 * u, 102 * u, 187 * u, 150 * u, 182 * u)
    g.bezierCurveTo(184 * u, 178 * u, 210 * u, 158 * u, 210 * u, 128 * u)
    g.closePath()
  }
  g.save()
  g.translate(128 * u, 128 * u)
  g.scale(puff, puff)
  g.translate(-128 * u, -128 * u)
  body()
  g.fillStyle = vol(g, 112 * u, 110 * u, 88 * u, '#b2e284', '#7cbe50', '#4a8a2e')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  body()
  g.clip()
  // 底部暗面
  g.fillStyle = 'rgba(40,84,26,0.22)'
  ell(g, 138 * u, 170 * u, 76 * u, 26 * u)
  g.fill()
  // 浅黄绿肚边（贴轮廓一圈）
  body()
  g.strokeStyle = 'rgba(226,244,164,0.85)'
  g.lineWidth = 13 * u
  g.stroke()
  // 背部深绿斑点
  g.fillStyle = 'rgba(42,92,26,0.42)'
  ;[[96, 106, 9], [126, 92, 7], [92, 148, 8], [124, 162, 7], [146, 118, 6], [118, 132, 5]].forEach(([x, y, r]) => {
    ell(g, x * u, y * u, r * 1.25 * u, r * u, 0.5)
    g.fill()
  })
  g.restore()
  g.restore()
  // ---- 两只大鼓眼（半球凸出头顶两侧 + 大瞳孔高光） ----
  ;[-1, 1].forEach(d => {
    const ex = 162 * u; const ey = (128 + d * 47) * u
    g.beginPath(); g.arc(ex, ey, 24 * u, 0, Math.PI * 2)
    g.fillStyle = vol(g, ex - 7 * u, ey - 8 * u, 26 * u, '#c6ea98', '#84c258', '#4e8e32')
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 3 * u
    g.stroke()
    reye(g, ex + 3 * u, ey, 13 * u)
    glint(g, ex - 8 * u, ey - 9 * u, 9 * u, 6 * u, -0.4, 0.55)
  })
  // ---- 脸：鼻孔 + 宽嘴微笑 + 腮红 ----
  g.fillStyle = 'rgba(45,90,28,0.6)'
  g.beginPath(); g.arc(204 * u, 121 * u, 2 * u, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.arc(204 * u, 135 * u, 2 * u, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(50,90,30,0.6)'
  g.lineWidth = 3.5 * u
  g.lineCap = 'round'
  g.beginPath(); g.arc(186 * u, 128 * u, 14 * u, -1.0, 1.0); g.stroke()
  cheek(g, 192 * u, 107 * u, 7.5 * u)
  cheek(g, 192 * u, 149 * u, 7.5 * u)
  // 背部光泽
  glint(g, 100 * u, 98 * u, 32 * u, 13 * u, -0.35, 0.4)
}

// ---------- 🦀 小螃蟹 ----------
export function drawCrab (g, S, sway) {
  const u = S / 256
  const openK = 0.07 + sway * 0.07          // 钳子微开合 0~0.14
  const kick = sway * 4                      // 腿划水
  // 三对短粗腿（两段小弧，先画在壳后面）
  g.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    ;[-1, 1].forEach(d => {
      const bx = 90 + i * 24
      const knee = [bx - 6 + kick * d, 128 + d * 64]
      const tip = [bx - 18 + kick * d * 1.4, 128 + d * 76]
      // 第一节（粗）
      g.strokeStyle = '#cf5420'
      g.lineWidth = 11 * u
      g.beginPath()
      g.moveTo(bx * u, (128 + d * 44) * u)
      g.quadraticCurveTo((bx + 4) * u, (128 + d * 55) * u, knee[0] * u, knee[1] * u)
      g.stroke()
      // 第二节（略细，弯向后）
      g.lineWidth = 8 * u
      g.beginPath()
      g.moveTo(knee[0] * u, knee[1] * u)
      g.quadraticCurveTo((bx - 14 + kick * d) * u, (128 + d * 72) * u, tip[0] * u, tip[1] * u)
      g.stroke()
      // 腿高光
      g.strokeStyle = 'rgba(255,180,135,0.45)'
      g.lineWidth = 3.5 * u
      g.beginPath()
      g.moveTo(bx * u, (128 + d * 46) * u)
      g.quadraticCurveTo((bx + 3) * u, (128 + d * 55) * u, (knee[0] + 1) * u, (knee[1] - d * 2) * u)
      g.stroke()
    })
  }
  // 短粗钳臂（根部藏进壳里）
  ;[-1, 1].forEach(d => {
    g.strokeStyle = '#d4571f'
    g.lineWidth = 16 * u
    g.beginPath()
    g.moveTo(148 * u, (128 + d * 24) * u)
    g.quadraticCurveTo(170 * u, (128 + d * 34) * u, 188 * u, (128 + d * 46) * u)
    g.stroke()
    g.strokeStyle = 'rgba(255,185,145,0.5)'
    g.lineWidth = 5 * u
    g.beginPath()
    g.moveTo(154 * u, (128 + d * 22) * u)
    g.quadraticCurveTo(172 * u, (128 + d * 30) * u, 186 * u, (128 + d * 41) * u)
    g.stroke()
  })
  // 宽扁圆壳
  ell(g, 114 * u, 128 * u, 66 * u, 52 * u)
  g.fillStyle = vol(g, 100 * u, 112 * u, 68 * u, '#ffa06a', '#f06430', '#b53d12')
  g.fill()
  g.strokeStyle = 'rgba(150,50,15,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  ell(g, 114 * u, 128 * u, 66 * u, 52 * u)
  g.clip()
  // 壳底暗面
  g.fillStyle = 'rgba(140,45,12,0.3)'
  ell(g, 114 * u, 164 * u, 64 * u, 22 * u)
  g.fill()
  // 壳面浅色斑点
  g.fillStyle = 'rgba(255,220,180,0.55)'
  ;[[90, 104, 5], [116, 96, 4], [140, 110, 4.5], [102, 128, 3.5], [130, 132, 3]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 两只夸张大钳（腕节 + 大瓣/小瓣，sway 微开合）
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(192 * u, (128 + d * 47) * u)
    g.rotate(d * 0.42)
    // 腕节圆
    g.beginPath(); g.arc(0, 0, 11 * u, 0, Math.PI * 2)
    g.fillStyle = vol(g, -3 * u, -4 * u, 12 * u, '#ff9a64', '#e85c28', '#a83a10')
    g.fill()
    g.strokeStyle = 'rgba(150,50,15,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    // 大瓣（外侧）
    g.save()
    g.rotate(-d * openK)
    ell(g, 18 * u, -d * 7 * u, 26 * u, 17 * u, -d * 0.1)
    g.fillStyle = vol(g, 18 * u, -d * 7 * u, 28 * u, '#ffa675', '#f2652e', '#b23f12')
    g.fill()
    g.strokeStyle = 'rgba(150,50,15,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    glint(g, 10 * u, -d * 11 * u, 12 * u, 6 * u, -0.2, 0.45)
    g.restore()
    // 小瓣（内侧拇指）
    g.save()
    g.rotate(d * (openK + 0.16))
    ell(g, 16 * u, d * 8 * u, 17 * u, 10.5 * u, d * 0.18)
    g.fillStyle = vol(g, 16 * u, d * 8 * u, 18 * u, '#ff9a64', '#e85c28', '#a83a10')
    g.fill()
    g.strokeStyle = 'rgba(150,50,15,0.5)'
    g.lineWidth = 3 * u
    g.stroke()
    g.restore()
    g.restore()
  })
  // 短眼柄 + 大眼（壳前上方突出）
  ;[-1, 1].forEach(d => {
    g.strokeStyle = '#d4571f'
    g.lineWidth = 7 * u
    g.beginPath()
    g.moveTo(164 * u, (128 + d * 13) * u)
    g.lineTo(181 * u, (128 + d * 19) * u)
    g.stroke()
    // 眼白底 + 写实大眼
    g.beginPath(); g.arc(186 * u, (128 + d * 22) * u, 11.5 * u, 0, Math.PI * 2)
    g.fillStyle = '#fff2e2'
    g.fill()
    g.strokeStyle = 'rgba(150,50,15,0.4)'
    g.lineWidth = 2.5 * u
    g.stroke()
    reye(g, 187.5 * u, (128 + d * 22) * u, 8.5 * u)
  })
  // 微笑 + 腮红
  g.strokeStyle = 'rgba(150,50,15,0.6)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(181 * u, 128 * u, 5.5 * u, -0.7, 0.7); g.stroke()
  cheek(g, 168 * u, 116 * u, 7 * u)
  cheek(g, 168 * u, 140 * u, 7 * u)
  // 嘴边两颗小泡泡
  ;[[198, 116, 3.8], [207, 106, 2.4]].forEach(([x, y, r]) => {
    g.fillStyle = 'rgba(230,246,255,0.75)'
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(180,220,245,0.8)'
    g.lineWidth = 1.5 * u
    g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.beginPath(); g.arc((x - r * 0.3) * u, (y - r * 0.35) * u, r * 0.3 * u, 0, Math.PI * 2); g.fill()
  })
  // 壳顶光泽
  glint(g, 96 * u, 100 * u, 30 * u, 13 * u, -0.3, 0.45)
}

// ---------- 🐙 小章鱼 ----------
// ---------- 🐙 小章鱼（俯视：横椭圆大脑袋 + 八条四周卷曲触手） ----------
export function drawOctopus (g, S, sway) {
  const u = S / 256
  const cx = 128 * u
  const cy = 118 * u
  // 八条触手：向四周伸展，末端向内卷成小圈（卷向交错），画在脑袋下层
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2   // 均匀分布，避开正右方的脸
    const curl = i % 2 === 0 ? 1 : -1          // 卷曲方向交错
    const N = 22
    let px = cx + Math.cos(a) * 46 * u
    let py = cy + Math.sin(a) * 38 * u
    let h = a
    const pts = [[px, py, 8.8 * u]]
    for (let k = 1; k <= N; k++) {
      const t = k / N
      // 前段近直微弯，后段加速转向成卷；sway 摆动尖端并让卷圈松紧呼吸
      h += curl * (0.008 + 0.13 * t * t) + sway * curl * 0.05 * t
      px += Math.cos(h) * (5.0 - 1.9 * t) * u
      py += Math.sin(h) * (5.0 - 1.9 * t) * u
      pts.push([px, py, (8.8 - 5.6 * t) * u])
    }
    // 基部深 → 尖端亮 的饱和粉紫
    const gr = g.createLinearGradient(pts[0][0], pts[0][1], px, py)
    gr.addColorStop(0, '#b4649a')
    gr.addColorStop(0.5, '#cf82b4')
    gr.addColorStop(1, '#eda0cf')
    // 圆链三层：暗托边 → 主体 → 左上受光棱
    g.fillStyle = '#8f4d76'
    pts.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r + 2.4 * u, 0, Math.PI * 2); g.fill() })
    g.fillStyle = gr
    pts.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() })
    g.fillStyle = '#f0bcdd'
    pts.forEach(([x, y, r]) => {
      if (r > 3.6 * u) { g.beginPath(); g.arc(x - r * 0.28, y - r * 0.34, r * 0.5, 0, Math.PI * 2); g.fill() }
    })
    // 吸盘小圆点 ×3
    g.fillStyle = 'rgba(255,228,246,0.9)'
    ;[8, 13, 18].forEach(k => {
      const [x, y, r] = pts[k]
      g.beginPath(); g.arc(x, y, r * 0.42 + 0.6 * u, 0, Math.PI * 2); g.fill()
    })
  }
  // 圆润大脑袋（横椭圆）
  ell(g, cx, cy, 63 * u, 50 * u)
  g.fillStyle = vol(g, 114 * u, 102 * u, 66 * u, '#f6c2e3', '#d488bb', '#9d5583')
  g.fill()
  g.strokeStyle = 'rgba(135,65,110,0.5)'
  g.lineWidth = 3 * u
  g.stroke()
  g.save()
  ell(g, cx, cy, 63 * u, 50 * u)
  g.clip()
  // 底部暗面
  g.fillStyle = 'rgba(125,55,100,0.26)'
  ell(g, cx, 152 * u, 62 * u, 20 * u)
  g.fill()
  // 背部（左后方）斑点
  g.fillStyle = 'rgba(165,90,135,0.45)'
  ;[[92, 92, 5], [112, 78, 5.5], [136, 84, 4.5], [100, 110, 3.5]].forEach(([x, y, r]) => {
    g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 大眼 + 腮红 + 微笑（脸朝右，在头前部）
  reye(g, 163 * u, 97 * u, 12 * u)
  reye(g, 163 * u, 139 * u, 12 * u)
  cheek(g, 179 * u, 105 * u, 8 * u)
  cheek(g, 179 * u, 131 * u, 8 * u)
  g.strokeStyle = 'rgba(135,65,110,0.6)'
  g.lineWidth = 3.2 * u
  g.beginPath(); g.arc(181 * u, 118 * u, 6.5 * u, -0.7, 0.7); g.stroke()
  glint(g, 102 * u, 88 * u, 30 * u, 13 * u, -0.3, 0.5)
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
    g.fillStyle = vol(g, 130 * u, 114 * u, 58 * u, '#ffe27a', '#f5ae2a', '#b57708')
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
    // 短刺（实心小三角，玩具感）
    g.fillStyle = '#d89a22'
    g.strokeStyle = 'rgba(150,105,25,0.6)'
    g.lineWidth = 2 * u
    for (let i = 0; i < 10; i++) {
      const a = -2.7 + i * 0.34
      const bx = 144 * u + Math.cos(a) * 51 * u
      const by = 128 * u + Math.sin(a) * 41 * u
      const tx = 144 * u + Math.cos(a) * 65 * u
      const ty = 128 * u + Math.sin(a) * 55 * u
      const px2 = Math.cos(a + Math.PI / 2) * 5 * u
      const py2 = Math.sin(a + Math.PI / 2) * 5 * u
      g.beginPath()
      g.moveTo(bx - px2, by - py2)
      g.lineTo(tx, ty)
      g.lineTo(bx + px2, by + py2)
      g.closePath()
      g.fill()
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
  const sw = sway * 6 * u
  const OUT = 'rgba(165,105,25,0.6)'
  // 背鳍（扇形振动）
  g.fillStyle = 'rgba(255,205,110,0.85)'
  g.beginPath()
  g.moveTo(126 * u, 104 * u)
  g.quadraticCurveTo((94 - sw / u) * u, 128 * u, 124 * u, 158 * u)
  g.quadraticCurveTo(112 * u, 130 * u, 126 * u, 104 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(190,130,40,0.4)'
  g.lineWidth = 2 * u
  g.stroke()
  // 卷尾（三段渐细圆头弧线：先描边层再本色层）
  const tail = [
    [[150, 170], [162, 196], [140, 206]],
    [[140, 206], [116, 210], [112, 190]],
    [[112, 190], [112, 176], [128, 178]]
  ]
  ;[[OUT, 6], ['#e89c30', 0]].forEach(([col, pad], pass) => {
    g.lineCap = 'round'
    tail.forEach(([p0, p1, p2], i) => {
      g.strokeStyle = pass ? (i === 2 ? '#f4b654' : '#e89c30') : OUT
      g.lineWidth = ([17, 11, 7][i] + pad) * u
      g.beginPath()
      g.moveTo(p0[0] * u, p0[1] * u)
      g.quadraticCurveTo(p1[0] * u, p1[1] * u + (i === 0 ? sw : 0), p2[0] * u, p2[1] * u)
      g.stroke()
    })
  })
  // 身体（大头圆肚 + 吻管，单一路径）
  g.beginPath()
  g.moveTo(138 * u, 54 * u)
  g.quadraticCurveTo(170 * u, 48 * u, 178 * u, 68 * u)
  g.quadraticCurveTo(206 * u, 66 * u, 208 * u, 77 * u)
  g.quadraticCurveTo(208 * u, 88 * u, 178 * u, 88 * u)
  g.quadraticCurveTo(176 * u, 100 * u, 166 * u, 108 * u)
  g.quadraticCurveTo(182 * u, 134 * u, 172 * u, 160 * u)
  g.quadraticCurveTo(166 * u, 174 * u, 150 * u, 174 * u)
  g.quadraticCurveTo(132 * u, 172 * u, 128 * u, 146 * u)
  g.quadraticCurveTo(124 * u, 112 * u, 126 * u, 88 * u)
  g.quadraticCurveTo(128 * u, 60 * u, 138 * u, 54 * u)
  g.closePath()
  g.fillStyle = vol(g, 150 * u, 92 * u, 76 * u, '#ffdf9a', '#f0a83c', '#bd7714')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  // 腹甲环纹
  g.strokeStyle = 'rgba(165,105,25,0.38)'
  g.lineWidth = 2.2 * u
  for (let i = 0; i < 5; i++) {
    const y = 112 + i * 13
    g.beginPath()
    g.moveTo((132 + i * 1.5) * u, y * u)
    g.quadraticCurveTo(154 * u, (y + 5) * u, (172 - i * 1.5) * u, y * u)
    g.stroke()
  }
  // 头冠（三根小刺）
  g.strokeStyle = OUT
  g.lineWidth = 3.5 * u
  g.lineCap = 'round'
  ;[[136, 52, 128, 40], [146, 48, 144, 36], [156, 50, 160, 40]].forEach(([x1, y1, x2, y2]) => {
    g.beginPath(); g.moveTo(x1 * u, y1 * u); g.lineTo(x2 * u, y2 * u); g.stroke()
  })
  // 大眼 + 腮红 + 吻端
  reye(g, 160 * u, 76 * u, 9 * u)
  cheek(g, 174 * u, 96 * u, 6 * u)
  g.fillStyle = 'rgba(120,70,15,0.55)'
  g.beginPath(); g.arc(202 * u, 82 * u, 2.5 * u, 0, Math.PI * 2); g.fill()
  glint(g, 142 * u, 66 * u, 16 * u, 8 * u, -0.25, 0.5)
  glint(g, 146 * u, 130 * u, 12 * u, 20 * u, 0.1, 0.3)
}

// ---------- 🐚 粉贝壳（扇贝：铰合在左，波齿扇面向右；sway>0.6 露珍珠） ----------
export function drawShell (g, S, sway) {
  const u = S / 256
  const openK = (sway + 1) / 2   // 0..1
  const hx = 74; const hy = 128
  const RR = 96
  const a0 = -0.6; const a1 = 0.6
  const N = 7
  const fan = () => {
    g.beginPath()
    g.moveTo(hx * u, hy * u)
    g.lineTo((hx + Math.cos(a0) * RR) * u, (hy + Math.sin(a0) * RR) * u)
    for (let i = 0; i < N; i++) {
      const am = a0 + (a1 - a0) * (i + 0.5) / N
      const ae = a0 + (a1 - a0) * (i + 1) / N
      g.quadraticCurveTo(
        (hx + Math.cos(am) * (RR + 12)) * u, (hy + Math.sin(am) * (RR + 12)) * u,
        (hx + Math.cos(ae) * RR) * u, (hy + Math.sin(ae) * RR) * u)
    }
    g.closePath()
  }
  fan()
  g.fillStyle = vol(g, 118 * u, 106 * u, 88 * u, '#ffe4ec', '#f5a8bc', '#c86e88')
  g.fill()
  g.strokeStyle = 'rgba(150,75,100,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 放射棱（到波齿谷）
  g.strokeStyle = 'rgba(150,75,100,0.4)'
  g.lineWidth = 2.5 * u
  for (let i = 1; i < N; i++) {
    const a = a0 + (a1 - a0) * i / N
    g.beginPath()
    g.moveTo((hx + Math.cos(a) * 16) * u, (hy + Math.sin(a) * 16) * u)
    g.lineTo((hx + Math.cos(a) * (RR - 2)) * u, (hy + Math.sin(a) * (RR - 2)) * u)
    g.stroke()
  }
  // 棱脊高光
  g.strokeStyle = 'rgba(255,242,247,0.65)'
  g.lineWidth = 2.2 * u
  for (let i = 0; i < N; i++) {
    const a = a0 + (a1 - a0) * (i + 0.5) / N
    g.beginPath()
    g.moveTo((hx + Math.cos(a) * 24) * u, (hy + Math.sin(a) * 24) * u)
    g.lineTo((hx + Math.cos(a) * (RR + 2)) * u, (hy + Math.sin(a) * (RR + 2)) * u)
    g.stroke()
  }
  // 生长弧线
  g.strokeStyle = 'rgba(150,75,100,0.22)'
  g.lineWidth = 2 * u
  ;[0.42, 0.66, 0.86].forEach(k => {
    g.beginPath()
    g.arc(hx * u, hy * u, RR * k * u, a0 + 0.08, a1 - 0.08)
    g.stroke()
  })
  // 珍珠（全开时在扇心）
  if (openK > 0.6) {
    const px = (hx + 40) * u; const py = hy * u
    g.beginPath(); g.arc(px, py, 12 * u, 0, Math.PI * 2)
    g.fillStyle = vol(g, px - 3 * u, py - 4 * u, 13 * u, '#ffffff', '#f0e8f5', '#c0b0c8')
    g.fill()
    g.strokeStyle = 'rgba(150,75,100,0.35)'
    g.lineWidth = 2 * u
    g.stroke()
    glint(g, px - 3 * u, py - 4 * u, 4.5 * u, 3.5 * u, 0, 0.9)
  }
  // 铰合部圆钮
  g.beginPath(); g.arc(hx * u, hy * u, 14 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, (hx - 4) * u, (hy - 4) * u, 15 * u, '#ffd0dc', '#e893ab', '#b0587a')
  g.fill()
  g.strokeStyle = 'rgba(150,75,100,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  glint(g, 116 * u, 96 * u, 26 * u, 11 * u, -0.35, 0.5)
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
// ---------- 🦐 小粉虾（Q 版：粗短微拱背 + 4 壳节 + 扇尾 + 卷须） ----------
export function drawShrimp (g, S, sway) {
  const u = S / 256
  const sw = sway * 8 * u
  const OUT = 'rgba(190,60,30,0.5)'
  g.lineCap = 'round'
  // 两根长须（从头前向前伸、尾端卷曲，随 sway 飘）
  g.strokeStyle = 'rgba(226,104,72,0.8)'
  g.lineWidth = 3.5 * u
  ;[-1, 1].forEach(d => {
    const y0 = (124 + d * 10) * u
    g.beginPath()
    g.moveTo(196 * u, y0)
    g.quadraticCurveTo(230 * u, y0 + d * 24 * u + sw, 243 * u, y0 + d * 6 * u + sw * 1.3)
    g.quadraticCurveTo(249 * u, y0 - d * 8 * u + sw * 1.5, 240 * u, y0 - d * 11 * u + sw * 1.6)
    g.stroke()
  })
  // 扇形尾扇 ×5 片（先两侧后中间，叠出一把扇子）
  const fanA = Math.PI - 0.26 + sway * 0.12
  ;[0, 4, 1, 3, 2].forEach(i => {
    const a = fanA + (i - 2) * 0.3
    const L = [29, 34, 38, 34, 29][i]
    g.save()
    g.translate(58 * u, 141 * u)
    g.rotate(a)
    const gr = g.createLinearGradient(0, 0, L * u, 0)
    gr.addColorStop(0, '#f26a40')
    gr.addColorStop(1, '#ffc2aa')
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(2 * u, 0)
    g.quadraticCurveTo(L * 0.5 * u, -7.5 * u, L * u, -3.5 * u)
    g.quadraticCurveTo((L + 5) * u, 0, L * u, 3.5 * u)
    g.quadraticCurveTo(L * 0.5 * u, 7.5 * u, 2 * u, 0)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(190,60,30,0.4)'
    g.lineWidth = 2 * u
    g.stroke()
    g.restore()
  })
  // 小短腿 ×3 对（腹下两侧探出一点点）
  ;[['rgba(190,60,30,0.45)', 8], ['#ffa07c', 5]].forEach(([col, w]) => {
    g.strokeStyle = col
    g.lineWidth = w * u
    ;[[122, 127, 23, 41], [101, 130, 19, 37], [84, 134, 15, 33]].forEach(([lx, cy, r0, r1]) => {
      ;[-1, 1].forEach(d => {
        g.beginPath()
        g.moveTo(lx * u, (cy + d * r0) * u)
        g.quadraticCurveTo((lx - 3) * u, (cy + d * (r0 + 11)) * u, (lx - 8) * u + sway * 3 * u, (cy + d * r1) * u)
        g.stroke()
      })
    })
  })
  // 4 节壳节（尾→头叠瓦；脊线向尾部轻轻下沉 = 只弯一点点）
  const segs = [
    [67, 139, 18, 21, -0.3, ['#ffb69c', '#ff7a52', '#c8431e']],
    [84, 134, 21, 25, -0.22, ['#ffbca4', '#ff8058', '#d04824']],
    [104, 130, 24, 29, -0.14, ['#ffc0a8', '#ff8560', '#d84f28']],
    [128, 127, 27, 33, -0.06, ['#ffc4ae', '#ff8a66', '#dc5530']]
  ]
  segs.forEach(([cx, cy, rx, ry, rot, c]) => {
    ell(g, cx * u, cy * u, rx * u, ry * u, rot)
    g.fillStyle = vol(g, cx * u, (cy - 3) * u, ry * 1.25 * u, c[0], c[1], c[2])
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 3 * u
    g.stroke()
  })
  // 大圆头（约占身长 1/3，盖住第 1 节 = 头胸甲缝线）
  ell(g, 176 * u, 124 * u, 40 * u, 37 * u, 0)
  g.fillStyle = vol(g, 176 * u, 120 * u, 50 * u, '#ffd2bf', '#ff8d66', '#d84f28')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  // 每节上缘亮边（贴着深色缝线，读出分节）
  g.strokeStyle = 'rgba(255,238,230,0.65)'
  g.lineWidth = 3 * u
  segs.concat([[176, 124, 40, 37, 0, null]]).forEach(([cx, cy, rx, ry, rot]) => {
    g.save()
    g.translate(cx * u, cy * u)
    g.rotate(rot)
    g.scale(rx / ry, 1)
    g.beginPath()
    g.arc(0, 0, (ry - 4.5) * u, Math.PI * 0.95, Math.PI * 1.45)
    g.restore()
    g.stroke()
  })
  // 大眼 + 腮红 + 微笑
  reye(g, 190 * u, 105 * u, 9.5 * u)
  reye(g, 190 * u, 143 * u, 9.5 * u)
  cheek(g, 206 * u, 113 * u, 6.5 * u)
  cheek(g, 206 * u, 135 * u, 6.5 * u)
  g.strokeStyle = 'rgba(170,50,25,0.6)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(212 * u, 124 * u, 4.5 * u, -0.6, 0.6); g.stroke()
  glint(g, 162 * u, 104 * u, 24 * u, 10 * u, -0.25, 0.5)
  glint(g, 102 * u, 116 * u, 18 * u, 7 * u, -0.12, 0.3)
}

// =============================================================
// 注册表：tier 决定数量；行为标记控制游动方式
// count: 每种数量  r: 命中半径  speed: 游速
// =============================================================
export const CREATURES = [
  // —— 大件 ×6 ——
  { key: 'turtle',    name: '小海龟', draw: drawTurtle,    count: 6, r: 46, speed: 6, spin: 0.32, tint: '#e4f4d4', line: '#5d9c42' },
  { key: 'octopus',   name: '小章鱼', draw: drawOctopus,   count: 6, r: 48, speed: 8, spin: 0.42, tint: '#f8e4f0', line: '#b06090' },
  { key: 'puffer',    name: '小河豚', draw: drawPuffer,    count: 6, r: 40, speed: 9, spin: 0.5, tint: '#fdf2d0', line: '#c08a1e', inflate: true },
  // —— 中件 ×9 ——
  { key: 'goldfish',  name: '红金鱼', draw: drawGoldfish,  count: 9, r: 30, speed: 12, spin: 0.55, tint: '#ffe4cc', line: '#e0703f' },
  { key: 'koi',       name: '小锦鲤', draw: drawKoi,       count: 9, r: 31, speed: 12, spin: 0.5, tint: '#fff4e4', line: '#d9926a' },
  { key: 'clownfish', name: '小丑鱼', draw: drawClownfish, count: 9, r: 29, speed: 13, spin: 0.6, tint: '#ffe8d2', line: '#e0602a' },
  { key: 'bubblefish', name: '泡泡鱼', draw: drawBubblefish, count: 9, r: 29, speed: 10, spin: 0.45, tint: '#e4f0fc', line: '#5f92c8' },
  { key: 'crab',      name: '小螃蟹', draw: drawCrab,      count: 9, r: 32, speed: 10, spin: 0.6, tint: '#ffe2d4', line: '#d05a30', sideways: true },
  { key: 'frog',      name: '小青蛙', draw: drawFrog,      count: 9, r: 28, speed: 16, spin: 0.85, tint: '#e0f5d0', line: '#58a83c' },
  { key: 'seahorse',  name: '小海马', draw: drawSeahorse,  count: 9, r: 27, speed: 7, spin: 0.4, tint: '#fdedc8', line: '#c07c1a', upright: true },
  { key: 'shell',     name: '粉贝壳', draw: drawShell,     count: 9, r: 28, speed: 2,  spin: 0.2, tint: '#ffe6ec', line: '#cc7690', stationary: true },
  { key: 'starfish',  name: '小海星', draw: drawStarfish,  count: 9, r: 30, speed: 3,  spin: 0.2, tint: '#ffe8d0', line: '#c05e18', stationary: true, twirl: true },
  // —— 小件 ×12 ——
  { key: 'shrimp',    name: '小粉虾', draw: drawShrimp,    count: 12, r: 20, speed: 14, spin: 0.75, tint: '#ffe6da', line: '#e0704f' },
  { key: 'bluefish',  name: '小蓝鱼', draw: drawBluefish,  count: 12, r: 17, speed: 20, spin: 0.95, tint: '#e6f2fa', line: '#6a92b8', school: true },
  { key: 'jelly',     name: '小水母', draw: drawJellyfish, count: 12, r: 23, speed: 7, spin: 0.3, tint: '#fbe4f2', line: '#b06898', upright: true },
  // —— 彩蛋 ×3 ——
  { key: 'goldenkoi', name: '黄金锦鲤', draw: drawGoldenKoi, count: 3, r: 31, speed: 16, spin: 0.6, tint: '#fff6d4', line: '#cf9a1c', rare: true },
  // —— v19 新增 8 种（追加在末尾，保持既有图鉴位索引不变） ——
  { key: 'dolphin',   name: '小海豚', draw: drawDolphin,   count: 6, r: 46, speed: 10, spin: 0.4, tint: '#e2f2f8', line: '#57859e' },
  { key: 'ray',       name: '小魟鱼', draw: drawRay,       count: 6, r: 44, speed: 7,  spin: 0.35, tint: '#e0edf4', line: '#4a7590' },
  { key: 'duck',      name: '橡皮鸭', draw: drawDuck,      count: 9, r: 31, speed: 8,  spin: 0.4, tint: '#fff6cc', line: '#d8a020', floaty: true },
  { key: 'angelfish', name: '小神仙鱼', draw: drawAngelfish, count: 9, r: 29, speed: 11, spin: 0.5, tint: '#fdf4d8', line: '#b08a30' },
  { key: 'lantern',   name: '灯笼鱼', draw: drawLantern,   count: 9, r: 28, speed: 9,  spin: 0.45, tint: '#e6def4', line: '#5a4a8c' },
  { key: 'crayfish',  name: '小龙虾', draw: drawCrayfish,  count: 9, r: 31, speed: 11, spin: 0.6, tint: '#ffe0d4', line: '#b03018' },
  { key: 'urchin',    name: '小海胆', draw: drawUrchin,    count: 9, r: 22, speed: 2,  spin: 0.2, tint: '#ecdff8', line: '#6a3a9c', stationary: true, twirl: true },
  { key: 'seaslug',   name: '小海兔', draw: drawSeaslug,   count: 12, r: 19, speed: 5, spin: 0.35, tint: '#dff2f8', line: '#2f88ac' }
]

// ---------- 🦆 橡皮鸭（夜市经典，永远浮在水面） ----------
export function drawDuck (g, S, sway) {
  const u = S / 256
  const sw = sway * 6 * u
  // 尾巴翘起
  g.fillStyle = '#ffd94a'
  g.beginPath()
  g.moveTo(78 * u, 116 * u)
  g.quadraticCurveTo((52 - sw / u) * u, 104 * u, 46 * u, 118 * u + sw)
  g.quadraticCurveTo(58 * u, 130 * u, 80 * u, 138 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(150,105,20,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 身体
  ell(g, 120 * u, 128 * u, 56 * u, 44 * u)
  g.fillStyle = vol(g, 108 * u, 114 * u, 52 * u, '#fff7c0', '#ffd94a', '#e8a820')
  g.fill()
  g.strokeStyle = 'rgba(150,105,20,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 两侧小翅膀
  ;[-1, 1].forEach(d => {
    ell(g, 112 * u, (128 + d * 34) * u, 26 * u, 13 * u, d * 0.18)
    g.fillStyle = '#f4c433'
    g.fill()
    g.strokeStyle = 'rgba(150,105,20,0.45)'
    g.lineWidth = 2.5 * u
    g.stroke()
  })
  // 头
  g.beginPath(); g.arc(180 * u, 128 * u, 30 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 172 * u, 118 * u, 32 * u, '#fff9cc', '#ffdd55', '#eaa722')
  g.fill()
  g.strokeStyle = 'rgba(150,105,20,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 橙嘴
  g.fillStyle = vol(g, 210 * u, 122 * u, 14 * u, '#ffc070', '#ff9330', '#d86a10')
  g.beginPath()
  g.moveTo(204 * u, 117 * u)
  g.quadraticCurveTo(226 * u, 118 * u, 226 * u, 128 * u)
  g.quadraticCurveTo(226 * u, 138 * u, 204 * u, 139 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(160,80,10,0.6)'
  g.lineWidth = 2.5 * u
  g.stroke()
  g.strokeStyle = 'rgba(160,80,10,0.5)'
  g.lineWidth = 2 * u
  g.beginPath(); g.arc(212 * u, 128 * u, 4.5 * u, -1.1, 1.1); g.stroke()
  reye(g, 186 * u, 112 * u, 6.5 * u)
  reye(g, 186 * u, 144 * u, 6.5 * u)
  cheek(g, 198 * u, 118 * u, 6 * u)
  cheek(g, 198 * u, 138 * u, 6 * u)
  glint(g, 104 * u, 106 * u, 26 * u, 11 * u, -0.3, 0.5)
  glint(g, 172 * u, 114 * u, 12 * u, 7 * u, -0.3, 0.55)
}

// ---------- 🐠 神仙鱼（侧视高身，飘带长鳍） ----------
export function drawAngelfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 10 * u
  // 背鳍/臀鳍飘带
  const streamer = (dir) => {
    g.fillStyle = 'rgba(240,200,90,0.75)'
    g.beginPath()
    g.moveTo(150 * u, (128 - dir * 58) * u)
    g.quadraticCurveTo((108 - sw / u) * u, (128 - dir * 96) * u - sw * dir, (86 - sw / u) * u, (128 - dir * 112) * u - sw * dir * 1.4)
    g.quadraticCurveTo(118 * u, (128 - dir * 84) * u, 158 * u, (128 - dir * 48) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(150,105,30,0.4)'
    g.lineWidth = 2 * u
    g.stroke()
  }
  streamer(1)
  streamer(-1)
  // 尾鳍
  g.fillStyle = 'rgba(240,200,90,0.8)'
  g.beginPath()
  g.moveTo(184 * u, 116 * u)
  g.quadraticCurveTo((216 + sw / u) * u, 100 * u + sw, (224 + sw / u) * u, 128 * u + sw * 0.5)
  g.quadraticCurveTo((216 + sw / u) * u, 156 * u + sw, 184 * u, 140 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(150,105,30,0.4)'
  g.lineWidth = 2 * u
  g.stroke()
  // 高身菱形体
  const body = () => {
    g.beginPath()
    g.moveTo(78 * u, 128 * u)
    g.bezierCurveTo(92 * u, 78 * u, 128 * u, 62 * u, 150 * u, 70 * u)
    g.bezierCurveTo(180 * u, 82 * u, 192 * u, 110 * u, 192 * u, 128 * u)
    g.bezierCurveTo(192 * u, 146 * u, 180 * u, 174 * u, 150 * u, 186 * u)
    g.bezierCurveTo(128 * u, 194 * u, 92 * u, 178 * u, 78 * u, 128 * u)
    g.closePath()
  }
  body()
  g.fillStyle = vol(g, 130 * u, 108 * u, 68 * u, '#fdf6e0', '#f0d060', '#c89428')
  g.fill()
  g.strokeStyle = 'rgba(130,95,35,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 三条深色纵纹
  g.save()
  body()
  g.clip()
  g.fillStyle = 'rgba(52,50,64,0.82)'
  ;[112, 144, 174].forEach((bx, i) => {
    g.beginPath()
    g.moveTo((bx - 8) * u, 58 * u)
    g.quadraticCurveTo((bx - 2) * u, 128 * u, (bx - 8) * u, 198 * u)
    g.lineTo((bx + 8) * u, 198 * u)
    g.quadraticCurveTo((bx + 14) * u, 128 * u, (bx + 8) * u, 58 * u)
    g.closePath()
    g.fill()
  })
  g.fillStyle = 'rgba(120,85,30,0.18)'
  ell(g, 138 * u, 168 * u, 56 * u, 16 * u)
  g.fill()
  g.restore()
  // 腹鳍细丝
  g.strokeStyle = 'rgba(240,200,90,0.85)'
  g.lineWidth = 3.5 * u
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(112 * u, 158 * u)
  g.quadraticCurveTo(96 * u, 192 * u + sw, 84 * u, 210 * u + sw * 1.3)
  g.stroke()
  reye(g, 100 * u, 110 * u, 8 * u)
  g.strokeStyle = 'rgba(130,95,35,0.6)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(84 * u, 134 * u, 5 * u, -0.5, 0.9); g.stroke()
  glint(g, 128 * u, 90 * u, 26 * u, 10 * u, -0.2, 0.5)
}

// ---------- 🛸 小魟鱼（俯视菱形翼） ----------
export function drawRay (g, S, sway) {
  const u = S / 256
  const sw = sway * 12 * u
  // 尾巴
  g.strokeStyle = '#6a90a8'
  g.lineWidth = 6 * u
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(84 * u, 128 * u)
  g.quadraticCurveTo(52 * u, 128 * u + sw, 26 * u, 124 * u + sw * 1.6)
  g.stroke()
  g.strokeStyle = 'rgba(60,90,115,0.6)'
  g.lineWidth = 2 * u
  g.stroke()
  // 菱形大翼
  const wing = () => {
    g.beginPath()
    g.moveTo(198 * u, 128 * u)
    g.quadraticCurveTo(170 * u, 66 * u - sw, 116 * u, 58 * u - sw)
    g.quadraticCurveTo(94 * u, 96 * u, 84 * u, 128 * u)
    g.quadraticCurveTo(94 * u, 160 * u, 116 * u, 198 * u + sw)
    g.quadraticCurveTo(170 * u, 190 * u + sw, 198 * u, 128 * u)
    g.closePath()
  }
  wing()
  g.fillStyle = vol(g, 130 * u, 104 * u, 72 * u, '#cfe4ee', '#7fa8c0', '#48708e')
  g.fill()
  g.strokeStyle = 'rgba(50,80,105,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 背部斑点
  g.save()
  wing()
  g.clip()
  g.fillStyle = 'rgba(255,255,255,0.35)'
  ;[[132, 96, 6], [156, 118, 5], [118, 130, 7], [140, 152, 5.5], [166, 142, 4.5]].forEach(([px, py, pr]) => {
    g.beginPath(); g.arc(px * u, py * u, pr * u, 0, Math.PI * 2); g.fill()
  })
  g.fillStyle = 'rgba(40,70,95,0.22)'
  ell(g, 128 * u, 164 * u, 56 * u, 18 * u)
  g.fill()
  g.restore()
  // 眼睛（背面小凸起）
  reye(g, 172 * u, 110 * u, 6 * u)
  reye(g, 172 * u, 146 * u, 6 * u)
  cheek(g, 184 * u, 120 * u, 5 * u)
  cheek(g, 184 * u, 136 * u, 5 * u)
  g.strokeStyle = 'rgba(50,80,105,0.55)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(186 * u, 128 * u, 6 * u, -0.9, 0.9); g.stroke()
  glint(g, 128 * u, 92 * u, 30 * u, 12 * u, -0.25, 0.5)
}

// ---------- 🏮 灯笼鱼（自带小灯，夜市限定） ----------
export function drawLantern (g, S, sway) {
  const u = S / 256
  const sw = sway * 8 * u
  // 灯的光晕
  const bx = 178 * u; const by = (66 + sway * 5) * u
  const halo = g.createRadialGradient(bx, by, 2 * u, bx, by, 34 * u)
  halo.addColorStop(0, 'rgba(255,235,150,0.9)')
  halo.addColorStop(0.4, 'rgba(255,225,120,0.35)')
  halo.addColorStop(1, 'rgba(255,225,120,0)')
  g.fillStyle = halo
  g.beginPath(); g.arc(bx, by, 34 * u, 0, Math.PI * 2); g.fill()
  // 尾鳍
  g.fillStyle = 'rgba(150,130,220,0.75)'
  g.beginPath()
  g.moveTo(100 * u, 116 * u)
  g.quadraticCurveTo((68 - sw / u) * u, 100 * u + sw, (58 - sw / u) * u, 128 * u + sw * 0.6)
  g.quadraticCurveTo((68 - sw / u) * u, 158 * u + sw, 100 * u, 142 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(80,60,140,0.45)'
  g.lineWidth = 2 * u
  g.stroke()
  // 圆滚滚身体
  g.beginPath(); g.arc(140 * u, 132 * u, 46 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 128 * u, 118 * u, 50 * u, '#8a78bc', '#584898', '#2e2260')
  g.fill()
  g.strokeStyle = 'rgba(40,30,80,0.6)'
  g.lineWidth = 3 * u
  g.stroke()
  // 肚皮浅色
  g.save()
  g.beginPath(); g.arc(140 * u, 132 * u, 46 * u, 0, Math.PI * 2); g.clip()
  g.fillStyle = 'rgba(220,205,245,0.5)'
  ell(g, 148 * u, 158 * u, 36 * u, 16 * u)
  g.fill()
  // 发光小点
  g.fillStyle = 'rgba(200,225,255,0.6)'
  ;[[116, 116, 2.5], [128, 100, 2], [150, 108, 2.5], [162, 124, 2]].forEach(([px, py, pr]) => {
    g.beginPath(); g.arc(px * u, py * u, pr * u, 0, Math.PI * 2); g.fill()
  })
  g.restore()
  // 灯杆 + 灯泡
  g.strokeStyle = '#584898'
  g.lineWidth = 4.5 * u
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(152 * u, 92 * u)
  g.quadraticCurveTo(166 * u, 72 * u, bx, by + 8 * u)
  g.stroke()
  g.fillStyle = '#fff2b8'
  g.beginPath(); g.arc(bx, by, 9 * u, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(200,160,60,0.7)'
  g.lineWidth = 2 * u
  g.stroke()
  glint(g, bx - 3 * u, by - 3 * u, 3.5 * u, 3 * u, 0, 0.9)
  // 大眼 + 笑
  reye(g, 164 * u, 122 * u, 11 * u)
  g.strokeStyle = 'rgba(240,230,255,0.8)'
  g.lineWidth = 3 * u
  g.beginPath(); g.arc(172 * u, 146 * u, 8 * u, 0.3, Math.PI - 0.6); g.stroke()
  cheek(g, 150 * u, 150 * u, 7 * u)
  glint(g, 122 * u, 108 * u, 18 * u, 9 * u, -0.3, 0.4)
}

// ---------- 🐬 小海豚（俯视流线型） ----------
export function drawDolphin (g, S, sway) {
  const u = S / 256
  const sw = sway * 12 * u
  // 尾鳍双叶
  ;[-1, 1].forEach(d => {
    g.fillStyle = '#7fa8c4'
    g.beginPath()
    g.moveTo(74 * u, 128 * u)
    g.quadraticCurveTo((48 - sw / u * d) * u, (128 + d * 10) * u + sw, (38 - sw / u * d) * u, (128 + d * 34) * u + sw * d)
    g.quadraticCurveTo(58 * u, (128 + d * 20) * u, 76 * u, (128 + d * 8) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(55,85,110,0.5)'
    g.lineWidth = 2.5 * u
    g.stroke()
  })
  // 侧鳍
  ;[-1, 1].forEach(d => {
    g.fillStyle = 'rgba(130,165,190,0.85)'
    g.beginPath()
    g.moveTo(150 * u, (128 + d * 26) * u)
    g.quadraticCurveTo(140 * u, (128 + d * 52) * u + sw * d * 0.4, 118 * u, (128 + d * 58) * u + sw * d * 0.5)
    g.quadraticCurveTo(132 * u, (128 + d * 34) * u, 152 * u, (128 + d * 20) * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(55,85,110,0.45)'
    g.lineWidth = 2 * u
    g.stroke()
  })
  // 流线身体
  g.beginPath()
  g.moveTo(214 * u, 128 * u)
  g.bezierCurveTo(210 * u, 106 * u, 178 * u, 92 * u, 146 * u, 94 * u)
  g.bezierCurveTo(108 * u, 98 * u, 82 * u, 112 * u, 72 * u, 128 * u)
  g.bezierCurveTo(82 * u, 144 * u, 108 * u, 158 * u, 146 * u, 162 * u)
  g.bezierCurveTo(178 * u, 164 * u, 210 * u, 150 * u, 214 * u, 128 * u)
  g.closePath()
  g.fillStyle = vol(g, 140 * u, 110 * u, 74 * u, '#d8ecf5', '#8fb8cc', '#527e98')
  g.fill()
  g.strokeStyle = 'rgba(50,78,100,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 背脊浅色条
  g.fillStyle = 'rgba(235,248,252,0.5)'
  ell(g, 150 * u, 120 * u, 56 * u, 12 * u, -0.05)
  g.fill()
  // 背鳍（俯视小叶）
  g.fillStyle = '#6894b0'
  g.beginPath()
  g.moveTo(142 * u, 122 * u)
  g.quadraticCurveTo(118 * u, 118 * u, 108 * u, 128 * u)
  g.quadraticCurveTo(118 * u, 138 * u, 142 * u, 134 * u)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(50,78,100,0.5)'
  g.lineWidth = 2.5 * u
  g.stroke()
  // 吻部
  ell(g, 216 * u, 128 * u, 10 * u, 7 * u)
  g.fillStyle = '#9fc2d4'
  g.fill()
  g.strokeStyle = 'rgba(50,78,100,0.55)'
  g.lineWidth = 2.5 * u
  g.stroke()
  reye(g, 190 * u, 112 * u, 6.5 * u)
  reye(g, 190 * u, 144 * u, 6.5 * u)
  cheek(g, 202 * u, 120 * u, 5 * u)
  cheek(g, 202 * u, 136 * u, 5 * u)
  glint(g, 150 * u, 104 * u, 30 * u, 10 * u, -0.2, 0.55)
}

// ---------- 🦞 小龙虾（大钳子） ----------
export function drawCrayfish (g, S, sway) {
  const u = S / 256
  const sw = sway * 5 * u
  const OUT = 'rgba(130,35,10,0.6)'
  // 触须
  g.strokeStyle = 'rgba(200,70,40,0.55)'
  g.lineWidth = 2.5 * u
  g.lineCap = 'round'
  ;[-1, 1].forEach(d => {
    g.beginPath()
    g.moveTo(168 * u, (128 + d * 8) * u)
    g.quadraticCurveTo(210 * u, (128 + d * 26) * u + sw * d, 236 * u, (128 + d * 14) * u + sw * d * 1.5)
    g.stroke()
  })
  // 尾节（弧带）
  g.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const x = (108 - i * 15) * u
    g.strokeStyle = i % 2 ? '#d84020' : '#ef5530'
    g.lineWidth = (22 - i * 3.5) * u
    g.beginPath()
    g.arc(x, 128 * u, (14 - i * 2) * u, -Math.PI / 2, Math.PI / 2)
    g.stroke()
  }
  // 尾扇
  g.fillStyle = '#ef6540'
  ;[-1, 0, 1].forEach(d => {
    ell(g, 48 * u, (128 + d * 12) * u, 14 * u, 6.5 * u, d * 0.35)
    g.fill()
  })
  g.strokeStyle = OUT
  g.lineWidth = 2 * u
  ;[-1, 0, 1].forEach(d => {
    ell(g, 48 * u, (128 + d * 12) * u, 14 * u, 6.5 * u, d * 0.35)
    g.stroke()
  })
  // 步足
  g.strokeStyle = '#c03a18'
  g.lineWidth = 4.5 * u
  ;[-1, 1].forEach(d => {
    for (let i = 0; i < 3; i++) {
      const x = (122 + i * 16) * u
      g.beginPath()
      g.moveTo(x, (128 + d * 20) * u)
      g.quadraticCurveTo((x + 6 * u), (128 + d * 38) * u, (x - 4 * u) + sw * d, (128 + d * 48) * u)
      g.stroke()
    }
  })
  // 头胸甲
  ell(g, 142 * u, 128 * u, 36 * u, 27 * u)
  g.fillStyle = vol(g, 132 * u, 116 * u, 38 * u, '#ff9a70', '#e05028', '#8e1e08')
  g.fill()
  g.strokeStyle = OUT
  g.lineWidth = 3 * u
  g.stroke()
  g.strokeStyle = 'rgba(130,35,10,0.35)'
  g.lineWidth = 2 * u
  g.beginPath(); g.moveTo(128 * u, 104 * u); g.lineTo(128 * u, 152 * u); g.stroke()
  // 大钳子 ×2
  ;[-1, 1].forEach(d => {
    // 臂
    g.strokeStyle = '#d84020'
    g.lineWidth = 9 * u
    g.beginPath()
    g.moveTo(164 * u, (128 + d * 14) * u)
    g.quadraticCurveTo(184 * u, (128 + d * 26) * u, 196 * u, (128 + d * 34) * u)
    g.stroke()
    // 钳
    g.save()
    g.translate(208 * u, (128 + d * 40) * u)
    g.rotate(d * 0.35)
    ell(g, 0, 0, 17 * u, 12 * u)
    g.fillStyle = vol(g, -4 * u, -4 * u, 18 * u, '#ff9a70', '#e05028', '#8e1e08')
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2.5 * u
    g.stroke()
    // 钳口
    g.fillStyle = '#ffd9c8'
    g.beginPath()
    g.moveTo(10 * u, -d * 6 * u)
    g.lineTo((20 + sway * 2) * u, -d * (12 + sway * 2) * u)
    g.lineTo(16 * u, d * 2 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = OUT
    g.lineWidth = 2 * u
    g.stroke()
    g.restore()
  })
  reye(g, 166 * u, 116 * u, 5.5 * u)
  reye(g, 166 * u, 140 * u, 5.5 * u)
  glint(g, 132 * u, 112 * u, 18 * u, 8 * u, -0.3, 0.45)
}

// ---------- 🟣 小海胆（紫刺球） ----------
export function drawUrchin (g, S, sway) {
  const u = S / 256
  // 刺（两层）
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (i % 3) * 0.05
    const len = (40 + (i * 7) % 12) * u
    const x1 = 128 * u + Math.cos(a) * 26 * u
    const y1 = 128 * u + Math.sin(a) * 26 * u
    const x2 = 128 * u + Math.cos(a) * len
    const y2 = 128 * u + Math.sin(a) * len
    g.strokeStyle = '#4a2a70'
    g.lineWidth = 5 * u
    g.lineCap = 'round'
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
    g.strokeStyle = '#8a5ab8'
    g.lineWidth = 2.2 * u
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke()
  }
  // 球体
  g.beginPath(); g.arc(128 * u, 128 * u, 32 * u, 0, Math.PI * 2)
  g.fillStyle = vol(g, 118 * u, 116 * u, 36 * u, '#b088d8', '#7a4aa8', '#3a1e60')
  g.fill()
  g.strokeStyle = 'rgba(45,20,75,0.6)'
  g.lineWidth = 3 * u
  g.stroke()
  // 表面光点
  g.fillStyle = 'rgba(230,210,255,0.55)'
  ;[[116, 114, 3], [136, 108, 2.5], [146, 126, 2.5], [112, 136, 2.5], [132, 144, 2]].forEach(([px, py, pr]) => {
    g.beginPath(); g.arc(px * u, py * u, pr * u, 0, Math.PI * 2); g.fill()
  })
  // 呆萌眼睛 + 小嘴
  reye(g, 119 * u, 124 * u, 5 * u)
  reye(g, 139 * u, 124 * u, 5 * u)
  g.strokeStyle = 'rgba(240,225,255,0.75)'
  g.lineWidth = 2.5 * u
  g.beginPath(); g.arc(129 * u, 136 * u, 5 * u, 0.25, Math.PI - 0.25); g.stroke()
  cheek(g, 110 * u, 132 * u, 5 * u)
  cheek(g, 148 * u, 132 * u, 5 * u)
  glint(g, 116 * u, 112 * u, 12 * u, 6 * u, -0.4, 0.5)
}

// ---------- 🐰 小海兔（彩虹海蛞蝓） ----------
export function drawSeaslug (g, S, sway) {
  const u = S / 256
  const sw = sway * 6 * u
  // 身体
  const body = () => ell(g, 128 * u, 128 * u, 54 * u, 31 * u)
  body()
  g.fillStyle = vol(g, 114 * u, 114 * u, 52 * u, '#a8e4f4', '#4fb0d4', '#1f7898')
  g.fill()
  g.strokeStyle = 'rgba(25,90,115,0.55)'
  g.lineWidth = 3 * u
  g.stroke()
  // 裙边（粉色波浪）
  g.strokeStyle = '#ff9ac0'
  g.lineWidth = 5 * u
  g.lineCap = 'round'
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    const rx = 54 * u
    const ry = 31 * u
    const px = 128 * u + Math.cos(a) * rx
    const py = 128 * u + Math.sin(a) * ry
    g.beginPath()
    g.arc(px, py, 5.5 * u + Math.sin(a * 3 + sway) * 1.2 * u, a - 1.5, a + 1.5)
    g.stroke()
  }
  // 背部黄色斑点
  g.save()
  body()
  g.clip()
  g.fillStyle = 'rgba(255,220,90,0.85)'
  ;[[104, 116, 5], [128, 108, 6], [152, 118, 5], [116, 138, 4.5], [142, 140, 5]].forEach(([px, py, pr]) => {
    g.beginPath(); g.arc(px * u, py * u, pr * u, 0, Math.PI * 2); g.fill()
  })
  g.fillStyle = 'rgba(20,80,105,0.2)'
  ell(g, 128 * u, 150 * u, 48 * u, 12 * u)
  g.fill()
  g.restore()
  // 头部触角（兔耳）
  ;[-1, 1].forEach(d => {
    g.save()
    g.translate(168 * u, (128 + d * 14) * u)
    g.rotate(d * (0.5 + sway * 0.06))
    const grr = g.createLinearGradient(0, 0, 22 * u, 0)
    grr.addColorStop(0, '#ffb057')
    grr.addColorStop(1, '#f07818')
    g.fillStyle = grr
    g.beginPath()
    g.moveTo(0, -5 * u)
    g.quadraticCurveTo(20 * u, -8 * u, 26 * u, 0)
    g.quadraticCurveTo(20 * u, 8 * u, 0, 5 * u)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(170,80,15,0.55)'
    g.lineWidth = 2 * u
    g.stroke()
    g.restore()
  })
  // 尾部鳃羽
  g.strokeStyle = '#ffb057'
  g.lineWidth = 3.5 * u
  for (let i = -2; i <= 2; i++) {
    g.beginPath()
    g.moveTo(82 * u, 128 * u)
    g.quadraticCurveTo((66 + Math.abs(i) * 2) * u, (128 + i * 10) * u + sw * 0.5, (58 + Math.abs(i) * 3) * u, (128 + i * 14) * u + sw)
    g.stroke()
  }
  reye(g, 158 * u, 120 * u, 4.5 * u)
  reye(g, 158 * u, 136 * u, 4.5 * u)
  cheek(g, 168 * u, 128 * u, 5 * u)
  glint(g, 112 * u, 112 * u, 24 * u, 10 * u, -0.3, 0.5)
}
