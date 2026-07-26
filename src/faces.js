// 日系小动物脸绘制（原创，纯基本图形），画进任意 2D canvas
export const ANIMALS = [
  { key: 'cat',    body: '#fff4e0', line: '#d9a066', tint: '#fff3e0' },
  { key: 'dog',    body: '#e8c39a', line: '#b08a5e', tint: '#f7e8d5' },
  { key: 'rabbit', body: '#ffffff', line: '#d98ca6', tint: '#ffeef4' },
  { key: 'bear',   body: '#c99b6f', line: '#96703f', tint: '#f0e2d0' },
  { key: 'frog',   body: '#a8d878', line: '#6faa46', tint: '#ebf6dd' },
  { key: 'pig',    body: '#ffc7cf', line: '#e08a99', tint: '#ffe9ec' },
  { key: 'panda',  body: '#ffffff', line: '#5a5a5a', tint: '#f0f0f2' },
  { key: 'chick',  body: '#ffe066', line: '#e0a92e', tint: '#fff8d9' }
]

// 把编号 kind 的小动物脸画到 ctx 的 S×S 区域（透明背景）
export function drawFace (ctx, kind, S) {
  const a = ANIMALS[kind]
  const cx = S * 0.5
  const cy = S * 0.56
  const r = S * 0.30

  const dot = (x, y, rr) => { ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill() }
  const circleFill = (x, y, rr, fill, stroke) => {
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2)
    if (fill) { ctx.fillStyle = fill; ctx.fill() }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
  }
  const arcStroke = (x, y, rr, a0, a1) => { ctx.beginPath(); ctx.arc(x, y, rr, a0, a1); ctx.stroke() }
  const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke() }
  const tri = (x0, y0, x1, y1, x2, y2, fill, stroke) => {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath()
    if (fill) { ctx.fillStyle = fill; ctx.fill() }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
  }
  const ellipseRot = (x, y, rx, ry, rot, fill, stroke) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(rx / ry, 1)
    ctx.beginPath(); ctx.arc(0, 0, ry, 0, Math.PI * 2); ctx.restore()
    if (fill) { ctx.fillStyle = fill; ctx.fill() }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke() }
  }
  const ellipse = (x, y, rx, ry, fill, stroke) => ellipseRot(x, y, rx, ry, 0, fill, stroke)
  const face = () => circleFill(cx, cy, r, a.body, a.line)
  const parts = (opt) => {
    opt = opt || {}
    if (!opt.noEyes) {
      ctx.fillStyle = '#4a3b32'
      dot(cx - r * 0.38, cy - r * 0.05, r * 0.10)
      dot(cx + r * 0.38, cy - r * 0.05, r * 0.10)
      ctx.fillStyle = '#ffffff'
      dot(cx - r * 0.41, cy - r * 0.09, r * 0.035)
      dot(cx + r * 0.35, cy - r * 0.09, r * 0.035)
    }
    ctx.fillStyle = 'rgba(255,150,170,0.5)'
    dot(cx - r * 0.58, cy + r * 0.25, r * 0.16)
    dot(cx + r * 0.58, cy + r * 0.25, r * 0.16)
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

  ctx.lineWidth = Math.max(1.5, r * 0.09)
  ctx.strokeStyle = a.line

  switch (a.key) {
    case 'cat':
      tri(cx - r * 0.85, cy - r * 0.45, cx - r * 0.65, cy - r * 1.15, cx - r * 0.15, cy - r * 0.75, a.body, a.line)
      tri(cx + r * 0.85, cy - r * 0.45, cx + r * 0.65, cy - r * 1.15, cx + r * 0.15, cy - r * 0.75, a.body, a.line)
      tri(cx - r * 0.68, cy - r * 0.60, cx - r * 0.60, cy - r * 0.95, cx - r * 0.35, cy - r * 0.70, '#ffb3c1', null)
      tri(cx + r * 0.68, cy - r * 0.60, cx + r * 0.60, cy - r * 0.95, cx + r * 0.35, cy - r * 0.70, '#ffb3c1', null)
      face()
      ctx.strokeStyle = a.line
      ctx.lineWidth = Math.max(1, r * 0.05)
      line(cx - r * 1.25, cy + r * 0.05, cx - r * 0.75, cy + r * 0.10)
      line(cx - r * 1.22, cy + r * 0.30, cx - r * 0.73, cy + r * 0.28)
      line(cx + r * 0.75, cy + r * 0.10, cx + r * 1.25, cy + r * 0.05)
      line(cx + r * 0.73, cy + r * 0.28, cx + r * 1.22, cy + r * 0.30)
      parts({ omega: true })
      break
    case 'dog':
      ellipse(cx - r * 0.85, cy - r * 0.15, r * 0.32, r * 0.60, '#c89b6d', a.line)
      ellipse(cx + r * 0.85, cy - r * 0.15, r * 0.32, r * 0.60, '#c89b6d', a.line)
      face()
      ellipse(cx, cy + r * 0.12, r * 0.13, r * 0.09, '#7a5a40', null)
      parts({})
      break
    case 'rabbit':
      ellipse(cx - r * 0.42, cy - r * 1.05, r * 0.24, r * 0.62, a.body, a.line)
      ellipse(cx + r * 0.42, cy - r * 1.05, r * 0.24, r * 0.62, a.body, a.line)
      ellipse(cx - r * 0.42, cy - r * 1.02, r * 0.11, r * 0.42, '#ffc7d4', null)
      ellipse(cx + r * 0.42, cy - r * 1.02, r * 0.11, r * 0.42, '#ffc7d4', null)
      face()
      ctx.fillStyle = '#ff9aa8'
      dot(cx, cy + r * 0.10, r * 0.08)
      parts({ omega: true })
      break
    case 'bear':
      circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.30, a.body, a.line)
      circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.30, a.body, a.line)
      circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.15, '#e8cfae', null)
      circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.15, '#e8cfae', null)
      face()
      ellipse(cx, cy + r * 0.22, r * 0.34, r * 0.26, '#efdcbe', null)
      ctx.fillStyle = '#6b4e35'
      dot(cx, cy + r * 0.10, r * 0.09)
      parts({ noMouth: true })
      ctx.strokeStyle = '#6b4e35'
      ctx.lineWidth = Math.max(1.2, r * 0.06)
      arcStroke(cx, cy + r * 0.26, r * 0.10, 0.15 * Math.PI, 0.85 * Math.PI)
      break
    case 'frog':
      circleFill(cx - r * 0.52, cy - r * 0.80, r * 0.30, a.body, a.line)
      circleFill(cx + r * 0.52, cy - r * 0.80, r * 0.30, a.body, a.line)
      face()
      ctx.fillStyle = '#4a3b32'
      dot(cx - r * 0.52, cy - r * 0.82, r * 0.11)
      dot(cx + r * 0.52, cy - r * 0.82, r * 0.11)
      ctx.fillStyle = '#ffffff'
      dot(cx - r * 0.56, cy - r * 0.86, r * 0.04)
      dot(cx + r * 0.48, cy - r * 0.86, r * 0.04)
      parts({ noEyes: true, noMouth: true })
      ctx.strokeStyle = '#5e8f3a'
      ctx.lineWidth = Math.max(1.4, r * 0.07)
      arcStroke(cx, cy + r * 0.05, r * 0.38, 0.12 * Math.PI, 0.88 * Math.PI)
      break
    case 'pig':
      tri(cx - r * 0.80, cy - r * 0.50, cx - r * 0.50, cy - r * 1.00, cx - r * 0.15, cy - r * 0.70, a.body, a.line)
      tri(cx + r * 0.80, cy - r * 0.50, cx + r * 0.50, cy - r * 1.00, cx + r * 0.15, cy - r * 0.70, a.body, a.line)
      face()
      ellipse(cx, cy + r * 0.15, r * 0.30, r * 0.20, '#ff9fb0', a.line)
      ctx.fillStyle = '#d96a80'
      dot(cx - r * 0.11, cy + r * 0.15, r * 0.05)
      dot(cx + r * 0.11, cy + r * 0.15, r * 0.05)
      parts({ noMouth: true })
      break
    case 'panda':
      circleFill(cx - r * 0.70, cy - r * 0.70, r * 0.28, '#3d3d3d', null)
      circleFill(cx + r * 0.70, cy - r * 0.70, r * 0.28, '#3d3d3d', null)
      face()
      ellipseRot(cx - r * 0.38, cy - r * 0.02, r * 0.20, r * 0.28, -0.35, '#3d3d3d')
      ellipseRot(cx + r * 0.38, cy - r * 0.02, r * 0.20, r * 0.28, 0.35, '#3d3d3d')
      ctx.fillStyle = '#ffffff'
      dot(cx - r * 0.36, cy - r * 0.05, r * 0.055)
      dot(cx + r * 0.40, cy - r * 0.05, r * 0.055)
      ctx.fillStyle = '#3d3d3d'
      dot(cx, cy + r * 0.16, r * 0.09)
      parts({ noEyes: true, noMouth: true })
      ctx.strokeStyle = '#3d3d3d'
      ctx.lineWidth = Math.max(1.2, r * 0.06)
      arcStroke(cx, cy + r * 0.30, r * 0.10, 0.15 * Math.PI, 0.85 * Math.PI)
      break
    case 'chick':
      ctx.strokeStyle = a.line
      ctx.lineWidth = Math.max(1.4, r * 0.07)
      ctx.beginPath()
      ctx.moveTo(cx, cy - r * 0.95)
      ctx.quadraticCurveTo(cx + r * 0.25, cy - r * 1.35, cx + r * 0.05, cy - r * 1.45)
      ctx.stroke()
      face()
      tri(cx - r * 0.14, cy + r * 0.08, cx + r * 0.14, cy + r * 0.08, cx, cy + r * 0.30, '#ff9f2e', null)
      parts({ noMouth: true })
      break
  }
}
