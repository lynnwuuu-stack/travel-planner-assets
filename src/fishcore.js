// =============================================================
// 捞鱼趣（暂定名）— 夜市捞金鱼 · 2D 版核心 v2
// 难度机制：潜水窗口（捞不到）/ 惊鱼四窜 / 鱼食限 3 次
// 精致化：焦散光纹、波光、软阴影、回弹动画、气泡特效、暗角
// =============================================================
import { CREATURES } from './fishart.js'

export function createGame (deps) {
  const { canvas, W, H, DPR, makeCanvas, play, startBgm } = deps
  const ctx = canvas.getContext('2d')
  ctx.scale(DPR, DPR)

  const TITLE = '捞鱼趣'
  const MATCH = 3
  const SLOT_COUNT = 7
  const FEED_MAX = 3
  const BASIN_CAP = 40                                  // 盆内同时最多数量
  const TOTAL = CREATURES.reduce((s, d) => s + d.count, 0)

  const CX = W / 2
  const CY = Math.min(H * 0.44, H - 320)
  const R = Math.min(W * 0.46, CY - 96)

  // ---------- 预渲染 ----------
  const SPR = 224
  const frames = CREATURES.map(def => {
    const fs = [-1, 0, 1].map(sway => {
      const c = makeCanvas(SPR, SPR)
      def.draw(c.getContext('2d'), SPR, sway)
      return c
    })
    if (def.inflate) {              // 河豚：第 4 帧 = 充气态
      const c = makeCanvas(SPR, SPR)
      def.draw(c.getContext('2d'), SPR, 0, true)
      fs.push(c)
    }
    return fs
  })
  // 水下剪影（潜水时用干净的单色影子，不再用发灰的原图）
  const silhouettes = CREATURES.map((def, k) => {
    const c = makeCanvas(SPR, SPR)
    const g = c.getContext('2d')
    g.drawImage(frames[k][1], 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = '#3d93ad'
    g.fillRect(0, 0, SPR, SPR)
    return c
  })
  const icons = CREATURES.map((def, k) => {
    const S = 160
    const c = makeCanvas(S, S)
    const g = c.getContext('2d')
    const grd = g.createRadialGradient(S * 0.38, S * 0.36, S * 0.08, S / 2, S / 2, S * 0.52)
    grd.addColorStop(0, '#ffffff')
    grd.addColorStop(1, def.tint)
    g.fillStyle = grd
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); g.fill()
    g.lineWidth = 5
    g.strokeStyle = def.line
    g.stroke()
    g.drawImage(frames[k][1], S * 0.08, S * 0.08, S * 0.84, S * 0.84)
    return c
  })

  // ---------- 状态 ----------
  let fish = []
  let queue = []       // 未入场的（分批补货）
  let slots = []
  let pellets = []
  let ripples = []
  let drops = []
  let nets = []
  let popfx = []       // 消除气泡
  let floats = []      // 漂浮提示文字
  let state = 'playing'
  let restartRect = null
  let time = 0
  let feedLeft = FEED_MAX
  let refillTimer = 0

  const slotSize = Math.min((W * 0.92) / SLOT_COUNT, 56)
  const trayW = slotSize * SLOT_COUNT
  const trayX = (W - trayW) / 2
  const trayY = H - slotSize - 22
  const feedRect = { x: W - 116, y: 78, w: 104, h: 36 }

  function makeFish (kind, dropIn) {
    const a = Math.random() * Math.PI * 2
    const d = Math.sqrt(Math.random()) * (R - 44)
    const surf = dropIn ? true : Math.random() < 0.6
    return {
      kind,
      x: CX + Math.cos(a) * d,
      y: CY + Math.sin(a) * d,
      a: Math.random() * Math.PI * 2,
      baseRot: Math.random() * Math.PI * 2,   // 定点物件的固定朝向
      t: Math.random() * 10,
      state: dropIn ? 'drop' : 'swim',
      dropT: 0,
      surf,                          // 目标：浮/潜
      k: surf ? 1 : 0,               // 当前浮出程度 0..1
      flipAt: time + 3 + Math.random() * 8,
      dart: 0,                       // 受惊剩余时间
      ft: 0, fx: 0, fy: 0, tx: 0, ty: 0, tScale: 1
    }
  }
  function spawn () {
    fish = []
    queue = []
    CREATURES.forEach((def, k) => {
      for (let i = 0; i < def.count; i++) queue.push(k)
    })
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[queue[i], queue[j]] = [queue[j], queue[i]]
    }
    // 首批直接就位
    for (let i = 0; i < BASIN_CAP && queue.length; i++) {
      fish.push(makeFish(queue.pop(), false))
    }
  }
  function basinCount () {
    return fish.filter(f => f.state === 'swim' || f.state === 'drop').length
  }
  function resetGame () {
    slots = []; pellets = []; ripples = []; drops = []; nets = []; popfx = []; floats = []
    state = 'playing'
    restartRect = null
    feedLeft = FEED_MAX
    spawn()
  }

  // ---------- 环境 ----------
  const lanterns = [
    { x: CX - R * 0.4, y: CY - R * 0.35, r: R * 0.5 },
    { x: CX + R * 0.45, y: CY + R * 0.25, r: R * 0.42 }
  ]
  // 盆底装饰：珊瑚丛 / 鹅卵石 / 海草 / 气泡柱
  const corals = []
  ;[[0.68, 0.5, '#f08a9c'], [2.2, 0.72, '#f0a060'], [3.8, 0.62, '#e87a8c'], [5.3, 0.7, '#f0b060']].forEach(([ang, rr, col], ci) => {
    corals.push({ x: CX + Math.cos(ang) * R * rr, y: CY + Math.sin(ang) * R * rr, col, ph: ci * 1.7 })
  })
  const pebbles = []
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.9
    const rr = 0.3 + (i % 4) * 0.16
    pebbles.push({ x: CX + Math.cos(a) * R * rr, y: CY + Math.sin(a) * R * rr, s: 7 + (i * 13) % 9, rot: i })
  }
  const kelps = []
  ;[[1.4, 0.8], [2.9, 0.85], [4.6, 0.78]].forEach(([ang, rr], ki) => {
    kelps.push({ x: CX + Math.cos(ang) * R * rr, y: CY + Math.sin(ang) * R * rr, ph: ki * 2.1 })
  })
  let bubs = []
  const bokeh = []
  for (let i = 0; i < 9; i++) {
    bokeh.push({ x: (i * 97 + 40) % W, y: (i * 53) % 90, r: 14 + (i * 31) % 22, warm: i % 3 !== 0 })
  }
  // 波光粒子
  const sparkles = []
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    sparkles.push({ x: CX + Math.cos(a) * R * (0.2 + (i % 5) * 0.15), y: CY + Math.sin(a) * R * (0.25 + (i % 4) * 0.16), ph: i * 0.9 })
  }

  // ---------- 交互 ----------
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
  const flyingCount = () => fish.filter(f => f.state === 'fly').length
  const slotCenterX = i => trayX + i * slotSize + slotSize / 2
  const slotCenterY = trayY + slotSize / 2

  function feed () {
    if (feedLeft <= 0) return
    feedLeft--
    play('click')
    const a = Math.random() * Math.PI * 2
    const d = Math.random() * R * 0.45
    const fx = CX + Math.cos(a) * d
    const fy = CY + Math.sin(a) * d
    for (let i = 0; i < 6; i++) {
      pellets.push({ x: fx + (Math.random() - 0.5) * 56, y: fy + (Math.random() - 0.5) * 56, life: 7 })
    }
    ripples.push({ x: fx, y: fy, t: 0, big: true })
    // 鱼食引诱：附近潜水的鱼上浮
    for (const f of fish) {
      if (f.state !== 'swim') continue
      if (Math.hypot(f.x - fx, f.y - fy) < R * 0.66 && !f.surf) {
        f.surf = true
        f.flipAt = time + 6 + Math.random() * 4
        ripples.push({ x: f.x, y: f.y, t: 0, big: false })
      }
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
    let best = null; let bd = 1e9
    for (const f of fish) {
      if (f.state !== 'swim' || f.k < 0.7) continue   // 潜水中的捞不到
      const d = Math.hypot(sx - f.x, sy - f.y)
      if (d < CREATURES[f.kind].r * 1.35 && d < bd) { best = f; bd = d }
    }
    if (!best) {
      if (Math.hypot(sx - CX, sy - CY) < R) ripples.push({ x: sx, y: sy, t: 0, big: false })
      return
    }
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
    // 惊鱼：附近的鱼四窜
    for (const f of fish) {
      if (f.state !== 'swim' || f === best) continue
      if (Math.hypot(f.x - best.x, f.y - best.y) < 95) {
        f.dart = 0.9
        f.a += (Math.random() - 0.5) * 2.5
      }
    }
    play('click')
  }

  // ---------- 托盘 ----------
  function addToSlots (kind) {
    const entry = { kind, x: null, state: 'in', t: 0 }
    let idx = slots.findIndex(s => s.kind > kind)
    if (idx === -1) idx = slots.length
    slots.splice(idx, 0, entry)
    // 黄金锦鲤：奖励 1 次鱼食
    if (CREATURES[kind].rare) {
      feedLeft = Math.min(9, feedLeft + 1)
      floats.push({ x: W / 2, y: trayY - 30, text: '✨ 鱼食 +1', t: 0 })
    }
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
    if (queue.length === 0 && fish.every(f => f.state === 'gone') && slots.length === 0) {
      state = 'win'
      play('win')
    }
  }

  // ---------- 更新 ----------
  function update (dt) {
    time += dt
    // 分批补货：盆里不满且还有存货 → 扑通扑通往里倒
    if (queue.length && basinCount() < BASIN_CAP) {
      refillTimer -= dt
      if (refillTimer <= 0) {
        refillTimer = 0.3
        fish.push(makeFish(queue.pop(), true))
      }
    }
    for (const f of fish) {
      if (f.state === 'drop') {
        f.dropT += dt / 0.45
        if (f.dropT >= 1) {
          f.state = 'swim'
          ripples.push({ x: f.x, y: f.y, t: 0, big: true })
          for (let i = 0; i < 4; i++) {
            const a2 = Math.random() * Math.PI * 2
            drops.push({
              x: f.x, y: f.y,
              vx: Math.cos(a2) * (50 + Math.random() * 90),
              vy: Math.sin(a2) * (50 + Math.random() * 90) - 100,
              t: 0
            })
          }
        }
      } else if (f.state === 'swim') {
        const def = CREATURES[f.kind]
        // 浮潜切换
        if (time > f.flipAt) {
          f.surf = !f.surf
          f.flipAt = time + (f.surf ? 5 + Math.random() * 5 : 3 + Math.random() * 3.5)
          if (f.surf) ripples.push({ x: f.x, y: f.y, t: 0, big: false })
        }
        f.k += ((f.surf ? 1 : 0) - f.k) * Math.min(1, dt * 2.6)
        // 觅食
        let target = null; let td = 1e9
        for (const p of pellets) {
          const d = Math.hypot(p.x - f.x, p.y - f.y)
          if (d < td) { td = d; target = p }
        }
        if (target && f.k > 0.5 && !def.stationary) {
          const ta = Math.atan2(target.y - f.y, target.x - f.x)
          let da = ta - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 4)
          if (td < 14) { target.life = 0; ripples.push({ x: target.x, y: target.y, t: 0, big: false }) }
        } else if (def.edgeCrawl) {
          // 海螺：贴着盆边爬
          const ang = Math.atan2(f.y - CY, f.x - CX)
          const dc2 = Math.hypot(f.x - CX, f.y - CY)
          const targetA = ang + Math.PI / 2 + (R - 30 - dc2) * 0.02
          let da = targetA - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 2)
        } else if (def.school) {
          // 小蓝鱼：向同类聚拢
          let sx = 0; let sy = 0; let n = 0
          for (const o of fish) {
            if (o !== f && o.kind === f.kind && o.state === 'swim') { sx += o.x; sy += o.y; n++ }
          }
          if (n > 0) {
            const ta = Math.atan2(sy / n - f.y, sx / n - f.x)
            let da = ta - f.a
            while (da > Math.PI) da -= Math.PI * 2
            while (da < -Math.PI) da += Math.PI * 2
            f.a += da * Math.min(1, dt * 0.8)
          }
          f.a += (Math.random() - 0.5) * def.spin * 2.2 * dt
        } else {
          f.a += (Math.random() - 0.5) * def.spin * 2.2 * dt
        }
        // 靠边回转
        const dc = Math.hypot(f.x - CX, f.y - CY)
        if (dc > R - def.r - 14) {
          const ta = Math.atan2(CY - f.y, CX - f.x)
          let da = ta - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 3)
        }
        // 惊吓衰减
        if (f.dart > 0) f.dart = Math.max(0, f.dart - dt)
        const sp = def.speed * (target && f.k > 0.5 ? 2.2 : 1) * (1 + f.dart * 2.4) * (0.55 + 0.45 * f.k)
        f.x += Math.cos(f.a) * sp * dt
        f.y += Math.sin(f.a) * sp * dt
        f.t += dt * (1 + f.dart * 1.5)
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
    // 分层分离（浮面一层 / 水底一层，互不相挤 → 密度大也不乱）
    const layerOf = f => (f.k > 0.5 ? 1 : 0)
    const swimming = fish.filter(f => f.state === 'swim')
    for (let i = 0; i < swimming.length; i++) {
      for (let j = i + 1; j < swimming.length; j++) {
        const a = swimming[i]; const b = swimming[j]
        if (layerOf(a) !== layerOf(b)) continue
        const rr = (CREATURES[a.kind].r + CREATURES[b.kind].r) * 0.92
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
    floats.forEach(ft => { ft.t += dt; ft.y -= 26 * dt })
    floats = floats.filter(ft => ft.t < 1.2)
    pellets = pellets.filter(p => (p.life -= dt) > 0)
    ripples.forEach(r => { r.t += dt })
    ripples = ripples.filter(r => r.t < 1)
    drops.forEach(d => {
      d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 500 * dt
    })
    drops = drops.filter(d => d.t < 0.7)
    nets.forEach(n => { n.t += dt })
    nets = nets.filter(n => n.t < 0.35)
    popfx.forEach(p => { p.t += dt; p.y -= 40 * dt })
    popfx = popfx.filter(p => p.t < 0.6)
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
        s.t += dt / 0.28
        if (s.t >= 1) { s.state = 'idle'; s.t = 1 }
      } else if (s.state === 'pop') {
        s.t += dt / 0.24
        if (s.t >= 0.5 && !s.fx) {
          s.fx = true
          for (let b = 0; b < 5; b++) {
            popfx.push({ x: s.x + (Math.random() - 0.5) * slotSize, y: slotCenterY - 8, r: 3 + Math.random() * 4, t: 0 })
          }
        }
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
  const easeOutBack = k => {
    const c1 = 1.70158; const c3 = c1 + 1
    return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2)
  }

  function creatureRot (f, def) {
    if (def.stationary) return f.baseRot + (def.twirl ? f.t * 0.3 : 0)
    if (def.upright) return Math.sin(f.t * 1.6) * 0.1
    return f.a + (def.sideways ? Math.PI / 2 : 0)
  }
  function drawCreature (f) {
    const def = CREATURES[f.kind]
    // 入场：从上空掉落
    if (f.state === 'drop') {
      const k = Math.min(1, f.dropT)
      const size = def.r * 2.9 * (0.55 + 0.45 * k)
      ctx.save()
      ctx.globalAlpha = 0.4 + 0.6 * k
      ctx.translate(f.x, f.y - (1 - k) * (1 - k) * 90)
      ctx.rotate(creatureRot(f, def))
      ctx.drawImage(frames[f.kind][1], -size / 2, -size / 2, size, size)
      ctx.restore()
      return
    }
    const depth = f.k
    const rot = creatureRot(f, def)
    const inflated = def.inflate && f.dart > 0
    const fi = inflated ? 3 : [0, 1, 2, 1][Math.floor((f.t * (def.stationary ? 1.5 : 6) + f.kind) % 4)]
    if (depth <= 0.5) {
      // 潜水：干净的水下剪影，微缩、半透明
      const size = def.r * 2.9 * 0.86
      ctx.save()
      ctx.globalAlpha = 0.3 + 0.35 * (depth / 0.5)
      ctx.translate(f.x, f.y)
      ctx.rotate(rot)
      ctx.drawImage(silhouettes[f.kind], -size / 2, -size / 2, size, size)
      ctx.restore()
      return
    }
    // 浮面：清晰本体 + 柔和投影（浮出过程快速淡入）
    const rise = Math.min(1, (depth - 0.5) / 0.4)
    const size = def.r * 2.9 * (0.9 + 0.1 * rise) * (f.state === 'fly' ? f.tScale : 1) * (inflated ? 1.2 : 1)
    if (f.state === 'swim') {
      const sr = def.r * 1.05
      const sx = f.x + 5
      const sy = f.y + 8
      const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr)
      sg.addColorStop(0, 'rgba(20,90,110,' + (0.20 * rise) + ')')
      sg.addColorStop(1, 'rgba(20,90,110,0)')
      ctx.fillStyle = sg
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill()
    }
    ctx.save()
    ctx.globalAlpha = 0.5 + 0.5 * rise
    ctx.translate(f.x, f.y)
    ctx.rotate(rot)
    ctx.drawImage(frames[f.kind][fi], -size / 2, -size / 2, size, size)
    ctx.restore()
  }

  function render () {
    // 明亮庙会背景（奶油暖色 + 淡淡彩点）
    const bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#fdf3e2')
    bg.addColorStop(1, '#f7e3cb')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    bokeh.forEach((b, i) => {
      const tw = 0.5 + 0.5 * Math.sin(time * 1.2 + i * 1.7)
      const g2 = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, b.r)
      g2.addColorStop(0, b.warm ? 'rgba(255,160,90,' + (0.10 + tw * 0.05) + ')' : 'rgba(120,190,230,' + (0.08 + tw * 0.04) + ')')
      g2.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g2
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill()
    })

    // 白瓷盆（珊瑚红边，贴纸风粗描边）
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(CX, CY, R + 26, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = '#ff6f61'
    ctx.lineWidth = 8
    ctx.beginPath(); ctx.arc(CX, CY, R + 21, 0, Math.PI * 2); ctx.stroke()
    ctx.strokeStyle = '#5b4632'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.arc(CX, CY, R + 26, 0, Math.PI * 2); ctx.stroke()
    // 盆底投影
    ctx.save()
    ctx.strokeStyle = 'rgba(120,80,50,0.12)'
    ctx.lineWidth = 14
    ctx.beginPath(); ctx.arc(CX, CY + 6, R + 27, 0.25, Math.PI - 0.25); ctx.stroke()
    ctx.restore()
    // 清亮的水
    const water = ctx.createRadialGradient(CX - R * 0.3, CY - R * 0.35, R * 0.1, CX, CY, R * 1.05)
    water.addColorStop(0, '#b2e9ef')
    water.addColorStop(0.7, '#7fd0dd')
    water.addColorStop(1, '#57b4c8')
    ctx.fillStyle = water
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = 'rgba(40,110,140,0.3)'
    ctx.lineWidth = 8
    ctx.beginPath(); ctx.arc(CX, CY, R - 3, 0, Math.PI * 2); ctx.stroke()
    // 迎光水线（左上）
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    ctx.lineWidth = 5
    ctx.beginPath(); ctx.arc(CX, CY, R - 10, -2.6, -0.9); ctx.stroke()

    ctx.save()
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip()
    // 灯笼光斑
    lanterns.forEach((l, i) => {
      const wob = Math.sin(time * 0.8 + i * 2) * 8
      const g2 = ctx.createRadialGradient(l.x + wob, l.y, 4, l.x + wob, l.y, l.r)
      g2.addColorStop(0, 'rgba(255,240,200,0.28)')
      g2.addColorStop(1, 'rgba(255,240,200,0)')
      ctx.fillStyle = g2
      ctx.beginPath(); ctx.arc(l.x + wob, l.y, l.r, 0, Math.PI * 2); ctx.fill()
    })
    // 焦散光纹（缓慢漂移的浅色弧网）
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'
    ctx.lineWidth = 14
    for (let i = 0; i < 5; i++) {
      const ox = Math.sin(time * 0.25 + i * 1.9) * R * 0.25
      const oy = Math.cos(time * 0.2 + i * 1.3) * R * 0.22
      ctx.beginPath()
      ctx.arc(CX + ox, CY + oy, R * (0.3 + i * 0.16), i, i + 1.8)
      ctx.stroke()
    }
    // 波光粒子
    sparkles.forEach(s => {
      const tw = Math.max(0, Math.sin(time * 1.6 + s.ph))
      if (tw <= 0.05) return
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * tw) + ')'
      ctx.save()
      ctx.translate(s.x, s.y)
      ctx.scale(2.4, 1)
      ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    })
    // ----- 盆底装饰（在水色之下、生物之下） -----
    // 鹅卵石
    pebbles.forEach(p => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.scale(1.3, 1)
      ctx.fillStyle = 'rgba(140,165,185,0.35)'
      ctx.beginPath(); ctx.arc(0, 0, p.s, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(200,220,235,0.25)'
      ctx.beginPath(); ctx.arc(-p.s * 0.25, -p.s * 0.25, p.s * 0.45, 0, Math.PI * 2); ctx.fill()
      ctx.restore()
    })
    // 珊瑚丛（圆头分枝）
    corals.forEach(c => {
      ctx.save()
      ctx.translate(c.x, c.y)
      ctx.globalAlpha = 0.55
      ctx.lineCap = 'round'
      for (let b = 0; b < 5; b++) {
        const ba = -Math.PI / 2 + (b - 2) * 0.5 + Math.sin(time * 0.5 + c.ph) * 0.04
        const len = 22 + (b % 3) * 9
        ctx.strokeStyle = c.col
        ctx.lineWidth = 9 - (b % 2) * 2
        ctx.beginPath()
        ctx.moveTo(0, 8)
        ctx.quadraticCurveTo(Math.cos(ba) * len * 0.5, 8 + Math.sin(ba) * len * 0.6, Math.cos(ba) * len, 8 + Math.sin(ba) * len)
        ctx.stroke()
        ctx.fillStyle = 'rgba(255,235,240,0.7)'
        ctx.beginPath()
        ctx.arc(Math.cos(ba) * len, 8 + Math.sin(ba) * len, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    })
    // 海草（摇摆缎带）
    kelps.forEach(kp => {
      const swy = Math.sin(time * 0.9 + kp.ph) * 10
      ctx.strokeStyle = 'rgba(60,150,100,0.45)'
      ctx.lineCap = 'round'
      for (let b = -1; b <= 1; b++) {
        ctx.lineWidth = 5 - Math.abs(b)
        ctx.beginPath()
        ctx.moveTo(kp.x + b * 7, kp.y + 12)
        ctx.quadraticCurveTo(kp.x + b * 10 + swy * 0.5, kp.y - 16, kp.x + b * 6 + swy, kp.y - 42 - Math.abs(b) * -6)
        ctx.stroke()
      }
    })
    // 珊瑚气泡柱
    if (Math.random() < dtLast * 1.2) {
      const c = corals[Math.floor(Math.random() * corals.length)]
      bubs.push({ x: c.x + (Math.random() - 0.5) * 16, y: c.y - 6, r: 2 + Math.random() * 3, t: 0 })
    }
    bubs.forEach(b => {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - b.t)) + ')'
      ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.arc(b.x + Math.sin(b.t * 6) * 3, b.y - b.t * 46, b.r * (1 + b.t * 0.5), 0, Math.PI * 2); ctx.stroke()
    })
    // 鱼食
    pellets.forEach(p => {
      ctx.fillStyle = '#b8865a'
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(90,60,30,0.5)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    })
    // 生物：先画潜水层，再画浮面层
    const swimming = fish.filter(f => f.state === 'swim')
    swimming.filter(f => f.k <= 0.5).forEach(drawCreature)
    swimming.filter(f => f.k > 0.5).forEach(drawCreature)
    // 涟漪
    ripples.forEach(r => {
      const k = r.t
      const rad = (r.big ? 14 : 8) + k * (r.big ? 52 : 30)
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - k)) + ')'
      ctx.lineWidth = r.big ? 3 : 2
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, Math.PI * 2); ctx.stroke()
    })
    ctx.restore()

    // 水花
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
        ctx.beginPath(); ctx.moveTo(n.x - 30, n.y + i * 12); ctx.lineTo(n.x + 30, n.y + i * 12); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(n.x + i * 12, n.y - 30); ctx.lineTo(n.x + i * 12, n.y + 30); ctx.stroke()
      }
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 7
      ctx.beginPath(); ctx.moveTo(n.x + 28, n.y + 24); ctx.lineTo(n.x + 62, n.y + 58); ctx.stroke()
      ctx.restore()
    })
    // 飞行中的鱼
    fish.filter(f => f.state === 'fly').forEach(f => {
      const def = CREATURES[f.kind]
      const size = def.r * 2.9 * f.tScale
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(-0.3)
      ctx.drawImage(frames[f.kind][1], -size / 2, -size / 2, size, size)
      ctx.restore()
    })
    // 消除气泡
    popfx.forEach(p => {
      const k = p.t / 0.6
      ctx.strokeStyle = 'rgba(255,214,150,' + (0.9 * (1 - k)) + ')'
      ctx.lineWidth = 2
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + k), 0, Math.PI * 2); ctx.stroke()
    })

    // 轻暗角（聚拢视线，不压暗画面）
    const vig = ctx.createRadialGradient(CX, H * 0.45, R * 1.1, CX, H * 0.45, Math.max(W, H) * 0.8)
    vig.addColorStop(0, 'rgba(120,80,40,0)')
    vig.addColorStop(1, 'rgba(120,80,40,0.14)')
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, W, H)

    // ----- HUD -----
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.save()
    ctx.shadowColor = 'rgba(120,70,30,0.25)'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 3
    ctx.fillStyle = '#6b4e35'
    ctx.font = 'bold 27px sans-serif'
    ctx.fillText('🏮 ' + TITLE + ' 🏮', W / 2, 40)
    ctx.restore()
    const left = queue.length + fish.filter(f => f.state !== 'gone').length + slots.filter(s => s.state !== 'pop').length
    ctx.fillStyle = '#a08a70'
    ctx.font = '14px sans-serif'
    ctx.fillText('还剩 ' + left + ' / ' + TOTAL + ' 只', W / 2, 68)

    // 撒鱼食按钮（带剩余次数）
    const feedOn = feedLeft > 0
    ctx.fillStyle = feedOn ? 'rgba(255,250,240,0.95)' : 'rgba(160,158,150,0.55)'
    rr2(feedRect.x, feedRect.y, feedRect.w, feedRect.h, feedRect.h / 2)
    ctx.fill()
    ctx.strokeStyle = feedOn ? '#e8b070' : '#8a887e'
    ctx.lineWidth = 2.5
    rr2(feedRect.x + 1.5, feedRect.y + 1.5, feedRect.w - 3, feedRect.h - 3, (feedRect.h - 3) / 2)
    ctx.stroke()
    ctx.fillStyle = feedOn ? '#7a5636' : '#55534c'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText('🍚 撒鱼食 ×' + feedLeft, feedRect.x + feedRect.w / 2, feedRect.y + feedRect.h / 2 + 1)

    // 托盘（渐变卡片 + 内嵌槽）
    const tg = ctx.createLinearGradient(0, trayY - 12, 0, trayY + slotSize + 12)
    tg.addColorStop(0, '#fffdf6')
    tg.addColorStop(1, '#f3e6cd')
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.35)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 4
    ctx.fillStyle = tg
    rr2(trayX - 12, trayY - 12, trayW + 24, slotSize + 24, 16)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = '#e8b070'
    ctx.lineWidth = 2.5
    rr2(trayX - 12, trayY - 12, trayW + 24, slotSize + 24, 16)
    ctx.stroke()
    for (let i = 0; i < SLOT_COUNT; i++) {
      ctx.fillStyle = '#ecd9b8'
      rr2(trayX + i * slotSize + 3, trayY + 3, slotSize - 6, slotSize - 6, 10)
      ctx.fill()
      ctx.fillStyle = '#f8ecd6'
      rr2(trayX + i * slotSize + 3, trayY + 5.5, slotSize - 6, slotSize - 8.5, 10)
      ctx.fill()
    }
    slots.forEach(s => {
      let sc = slotSize - 6
      let alpha = 1
      if (s.state === 'in') sc *= 0.4 + 0.6 * easeOutBack(s.t)
      if (s.state === 'pop') { sc *= 1 + 0.5 * s.t; alpha = 1 - s.t }
      ctx.save()
      ctx.globalAlpha = Math.max(0, alpha)
      ctx.drawImage(icons[s.kind], s.x - sc / 2, slotCenterY - sc / 2, sc, sc)
      ctx.restore()
    })

    // 漂浮提示（黄金锦鲤奖励等）
    floats.forEach(ft => {
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - ft.t / 1.2)
      ctx.fillStyle = '#e08a2e'
      ctx.font = 'bold 17px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(ft.text, ft.x, ft.y)
      ctx.restore()
    })

    // 结算
    if (state !== 'playing') {
      ctx.fillStyle = 'rgba(80,55,30,0.5)'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.8, 300); const h = 190
      const x = (W - w) / 2; const y = (H - h) / 2
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.restore()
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
  let dtLast = 1 / 60
  function frame (now) {
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
    last = now
    dtLast = dt
    bubs.forEach(b => { b.t += dt })
    bubs = bubs.filter(b => b.t < 1)
    if (state === 'playing') update(dt)
    else { ripples.forEach(r => { r.t += dt }); ripples = ripples.filter(r => r.t < 1) }
    render()
  }

  spawn()
  return { frame, onTap }
}
