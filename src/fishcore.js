// =============================================================
// 捞鱼趣（暂定名）— 夜市捞金鱼 · 2D 版核心
// 小生物在盆里游动，点按=捞起进托盘，三个相同消除
// 纯 Canvas 2D，无引擎依赖；由入口注入 canvas / 音频钩子
// =============================================================
import { CREATURES } from './fishart.js'

export function createGame (deps) {
  const { canvas, W, H, DPR, makeCanvas, play, startBgm } = deps
  const ctx = canvas.getContext('2d')
  ctx.scale(DPR, DPR)

  const TITLE = '捞鱼趣'
  const USE_KINDS = 6
  const PER_KIND = 6          // 每种 6 只（3 的倍数）
  const MATCH = 3
  const SLOT_COUNT = 7

  // 盆的几何
  const CX = W / 2
  const CY = Math.min(H * 0.44, H - 320)
  const R = Math.min(W * 0.46, CY - 96)   // 水面半径

  // ---------- 预渲染小生物（每种 3 帧摆尾动画） ----------
  const SPR = 224
  const frames = CREATURES.map(def => {
    return [-1, 0, 1].map(sway => {
      const c = makeCanvas(SPR, SPR)
      def.draw(c.getContext('2d'), SPR, sway)
      return c
    })
  })
  // 托盘图标（圆底 + 生物）
  const icons = CREATURES.map((def, k) => {
    const S = 160
    const c = makeCanvas(S, S)
    const g = c.getContext('2d')
    g.fillStyle = def.tint
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); g.fill()
    g.lineWidth = 5
    g.strokeStyle = def.line
    g.stroke()
    g.drawImage(frames[k][1], S * 0.08, S * 0.08, S * 0.84, S * 0.84)
    return c
  })

  // ---------- 游戏状态 ----------
  let fish = []      // { kind, x, y, a(朝向), t(相位), state:'swim'|'fly'|'gone', ft, fx0..身位 }
  let slots = []     // { kind, x, state:'in'|'idle'|'pop', t }
  let pellets = []   // 鱼食 { x, y, life }
  let ripples = []   // { x, y, t, big }
  let drops = []     // 水花 { x, y, vx, vy, t }
  let nets = []      // 纸网闪现 { x, y, t }
  let state = 'playing'
  let restartRect = null
  let time = 0

  const slotSize = Math.min((W * 0.92) / SLOT_COUNT, 56)
  const trayW = slotSize * SLOT_COUNT
  const trayX = (W - trayW) / 2
  const trayY = H - slotSize - 22
  const feedRect = { x: W - 100, y: 78, w: 88, h: 36 }

  function spawn () {
    fish = []
    const pool = []
    for (let k = 0; k < USE_KINDS; k++) for (let i = 0; i < PER_KIND; i++) pool.push(k)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    pool.forEach((kind, i) => {
      const a = Math.random() * Math.PI * 2
      const d = Math.sqrt(Math.random()) * (R - 46)
      fish.push({
        kind,
        x: CX + Math.cos(a) * d,
        y: CY + Math.sin(a) * d,
        a: Math.random() * Math.PI * 2,
        t: Math.random() * 10,
        state: 'swim',
        ft: 0,
        fx: 0, fy: 0, tx: 0, ty: 0, tScale: 1
      })
    })
  }
  function resetGame () {
    slots = []
    pellets = []
    ripples = []
    drops = []
    nets = []
    state = 'playing'
    restartRect = null
    spawn()
  }

  // ---------- 环境元素 ----------
  // 灯笼光斑（水面暖光）
  const lanterns = [
    { x: CX - R * 0.4, y: CY - R * 0.35, r: R * 0.5 },
    { x: CX + R * 0.45, y: CY + R * 0.25, r: R * 0.42 }
  ]
  // 浮萍
  const weeds = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4
    weeds.push({ x: CX + Math.cos(a) * R * 0.72, y: CY + Math.sin(a) * R * 0.72, s: 6 + (i % 3) * 3, ph: i })
  }
  // 夜市背景灯（bokeh）
  const bokeh = []
  for (let i = 0; i < 9; i++) {
    bokeh.push({
      x: (i * 97 + 40) % W,
      y: (i * 53) % 90 + (i % 2 ? H - 90 : 0) * 0,
      r: 14 + (i * 31) % 22,
      warm: i % 3 !== 0
    })
  }

  // ---------- 交互 ----------
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
  const flyingCount = () => fish.filter(f => f.state === 'fly').length
  const slotCenterX = i => trayX + i * slotSize + slotSize / 2
  const slotCenterY = trayY + slotSize / 2

  function feed () {
    play('click')
    const a = Math.random() * Math.PI * 2
    const d = Math.random() * R * 0.5
    const fx = CX + Math.cos(a) * d
    const fy = CY + Math.sin(a) * d
    for (let i = 0; i < 6; i++) {
      pellets.push({
        x: fx + (Math.random() - 0.5) * 50,
        y: fy + (Math.random() - 0.5) * 50,
        life: 7
      })
      ripples.push({ x: fx, y: fy, t: 0, big: false })
    }
  }

  function onTap (sx, sy) {
    startBgm()
    if (state !== 'playing') {
      if (inRect(restartRect, sx, sy)) resetGame()
      return
    }
    if (inRect(feedRect, sx, sy)) { feed(); return }
    if (slots.length + flyingCount() >= SLOT_COUNT) return
    // 找命中的鱼（距离最近優先）
    let best = null; let bd = 1e9
    for (const f of fish) {
      if (f.state !== 'swim') continue
      const d = Math.hypot(sx - f.x, sy - f.y)
      if (d < CREATURES[f.kind].r * 1.35 && d < bd) { best = f; bd = d }
    }
    if (!best) {
      // 点到水里 → 只起涟漪
      if (Math.hypot(sx - CX, sy - CY) < R) ripples.push({ x: sx, y: sy, t: 0, big: false })
      return
    }
    // 捞起！
    const idx = slots.filter(s => s.state !== 'pop' && s.kind <= best.kind).length
    best.state = 'fly'
    best.ft = 0
    best.fx = best.x
    best.fy = best.y
    best.tx = slotCenterX(Math.min(idx, SLOT_COUNT - 1))
    best.ty = slotCenterY
    nets.push({ x: best.x, y: best.y, t: 0 })
    ripples.push({ x: best.x, y: best.y, t: 0, big: true })
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2
      drops.push({
        x: best.x, y: best.y,
        vx: Math.cos(a) * (60 + Math.random() * 120),
        vy: Math.sin(a) * (60 + Math.random() * 120) - 120,
        t: 0
      })
    }
    play('click')
  }

  // ---------- 托盘 ----------
  function addToSlots (kind) {
    const entry = { kind, x: null, state: 'in', t: 0 }
    let idx = slots.findIndex(s => s.kind > kind)
    if (idx === -1) idx = slots.length
    slots.splice(idx, 0, entry)
    const same = slots.filter(s => s.kind === kind && s.state !== 'pop')
    if (same.length >= MATCH) {
      same.slice(0, MATCH).forEach(s => { s.state = 'pop'; s.t = 0 })
      play('match')
    }
    const alive = slots.filter(s => s.state !== 'pop').length
    if (alive >= SLOT_COUNT && same.length < MATCH) {
      state = 'lose'
      play('lose')
    }
  }
  function checkWin () {
    if (state !== 'playing') return
    if (fish.every(f => f.state === 'gone') && slots.length === 0) {
      state = 'win'
      play('win')
    }
  }

  // ---------- 更新 ----------
  function update (dt) {
    time += dt
    // 鱼游动
    for (const f of fish) {
      if (f.state === 'swim') {
        const def = CREATURES[f.kind]
        // 觅食：朝最近的鱼食游
        let target = null; let td = 1e9
        for (const p of pellets) {
          const d = Math.hypot(p.x - f.x, p.y - f.y)
          if (d < td) { td = d; target = p }
        }
        if (target) {
          const ta = Math.atan2(target.y - f.y, target.x - f.x)
          let da = ta - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 4)
          if (td < 14) { target.life = 0; ripples.push({ x: target.x, y: target.y, t: 0, big: false }) }
        } else {
          f.a += (Math.random() - 0.5) * def.spin * 2.2 * dt
        }
        // 靠边转向
        const dc = Math.hypot(f.x - CX, f.y - CY)
        if (dc > R - def.r - 14) {
          const ta = Math.atan2(CY - f.y, CX - f.x)
          let da = ta - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 3)
        }
        const sp = def.speed * (target ? 2.2 : 1)
        f.x += Math.cos(f.a) * sp * dt
        f.y += Math.sin(f.a) * sp * dt
        f.t += dt
      } else if (f.state === 'fly') {
        f.ft += dt / 0.45
        const k = Math.min(1, f.ft)
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
        f.x = f.fx + (f.tx - f.fx) * e
        f.y = f.fy + (f.ty - f.fy) * e - Math.sin(k * Math.PI) * 56
        f.tScale = 1 - 0.45 * e
        if (k >= 1) {
          f.state = 'gone'
          addToSlots(f.kind)
        }
      }
    }
    // 轻度分离（只在游动鱼之间）
    const swimming = fish.filter(f => f.state === 'swim')
    for (let i = 0; i < swimming.length; i++) {
      for (let j = i + 1; j < swimming.length; j++) {
        const a = swimming[i]; const b = swimming[j]
        const rr = (CREATURES[a.kind].r + CREATURES[b.kind].r) * 0.8
        const dx = b.x - a.x; const dy = b.y - a.y
        const d = Math.hypot(dx, dy)
        if (d > 0 && d < rr) {
          const push = (rr - d) / 2
          const nx = dx / d; const ny = dy / d
          a.x -= nx * push; a.y -= ny * push
          b.x += nx * push; b.y += ny * push
        }
      }
    }
    // 粒子们
    pellets = pellets.filter(p => (p.life -= dt) > 0)
    ripples.forEach(r => { r.t += dt })
    ripples = ripples.filter(r => r.t < 1)
    drops.forEach(d => {
      d.t += dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 500 * dt
    })
    drops = drops.filter(d => d.t < 0.7)
    nets.forEach(n => { n.t += dt })
    nets = nets.filter(n => n.t < 0.35)
    // 随机环境涟漪
    if (Math.random() < dt * 0.7) {
      const a = Math.random() * Math.PI * 2
      const d = Math.random() * R * 0.8
      ripples.push({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, t: 0, big: false })
    }
    // 托盘动画
    let popDone = false
    for (let i = slots.length - 1; i >= 0; i--) {
      const s = slots[i]
      const aliveBefore = slots.slice(0, i).filter(o => o.state !== 'pop').length
      const tx = slotCenterX(aliveBefore)
      if (s.x === null) s.x = tx
      s.x += (tx - s.x) * Math.min(1, dt * 14)
      if (s.state === 'in') {
        s.t += dt / 0.15
        if (s.t >= 1) { s.state = 'idle'; s.t = 1 }
      } else if (s.state === 'pop') {
        s.t += dt / 0.22
        if (s.t >= 1) { slots.splice(i, 1); popDone = true }
      }
    }
    if (popDone) checkWin()
  }

  // ---------- 绘制 ----------
  function rr2 (x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function render () {
    // ----- 夜市背景 -----
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#232840')
    bg.addColorStop(1, '#39304a')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    // 暖色 bokeh 灯
    bokeh.forEach((b, i) => {
      const tw = 0.5 + 0.5 * Math.sin(time * 1.2 + i * 1.7)
      const g2 = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r)
      g2.addColorStop(0, b.warm ? 'rgba(255,180,100,' + (0.16 + tw * 0.1) + ')' : 'rgba(150,200,255,' + (0.10 + tw * 0.06) + ')')
      g2.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g2
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill()
    })

    // ----- 搪瓷盆 -----
    // 盆外圈（白搪瓷 + 蓝边）
    ctx.fillStyle = '#f4f1e8'
    ctx.beginPath(); ctx.arc(CX, CY, R + 26, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#3f6bb5'
    ctx.lineWidth = 6
    ctx.beginPath(); ctx.arc(CX, CY, R + 23, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(CX, CY, R + 26, 0, Math.PI * 2); ctx.stroke()
    // 水
    const water = ctx.createRadialGradient(CX - R * 0.3, CY - R * 0.35, R * 0.1, CX, CY, R * 1.05)
    water.addColorStop(0, '#63c7c9')
    water.addColorStop(0.7, '#3d9db2')
    water.addColorStop(1, '#2c7d96')
    ctx.fillStyle = water
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.fill()
    // 盆内缘阴影
    ctx.strokeStyle = 'rgba(20,60,80,0.35)'
    ctx.lineWidth = 10
    ctx.beginPath(); ctx.arc(CX, CY, R - 4, 0, Math.PI * 2); ctx.stroke()
    // 灯笼光斑
    ctx.save()
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip()
    lanterns.forEach((l, i) => {
      const wob = Math.sin(time * 0.8 + i * 2) * 8
      const g2 = ctx.createRadialGradient(l.x + wob, l.y, 4, l.x + wob, l.y, l.r)
      g2.addColorStop(0, 'rgba(255,190,120,0.22)')
      g2.addColorStop(1, 'rgba(255,190,120,0)')
      ctx.fillStyle = g2
      ctx.beginPath(); ctx.arc(l.x + wob, l.y, l.r, 0, Math.PI * 2); ctx.fill()
    })

    // 浮萍
    weeds.forEach(wd => {
      const wob = Math.sin(time * 0.6 + wd.ph) * 4
      ctx.fillStyle = 'rgba(110,190,110,0.85)'
      ctx.beginPath(); ctx.arc(wd.x + wob, wd.y, wd.s, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(140,215,130,0.9)'
      ctx.beginPath(); ctx.arc(wd.x + wob + wd.s * 0.7, wd.y - wd.s * 0.5, wd.s * 0.6, 0, Math.PI * 2); ctx.fill()
    })

    // 鱼食
    pellets.forEach(p => {
      ctx.fillStyle = '#b8865a'
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(90,60,30,0.5)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    })

    // ----- 鱼（影子 + 本体，游动的在水里裁剪内） -----
    const order = fish.filter(f => f.state === 'swim')
    for (const f of order) {
      const def = CREATURES[f.kind]
      const size = def.r * 2.9
      // 水底影子
      ctx.save()
      ctx.translate(f.x + 5, f.y + 8)
      ctx.rotate(f.a)
      ctx.scale(1, 0.85)
      ctx.fillStyle = 'rgba(10,40,55,0.22)'
      ctx.beginPath(); ctx.arc(0, 0, def.r * 0.95, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
      // 本体（3 帧摆尾）
      const fi = [0, 1, 2, 1][Math.floor((f.t * 6 + f.kind) % 4)]
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.a)
      ctx.drawImage(frames[f.kind][fi], -size / 2, -size / 2, size, size)
      ctx.restore()
    }

    // 涟漪
    ripples.forEach(r => {
      const k = r.t
      const rad = (r.big ? 14 : 8) + k * (r.big ? 52 : 30)
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - k)) + ')'
      ctx.lineWidth = r.big ? 3 : 2
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke()
    })
    ctx.restore() // 结束水面裁剪

    // 水花（可飞出盆）
    drops.forEach(d => {
      ctx.fillStyle = 'rgba(160,225,235,' + (0.85 * (1 - d.t / 0.7)) + ')'
      ctx.beginPath(); ctx.arc(d.x, d.y, 3.2, 0, Math.PI * 2); ctx.fill()
    })
    // 纸网闪现
    nets.forEach(n => {
      const k = n.t / 0.35
      ctx.save()
      ctx.globalAlpha = 1 - k
      ctx.strokeStyle = '#fff4e0'
      ctx.lineWidth = 5
      ctx.beginPath(); ctx.arc(n.x, n.y, 34 + k * 10, 0, Math.PI * 2); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,244,224,0.55)'
      ctx.lineWidth = 1.5
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath()
        ctx.moveTo(n.x - 30, n.y + i * 12)
        ctx.lineTo(n.x + 30, n.y + i * 12)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(n.x + i * 12, n.y - 30)
        ctx.lineTo(n.x + i * 12, n.y + 30)
        ctx.stroke()
      }
      // 网柄
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 7
      ctx.beginPath()
      ctx.moveTo(n.x + 28, n.y + 24)
      ctx.lineTo(n.x + 62, n.y + 58)
      ctx.stroke()
      ctx.restore()
    })

    // ----- 飞行中的鱼（最上层） -----
    for (const f of fish) {
      if (f.state !== 'fly') continue
      const def = CREATURES[f.kind]
      const size = def.r * 2.9 * f.tScale
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(-0.3)
      ctx.drawImage(frames[f.kind][1], -size / 2, -size / 2, size, size)
      ctx.restore()
    }

    // ----- HUD -----
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#ffeed6'
    ctx.font = 'bold 26px sans-serif'
    ctx.fillText(TITLE, W / 2, 40)
    const left = fish.filter(f => f.state !== 'gone').length + slots.filter(s => s.state !== 'pop').length
    ctx.fillStyle = 'rgba(255,238,214,0.65)'
    ctx.font = '14px sans-serif'
    ctx.fillText('缸里还剩 ' + left + ' 只', W / 2, 68)

    // 撒鱼食按钮
    ctx.fillStyle = 'rgba(255,250,240,0.95)'
    rr2(feedRect.x, feedRect.y, feedRect.w, feedRect.h, feedRect.h / 2)
    ctx.fill()
    ctx.strokeStyle = '#e8b070'
    ctx.lineWidth = 2.5
    rr2(feedRect.x + 1.5, feedRect.y + 1.5, feedRect.w - 3, feedRect.h - 3, (feedRect.h - 3) / 2)
    ctx.stroke()
    ctx.fillStyle = '#7a5636'
    ctx.font = 'bold 15px sans-serif'
    ctx.fillText('🍚 撒鱼食', feedRect.x + feedRect.w / 2, feedRect.y + feedRect.h / 2 + 1)

    // 托盘
    ctx.fillStyle = 'rgba(255,250,240,0.96)'
    rr2(trayX - 12, trayY - 12, trayW + 24, slotSize + 24, 16)
    ctx.fill()
    ctx.strokeStyle = '#e8b070'
    ctx.lineWidth = 3
    rr2(trayX - 12, trayY - 12, trayW + 24, slotSize + 24, 16)
    ctx.stroke()
    for (let i = 0; i < SLOT_COUNT; i++) {
      ctx.fillStyle = '#f5e8d0'
      rr2(trayX + i * slotSize + 3, trayY + 3, slotSize - 6, slotSize - 6, 10)
      ctx.fill()
    }
    // 槽位内容
    slots.forEach(s => {
      let sc = slotSize - 6
      let alpha = 1
      if (s.state === 'in') sc *= 0.4 + 0.6 * s.t
      if (s.state === 'pop') { sc *= 1 + 0.5 * s.t; alpha = 1 - s.t }
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.drawImage(icons[s.kind], s.x - sc / 2, slotCenterY - sc / 2, sc, sc)
      ctx.restore()
    })

    // 结算
    if (state !== 'playing') {
      ctx.fillStyle = 'rgba(15,20,40,0.6)'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.8, 300); const h = 190
      const x = (W - w) / 2; const y = (H - h) / 2
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 27px sans-serif'
      ctx.fillText(state === 'win' ? '一网打尽！🎉' : '小桶装满了…', W / 2, y + 58)
      const bw = 150; const bh = 48
      restartRect = { x: (W - bw) / 2, y: y + h - 76, w: bw, h: bh }
      ctx.fillStyle = '#ff8a70'
      rr2(restartRect.x, restartRect.y, bw, bh, 24)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 20px sans-serif'
      ctx.fillText('再来一缸', W / 2, restartRect.y + bh / 2)
    }
  }

  // ---------- 主循环 ----------
  let last = -1
  function frame (now) {
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
    last = now
    if (state === 'playing') update(dt)
    else { ripples.forEach(r => { r.t += dt }); ripples = ripples.filter(r => r.t < 1) }
    render()
  }

  spawn()
  return { frame, onTap }
}
