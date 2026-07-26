// =============================================================
// 捞鱼趣（暂定名）— 夜市捞金鱼 · 核心 v8
// 玩法：三消托盘 / 潜水遮挡 / 惊鱼 / 河豚充气 / 分批补货
// 关卡：难度曲线 + 进度存档；失败复活广告位（每局一次）
// 商业化：三道具（移出/捕捉/打乱）免费1次后走激励视频
// 增长：分享 / 新手引导 / 好友排行榜（开放数据域）/ 埋点
// 优化：静态层预渲染 / 阴影贴图 / 开场落水 / 连击 / 托盘警示 / 静音
// =============================================================
import { CREATURES } from './fishart.js'

export function createGame (deps) {
  const { canvas, W, H, DPR, makeCanvas, play, startBgm } = deps
  const ctx = canvas.getContext('2d')
  ctx.scale(DPR, DPR)

  const TITLE = '夜市抓金鱼'
  const MATCH = 3
  const SLOT_COUNT = 7
  const FEED_MAX = 3
  const BASIN_CAP = 48

  const CX = W / 2
  const CY = Math.max(150, Math.min(H * 0.44, H - 320))
  const R = Math.max(70, Math.min(W * 0.46, CY - 96))

  // ---------- 关卡难度曲线 ----------
  const KIND_ORDER = ['goldfish', 'clownfish', 'duck', 'turtle', 'crab', 'bubblefish', 'frog', 'starfish', 'shrimp', 'octopus', 'angelfish', 'puffer', 'seahorse', 'ray', 'shell', 'dolphin', 'bluefish', 'crayfish', 'jelly', 'lantern', 'koi', 'urchin', 'seaslug']
  function levelConfig (lv) {
    return {
      kinds: KIND_ORDER.slice(0, Math.min(KIND_ORDER.length, 7 + lv)),
      mult: Math.min(1, 0.85 + lv * 0.05),
      diveChance: Math.min(0.45, 0.05 + lv * 0.05),
      surfBase: Math.max(3.5, 8.5 - lv * 0.5),
      diveBase: Math.min(5.5, 2 + lv * 0.35)
    }
  }
  // ---------- 夜市摊位主题（按关卡轮换） ----------
  const THEMES = [
    { key: 'classic', name: '经典夜市', bg: ['#fdf3e2', '#f7e3cb'], basin: '#ffffff', rim: '#ff6f61', outline: '#5b4632',
      water: ['#b2e9ef', '#7fd0dd', '#57b4c8'], sil: '#3d93ad', vig: 'rgba(120,80,40,0.14)', ink: '#6b4e35', sub: '#a08a70',
      bokeh: ['rgba(255,160,90,', 'rgba(120,190,230,'], fx: null },
    { key: 'starry', name: '星光夜市', bg: ['#232840', '#3c3352'], basin: '#f4f1e8', rim: '#3f6bb5', outline: '#20243a',
      water: ['#63c7c9', '#3d9db2', '#26708a'], sil: '#2c7d96', vig: 'rgba(10,12,30,0.32)', ink: '#ffeed6', sub: '#b9aec9',
      bokeh: ['rgba(255,180,100,', 'rgba(150,200,255,'], fx: 'stars' },
    { key: 'sakura', name: '樱花夜市', bg: ['#ffe8f0', '#ffd6e4'], basin: '#fffaf5', rim: '#e8799a', outline: '#8a5a68',
      water: ['#cfe9f5', '#a4cfe4', '#7fb0cc'], sil: '#6a94b0', vig: 'rgba(150,70,100,0.12)', ink: '#8a4a62', sub: '#c08aa0',
      bokeh: ['rgba(255,150,180,', 'rgba(255,210,230,'], fx: 'petals' },
    { key: 'guochao', name: '国潮庙会', bg: ['#8f1f28', '#5f1218'], basin: '#fff2d8', rim: '#e8b040', outline: '#4a1610',
      water: ['#8fd4c8', '#5cb0a4', '#3d8a80'], sil: '#2f6e66', vig: 'rgba(60,10,10,0.3)', ink: '#ffe8b0', sub: '#e8b98a',
      bokeh: ['rgba(255,200,90,', 'rgba(255,120,90,'], fx: 'fireworks' }
  ]
  let theme = THEMES[0]
  const themeFor = lv => THEMES[(lv - 1) % THEMES.length]
  const storage = deps.storage || { get: () => 0, set: () => {} }
  const track = deps.track || function () {}
  let muted = !!storage.get('mute')
  const sfx = n => { if (!muted) play(n) }
  let level = Math.max(1, storage.get('level') || 1)
  let cfg = levelConfig(level)
  let TOTAL = 0
  // ---------- 体力系统（看广告恢复 = 核心变现位） ----------
  const EN_MAX = 5
  const EN_REGEN_MS = 20 * 60 * 1000        // 每 20 分钟回 1 点
  let energyN = EN_MAX
  let energyTs = Date.now()
  let energyOpen = false
  let energyAdRect = null
  let energyCloseRect = null
  let pendingEnergy = null                   // 补满后要继续的动作
  function saveEnergy () {
    storage.set('en', energyN)
    storage.set('ent', energyTs)
  }
  function loadEnergy () {
    let en = storage.get('en')
    let ts = storage.get('ent')
    if (!ts) { en = EN_MAX; ts = Date.now() }
    if (ts > Date.now()) ts = Date.now()   // 时钟回拨钳制：未来时间戳一律拉回当前
    if (en < EN_MAX) {
      const gain = Math.floor((Date.now() - ts) / EN_REGEN_MS)
      if (gain > 0) {
        en = Math.min(EN_MAX, en + gain)
        ts = en >= EN_MAX ? Date.now() : ts + gain * EN_REGEN_MS
      }
    } else {
      ts = Date.now()
    }
    if (en !== energyN || ts !== energyTs) { energyN = en; energyTs = ts; saveEnergy() }
    else { energyN = en; energyTs = ts }
  }
  function grantEnergy (n) {
    loadEnergy()
    if (energyN >= EN_MAX) energyTs = Date.now()
    energyN = Math.min(EN_MAX, energyN + n)
    saveEnergy()
  }
  // 尝试开局/下一关/重试：耗 1 点体力，不够则弹补充面板
  function tryBegin (action) {
    loadEnergy()
    if (energyN <= 0) {
      pendingEnergy = action
      energyOpen = true
      track('energy_empty', { level })
      return false
    }
    if (energyN === EN_MAX) energyTs = Date.now()
    energyN--
    saveEnergy()
    return true
  }
  function resumePending () {
    const act = pendingEnergy
    pendingEnergy = null
    energyOpen = false
    if (!act) return
    if (!tryBegin(act)) return
    if (act === 'start') startGame()
    else if (act === 'next') nextLevel()
    else if (act === 'retry') resetGame()
  }
  function energyEta () {
    if (energyN >= EN_MAX) return ''
    const left = Math.max(0, energyTs + EN_REGEN_MS - Date.now())
    const m = Math.floor(left / 60000)
    const sec = Math.floor((left % 60000) / 1000)
    return m + ':' + (sec < 10 ? '0' : '') + sec
  }
  loadEnergy()
  let tutStep = (!storage.get('tut') && level === 1) ? 1 : 0
  let tutBtnRect = null
  let rankOpen = false
  let rankCloseRect = null

  // ---------- 预渲染小生物 ----------
  const SPR = 224
  // 精灵后处理：厚描边 + 顶部光泽 + 底部收暗 = 抓大鹅式厚实玩具质感
  function polishSprite (src) {
    const c = makeCanvas(SPR, SPR)
    const g = c.getContext('2d')
    const sil = makeCanvas(SPR, SPR)
    const sg = sil.getContext('2d')
    sg.drawImage(src, 0, 0)
    sg.globalCompositeOperation = 'source-in'
    sg.fillStyle = '#3d2410'
    sg.fillRect(0, 0, SPR, SPR)
    const d = 4
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      g.drawImage(sil, Math.cos(a) * d, Math.sin(a) * d)
    }
    g.drawImage(src, 0, 0)
    g.globalCompositeOperation = 'source-atop'
    const gl = g.createRadialGradient(SPR * 0.38, SPR * 0.28, SPR * 0.05, SPR * 0.44, SPR * 0.4, SPR * 0.58)
    gl.addColorStop(0, 'rgba(255,255,255,0.30)')
    gl.addColorStop(0.5, 'rgba(255,255,255,0.10)')
    gl.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gl
    g.fillRect(0, 0, SPR, SPR)
    const sh = g.createLinearGradient(0, SPR * 0.55, 0, SPR)
    sh.addColorStop(0, 'rgba(55,25,60,0)')
    sh.addColorStop(1, 'rgba(55,25,60,0.16)')
    g.fillStyle = sh
    g.fillRect(0, 0, SPR, SPR)
    g.globalCompositeOperation = 'source-over'
    return c
  }
  const frames = CREATURES.map(def => {
    const fs = [-1, 0, 1].map(sway => {
      const c = makeCanvas(SPR, SPR)
      def.draw(c.getContext('2d'), SPR, sway)
      return polishSprite(c)
    })
    if (def.inflate) {
      const c = makeCanvas(SPR, SPR)
      def.draw(c.getContext('2d'), SPR, 0, true)
      fs.push(polishSprite(c))
    }
    return fs
  })
  let silhouettes = []
  function buildSilhouettes () {
    silhouettes = CREATURES.map((def, k) => {
      const c = makeCanvas(SPR, SPR)
      const g = c.getContext('2d')
      g.drawImage(frames[k][1], 0, 0)
      g.globalCompositeOperation = 'source-in'
      g.fillStyle = theme.sil
      g.fillRect(0, 0, SPR, SPR)
      return c
    })
  }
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
  // 阴影贴图（性能：避免每帧建渐变）
  const shadowTex = (() => {
    const c = makeCanvas(64, 64)
    const g = c.getContext('2d')
    const gr = g.createRadialGradient(32, 32, 6, 32, 32, 30)
    gr.addColorStop(0, 'rgba(20,90,110,0.35)')
    gr.addColorStop(1, 'rgba(20,90,110,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 64, 64)
    return c
  })()
  // 焦散无缝贴图（随机白色弧线，3×3 相位平铺保证无缝）
  const CAUSTIC_S = 256
  const causticTile = (() => {
    const c = makeCanvas(CAUSTIC_S, CAUSTIC_S)
    const g = c.getContext('2d')
    g.strokeStyle = 'rgba(255,255,255,0.5)'
    g.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * CAUSTIC_S
      const y = Math.random() * CAUSTIC_S
      const r = 14 + Math.random() * 30
      const ry = 0.5 + Math.random() * 0.28
      const rot = Math.random() * Math.PI
      const s0 = Math.random() * Math.PI * 2
      const len = 1.6 + Math.random() * 2.2
      g.lineWidth = 2.5 + Math.random() * 2.5
      for (const dx of [-CAUSTIC_S, 0, CAUSTIC_S]) {
        for (const dy of [-CAUSTIC_S, 0, CAUSTIC_S]) {
          g.save()
          g.translate(x + dx, y + dy)
          g.rotate(rot)
          g.scale(1, ry)
          g.beginPath()
          g.arc(0, 0, r, s0, s0 + len)
          g.stroke()
          g.restore()
        }
      }
    }
    return c
  })()

  // ---------- 标题 Logo（金渐变胖字 + 双层描边 + 弧线排布 + 金鱼点缀） ----------
  const LOGO_W = 660; const LOGO_H = 190
  const logoCanvas = (() => {
    const c = makeCanvas(LOGO_W, LOGO_H)
    const g = c.getContext('2d')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    const chars = ['夜', '市', '抓', '金', '鱼']
    chars.forEach((ch, i) => {
      const t = i / (chars.length - 1)
      const cx = 74 + t * (LOGO_W - 148)
      const cy = 96 - Math.sin(t * Math.PI) * 16
      const rot = (t - 0.5) * 0.14 + (i % 2 ? 0.035 : -0.035)
      const fs = i >= 2 ? 98 : 80
      g.save()
      g.translate(cx, cy + (i >= 2 ? 6 : -4))
      g.rotate(rot)
      g.lineJoin = 'round'
      g.font = '900 ' + fs + 'px "PingFang SC","Microsoft YaHei",sans-serif'
      g.shadowColor = 'rgba(90,45,10,0.35)'
      g.shadowOffsetY = 6
      g.strokeStyle = '#5b3313'
      g.lineWidth = fs * 0.2
      g.strokeText(ch, 0, 0)
      g.shadowColor = 'transparent'
      g.strokeStyle = '#fff3d6'
      g.lineWidth = fs * 0.09
      g.strokeText(ch, 0, 0)
      const gr = g.createLinearGradient(0, -fs / 2, 0, fs / 2)
      gr.addColorStop(0, '#ffefb0')
      gr.addColorStop(0.45, '#ffc347')
      gr.addColorStop(1, '#e57f16')
      g.fillStyle = gr
      g.fillText(ch, 0, 0)
      g.restore()
    })
    // 金鱼点缀（复用预渲染帧）
    g.save()
    g.translate(LOGO_W - 46, 40)
    g.rotate(-0.55)
    g.drawImage(frames[3][1], -36, -36, 72, 72)
    g.restore()
    // 底部水波线
    g.strokeStyle = 'rgba(120,65,20,0.45)'
    g.lineWidth = 5
    g.lineCap = 'round'
    g.beginPath()
    for (let x = 110; x <= LOGO_W - 110; x += 4) {
      const y = 168 + Math.sin(x * 0.055) * 4.5
      if (x === 110) g.moveTo(x, y); else g.lineTo(x, y)
    }
    g.stroke()
    return c
  })()

  // ---------- 自绘 UI 图标（与生物同一视觉语言：渐变体积 + 深描边 + 高光） ----------
  const uiIcons = (() => {
    const OUTC = '#5b3a1e'
    const mk = fn => {
      const c = makeCanvas(96, 96)
      const g = c.getContext('2d')
      g.lineJoin = 'round'
      g.lineCap = 'round'
      fn(g)
      return c
    }
    const o = {}
    // 📣 喇叭（分享）
    o.share = mk(g => {
      g.save()
      g.translate(46, 50)
      g.rotate(-0.3)
      const gr = g.createLinearGradient(-28, 0, 12, 0)
      gr.addColorStop(0, '#ffb15e'); gr.addColorStop(1, '#e2571f')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(-28, -11); g.lineTo(8, -24); g.lineTo(8, 24); g.lineTo(-28, 11); g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      g.fillStyle = '#ffd9a8'
      g.save(); g.translate(8, 0); g.scale(0.34, 1)
      g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.fill(); g.stroke()
      g.restore()
      g.strokeStyle = '#e2571f'; g.lineWidth = 4.5
      g.beginPath(); g.arc(16, 0, 20, -0.65, 0.65); g.stroke()
      g.beginPath(); g.arc(16, 0, 30, -0.55, 0.55); g.stroke()
      g.fillStyle = 'rgba(255,255,255,0.4)'
      g.beginPath(); g.arc(-16, -8, 5, 0, Math.PI * 2); g.fill()
      g.restore()
    })
    // 🏆 奖杯（排行）
    o.rank = mk(g => {
      const gr = g.createLinearGradient(0, 18, 0, 62)
      gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(0.5, '#ffc347'); gr.addColorStop(1, '#d98a18')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(30, 20); g.lineTo(66, 20)
      g.bezierCurveTo(66, 46, 58, 56, 48, 58)
      g.bezierCurveTo(38, 56, 30, 46, 30, 20)
      g.closePath(); g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      g.strokeStyle = OUTC; g.lineWidth = 4.5
      g.beginPath(); g.arc(27, 30, 9, Math.PI * 0.5, Math.PI * 1.6); g.stroke()
      g.beginPath(); g.arc(69, 30, 9, -Math.PI * 0.6, Math.PI * 0.5); g.stroke()
      g.fillStyle = gr
      g.fillRect(44, 58, 8, 8)
      g.beginPath()
      g.moveTo(34, 74); g.lineTo(62, 74); g.lineTo(58, 66); g.lineTo(38, 66); g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 4
      g.strokeRect(44, 58, 8, 8)
      g.beginPath()
      g.moveTo(34, 74); g.lineTo(62, 74); g.lineTo(58, 66); g.lineTo(38, 66); g.closePath()
      g.stroke()
      g.fillStyle = 'rgba(255,255,255,0.5)'
      g.beginPath(); g.arc(39, 28, 4.5, 0, Math.PI * 2); g.fill()
    })
    // 🔊 / 🔇 喇叭
    const speaker = (g, on) => {
      const gr = g.createLinearGradient(20, 0, 52, 0)
      gr.addColorStop(0, '#9ec3e8'); gr.addColorStop(1, '#4f7cb0')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(22, 38); g.lineTo(34, 38); g.lineTo(50, 24); g.lineTo(50, 72); g.lineTo(34, 58); g.lineTo(22, 58)
      g.closePath(); g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      if (on) {
        g.strokeStyle = '#4f7cb0'; g.lineWidth = 5
        g.beginPath(); g.arc(52, 48, 14, -0.8, 0.8); g.stroke()
        g.beginPath(); g.arc(52, 48, 23, -0.7, 0.7); g.stroke()
      } else {
        g.strokeStyle = '#e05540'; g.lineWidth = 7
        g.beginPath(); g.moveTo(58, 34); g.lineTo(78, 60); g.stroke()
        g.beginPath(); g.moveTo(78, 34); g.lineTo(58, 60); g.stroke()
      }
    }
    o.soundOn = mk(g => speaker(g, true))
    o.soundOff = mk(g => speaker(g, false))
    // 🍚 鱼食碗
    o.feed = mk(g => {
      const gr = g.createLinearGradient(0, 46, 0, 76)
      gr.addColorStop(0, '#8fc4f0'); gr.addColorStop(1, '#4a7cb8')
      g.fillStyle = gr
      g.beginPath(); g.arc(48, 46, 28, 0, Math.PI); g.closePath(); g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5
      g.beginPath(); g.arc(48, 46, 28, 0, Math.PI); g.closePath(); g.stroke()
      g.save(); g.translate(48, 46); g.scale(1, 0.32)
      g.fillStyle = '#f6ead2'
      g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 8; g.stroke()
      g.restore()
      g.fillStyle = '#d98a3c'
      ;[[36, 26], [50, 20], [62, 28]].forEach(([px, py]) => {
        g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill()
        g.strokeStyle = OUTC; g.lineWidth = 3; g.stroke()
      })
    })
    // 📤 移出（木桶倒出）
    o.out = mk(g => {
      g.save()
      g.translate(46, 48)
      g.rotate(0.5)
      const gr = g.createLinearGradient(-20, 0, 20, 0)
      gr.addColorStop(0, '#d9a05e'); gr.addColorStop(1, '#a2652a')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(-18, -22); g.lineTo(18, -22); g.lineTo(14, 22); g.lineTo(-14, 22); g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      g.strokeStyle = 'rgba(90,50,15,0.5)'; g.lineWidth = 3
      g.beginPath(); g.moveTo(-16, -8); g.lineTo(16, -8); g.stroke()
      g.beginPath(); g.moveTo(-15, 8); g.lineTo(15, 8); g.stroke()
      g.restore()
      g.fillStyle = '#8fc4f0'
      ;[[70, 32, 5], [78, 44, 4], [72, 56, 4.5]].forEach(([px, py, pr]) => {
        g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill()
        g.strokeStyle = OUTC; g.lineWidth = 3; g.stroke()
      })
    })
    // 🎯 捕捉（纸捞网）
    o.catch = mk(g => {
      g.strokeStyle = '#b06a2a'
      g.lineWidth = 8
      g.beginPath(); g.moveTo(62, 62); g.lineTo(84, 84); g.stroke()
      g.strokeStyle = OUTC; g.lineWidth = 2.5
      g.beginPath(); g.moveTo(62, 62); g.lineTo(84, 84); g.stroke()
      const gr = g.createRadialGradient(34, 30, 4, 40, 38, 32)
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e8ddc8')
      g.fillStyle = gr
      g.beginPath(); g.arc(40, 38, 28, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(150,110,60,0.5)'
      g.lineWidth = 2
      ;[-12, 0, 12].forEach(d => {
        g.beginPath(); g.moveTo(40 + d, 12); g.lineTo(40 + d, 64); g.stroke()
        g.beginPath(); g.moveTo(14, 38 + d); g.lineTo(66, 38 + d); g.stroke()
      })
      g.strokeStyle = '#e2571f'
      g.lineWidth = 6
      g.beginPath(); g.arc(40, 38, 28, 0, Math.PI * 2); g.stroke()
      g.strokeStyle = OUTC
      g.lineWidth = 2.5
      g.beginPath(); g.arc(40, 38, 31, 0, Math.PI * 2); g.stroke()
    })
    // ⚡ 体力闪电
    o.energy = mk(g => {
      const gr = g.createLinearGradient(0, 14, 0, 82)
      gr.addColorStop(0, '#ffefa8'); gr.addColorStop(0.5, '#ffc830'); gr.addColorStop(1, '#f08c14')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(56, 12); g.lineTo(30, 52); g.lineTo(46, 52); g.lineTo(38, 84); g.lineTo(68, 42); g.lineTo(50, 42)
      g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      g.fillStyle = 'rgba(255,255,255,0.45)'
      g.beginPath(); g.arc(48, 30, 5, 0, Math.PI * 2); g.fill()
    })
    // 🐚 贝壳（货币）
    o.shell = mk(g => {
      g.save()
      g.translate(48, 54)
      const gr = g.createLinearGradient(0, -34, 0, 26)
      gr.addColorStop(0, '#ffd9e2'); gr.addColorStop(0.55, '#f5a8bc'); gr.addColorStop(1, '#d67d96')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(-30, 8)
      g.quadraticCurveTo(-32, -26, 0, -34)
      g.quadraticCurveTo(32, -26, 30, 8)
      g.quadraticCurveTo(16, 22, 0, 22)
      g.quadraticCurveTo(-16, 22, -30, 8)
      g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
      g.strokeStyle = 'rgba(160,85,110,0.55)'
      g.lineWidth = 3
      ;[-2, -1, 0, 1, 2].forEach(i => {
        g.beginPath()
        g.moveTo(i * 5, 20)
        g.quadraticCurveTo(i * 11, -8, i * 13, -28)
        g.stroke()
      })
      g.fillStyle = 'rgba(255,255,255,0.5)'
      g.beginPath(); g.arc(-12, -16, 5, 0, Math.PI * 2); g.fill()
      g.restore()
    })
    // 🎁 礼盒
    o.gift = mk(g => {
      const gr = g.createLinearGradient(0, 36, 0, 80)
      gr.addColorStop(0, '#ff9d80'); gr.addColorStop(1, '#e05540')
      g.fillStyle = gr
      g.fillRect(24, 40, 48, 38)
      g.strokeStyle = OUTC; g.lineWidth = 5; g.strokeRect(24, 40, 48, 38)
      g.fillStyle = '#ffb89a'
      g.fillRect(18, 28, 60, 14)
      g.strokeRect(18, 28, 60, 14)
      g.fillStyle = '#ffe2a8'
      g.fillRect(43, 28, 10, 50)
      g.strokeStyle = OUTC; g.lineWidth = 4
      g.strokeRect(43, 28, 10, 50)
      g.strokeStyle = OUTC; g.lineWidth = 4.5
      g.beginPath(); g.arc(40, 20, 8, Math.PI * 0.3, Math.PI * 1.45); g.stroke()
      g.beginPath(); g.arc(56, 20, 8, Math.PI * 1.55, Math.PI * 0.7); g.stroke()
    })
    // 📖 图鉴书
    o.book = mk(g => {
      const gr = g.createLinearGradient(0, 20, 0, 76)
      gr.addColorStop(0, '#8fc4f0'); gr.addColorStop(1, '#4a7cb8')
      g.fillStyle = gr
      rr2on(g, 24, 18, 50, 60, 6)
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5
      rr2on(g, 24, 18, 50, 60, 6)
      g.stroke()
      g.fillStyle = '#fdf6e8'
      rr2on(g, 32, 26, 42, 44, 3)
      g.fill()
      g.strokeStyle = 'rgba(90,60,30,0.4)'
      g.lineWidth = 3
      ;[38, 48, 58].forEach(yy => { g.beginPath(); g.moveTo(38, yy); g.lineTo(66, yy); g.stroke() })
      g.fillStyle = '#e05540'
      g.fillRect(58, 14, 10, 20)
      g.beginPath(); g.moveTo(58, 34); g.lineTo(63, 28); g.lineTo(68, 34); g.closePath(); g.fill()
    })
    // 📺 电视（广告）
    o.tv = mk(g => {
      const gr = g.createLinearGradient(0, 30, 0, 78)
      gr.addColorStop(0, '#9ec3e8'); gr.addColorStop(1, '#4f7cb0')
      g.fillStyle = gr
      rr2on(g, 16, 30, 64, 46, 10)
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5
      rr2on(g, 16, 30, 64, 46, 10)
      g.stroke()
      g.strokeStyle = OUTC; g.lineWidth = 4.5
      g.beginPath(); g.moveTo(38, 28); g.lineTo(28, 12); g.stroke()
      g.beginPath(); g.moveTo(58, 28); g.lineTo(68, 12); g.stroke()
      g.fillStyle = '#fdf6e8'
      rr2on(g, 24, 38, 48, 30, 6)
      g.fill()
      g.fillStyle = '#e05540'
      g.beginPath(); g.moveTo(42, 44); g.lineTo(58, 53); g.lineTo(42, 62); g.closePath(); g.fill()
    })
    // ✨ 星光
    o.sparkle = mk(g => {
      const star4 = (cx, cy, r, col) => {
        g.fillStyle = col
        g.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2 - Math.PI / 2
          const rr = i % 2 === 0 ? r : r * 0.3
          const px = cx + Math.cos(a) * rr
          const py = cy + Math.sin(a) * rr
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py)
        }
        g.closePath()
        g.fill()
        g.strokeStyle = OUTC; g.lineWidth = 3.5; g.stroke()
      }
      star4(44, 46, 30, '#ffd95e')
      star4(72, 24, 13, '#fff0b8')
      star4(70, 70, 10, '#fff0b8')
    })
    // 👆 指引箭头（下指）
    o.pointer = mk(g => {
      const gr = g.createLinearGradient(0, 20, 0, 80)
      gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(1, '#f0a020')
      g.fillStyle = gr
      g.beginPath()
      g.moveTo(48, 82); g.lineTo(22, 46); g.lineTo(38, 46); g.lineTo(38, 16); g.lineTo(58, 16); g.lineTo(58, 46); g.lineTo(74, 46)
      g.closePath()
      g.fill()
      g.strokeStyle = OUTC; g.lineWidth = 5; g.stroke()
    })
    // 🔀 打乱（旋涡双箭头）
    o.mix = mk(g => {
      const draw = (rot, col) => {
        g.save()
        g.translate(48, 48)
        g.rotate(rot)
        g.strokeStyle = col
        g.lineWidth = 9
        g.beginPath(); g.arc(0, 0, 24, -1.3, 0.9); g.stroke()
        const ex = Math.cos(0.9) * 24; const ey = Math.sin(0.9) * 24
        g.fillStyle = col
        g.save()
        g.translate(ex, ey)
        g.rotate(0.9 + Math.PI / 2)
        g.beginPath(); g.moveTo(0, 12); g.lineTo(-9, -4); g.lineTo(9, -4); g.closePath(); g.fill()
        g.restore()
        g.restore()
      }
      draw(0, '#5fa8d8')
      draw(Math.PI, '#7cb85c')
      g.strokeStyle = OUTC
      g.lineWidth = 2
      g.beginPath(); g.arc(48, 48, 30, 0, Math.PI * 2); g.stroke()
    })
    return o
  })()

  // ---------- 状态 ----------
  let fish = []
  let queue = []
  let slots = []
  let pellets = []
  let ripples = []
  let drops = []
  let nets = []
  let popfx = []
  let floats = []
  let bubs = []
  let state = 'title'          // title → playing
  let restartRect = null
  let titleStartRect = null
  let dailyOpen = false
  let dailyTool = null          // 每日礼包送的道具
  let dailyBtnRect = null
  let winShareRect = null
  let levelT0 = 0
  let playT = 0                 // 纯游玩用时（弹窗/广告/排行不计入，用于三星评价）
  let winTime = 0
  let maxCombo = 0
  let confetti = []
  let bannerOn = false
  let time = 0
  let feedLeft = FEED_MAX
  let refillTimer = 0
  let lastPlop = 0
  let comboN = 0
  let lastMatchAt = -10
  const TOOLS = [
    { key: 'out', label: '移出' },
    { key: 'catch', label: '捕捉' },
    { key: 'mix', label: '打乱' }
  ]
  let toolUses = { out: 1, catch: 1, mix: 1 }
  let adState = null
  let toolRects = []
  let reviveUsed = false
  let reviveRect = null
  let giveupRect = null
  // ---------- 贝壳币 / 三星评价 / 图鉴 ----------
  let coins = storage.get('coin') || 0
  function saveCoins () { storage.set('coin', coins) }
  const EN_PRICE = 150               // 贝壳换 1 点体力
  let dex = storage.get('dex') || 0
  function dexCount () { let n = 0; for (let i = 0; i < CREATURES.length; i++) if (dex & (1 << i)) n++; return n }
  let dexOpen = false
  let dexBtnRect = null
  let winStars = 0
  let winEarn = 0
  let winDoubled = false
  let doubleRect = null
  let energyBuyRect = null
  // 结算演出：面板弹入 / 三星逐颗砸落 / 贝壳飞入
  let winShownAt = 0
  let starFxN = 0
  let coinFlies = []
  // 黄金锦鲤登场演出
  let koiFx = null
  let koiSeen = false
  // 7 天连续签到
  let streakN = storage.get('streak') || 0
  let dailyGain = 0

  const slotSize = Math.min((W * 0.92) / SLOT_COUNT, 56)
  const trayW = slotSize * SLOT_COUNT
  const trayX = (W - trayW) / 2
  const trayY = H - slotSize - 22
  const feedRect = { x: W - 116, y: 78, w: 104, h: 36 }
  const shareRect = { x: 12, y: 78, w: 46, h: 36 }
  const rankRect = { x: 12, y: 122, w: 46, h: 36 }
  const muteRect = { x: 12, y: 166, w: 46, h: 36 }

  function makeFish (kind, dropIn) {
    const a = Math.random() * Math.PI * 2
    const d = Math.sqrt(Math.random()) * (R - CREATURES[kind].r - 10)
    const surf = dropIn || CREATURES[kind].floaty ? true : Math.random() > cfg.diveChance
    return {
      kind,
      x: CX + Math.cos(a) * d,
      y: CY + Math.sin(a) * d,
      a: Math.random() * Math.PI * 2,
      baseRot: Math.random() * Math.PI * 2,
      t: Math.random() * 10,
      state: dropIn ? 'drop' : 'swim',
      dropT: 0,
      surf,
      k: surf ? 1 : 0,
      flipAt: time + 3 + Math.random() * 8,
      dart: 0,
      ft: 0, fx: 0, fy: 0, tx: 0, ty: 0, tScale: 1
    }
  }
  function spawn () {
    applyTheme(level)
    cfg = levelConfig(level)
    track('level_start', { level })
    fish = []
    queue = []
    // 先按倍率算每种数量
    const counts = CREATURES.map((def, k) => {
      if (!def.rare && cfg.kinds.indexOf(def.key) === -1) return 0
      return def.rare ? def.count : Math.max(3, Math.round(def.count * cfg.mult / 3) * 3)
    })
    // 单关总量封顶（控制关卡时长在 2~4 分钟）：超出按最大种类裁 3 只
    const CAP_TOTAL = 90
    let total = counts.reduce((a, b) => a + b, 0)
    while (total > CAP_TOTAL) {
      let big = -1
      counts.forEach((n, k) => {
        if (CREATURES[k].rare) return
        if (n > 3 && (big < 0 || n > counts[big])) big = k
      })
      if (big < 0) break
      counts[big] -= 3
      total -= 3
    }
    counts.forEach((n, k) => { for (let i = 0; i < n; i++) queue.push(k) })
    TOTAL = queue.length
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[queue[i], queue[j]] = [queue[j], queue[i]]
    }
    // 开场：首批依次“扑通”落水
    for (let i = 0; i < BASIN_CAP && queue.length; i++) {
      const f = makeFish(queue.pop(), true)
      f.dropT = -i * 0.055
      fish.push(f)
    }
  }
  const basinCount = () => fish.filter(f => f.state === 'swim' || f.state === 'drop').length
  function resetGame () {
    slots = []; pellets = []; ripples = []; drops = []; nets = []; popfx = []; floats = []; bubs = []
    state = 'playing'
    restartRect = null; reviveRect = null; giveupRect = null
    reviveUsed = false
    feedLeft = FEED_MAX
    toolUses = { out: 1, catch: 1, mix: 1 }
    adState = null
    comboN = 0
    maxCombo = 0
    confetti = []
    setBanner(false)
    spawn()
    levelT0 = time
    playT = 0
    koiSeen = false
    koiFx = null
  }
  function setBanner (on) {
    if (bannerOn === on) return
    bannerOn = on
    if (deps.banner) deps.banner(on)
  }
  function nextLevel () {
    level++
    storage.set('level', level)
    // 每 3 关一个插屏广告位
    if (deps.interstitial && level > 1 && level % 3 === 1) {
      track('interstitial', { level })
      deps.interstitial()
    }
    resetGame()
  }
  const dayNumOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()
  const todayNum = () => dayNumOf(new Date())
  const ydayNum = () => dayNumOf(new Date(Date.now() - 86400000))
  const STREAK_COINS = [30, 40, 50, 60, 80, 100, 150]
  function startGame () {
    state = 'playing'
    spawn()
    levelT0 = time
    playT = 0
    koiSeen = false
    koiFx = null
    // 每日签到：7 天连续梯度奖励（断签回到第 1 天，第 7 天大奖后循环）
    const today = todayNum()
    if (storage.get('day') !== today) {
      const cont = storage.get('day') === ydayNum()
      streakN = cont ? ((storage.get('streak') || 0) % 7) + 1 : 1
      storage.set('streak', streakN)
      storage.set('day', today)
      feedLeft = Math.min(9, feedLeft + 1)
      grantEnergy(2)
      dailyGain = STREAK_COINS[streakN - 1]
      coins += dailyGain
      saveCoins()
      if (streakN === 7) {
        TOOLS.forEach(t => { toolUses[t.key]++ })
        dailyTool = null
      } else {
        const key = TOOLS[Math.floor(Math.random() * TOOLS.length)].key
        toolUses[key]++
        dailyTool = TOOLS.find(t => t.key === key)
      }
      dailyOpen = true
      track('daily_claim', { level, streak: streakN })
    }
  }

  // ---------- 环境 ----------
  const lanterns = [
    { x: CX - R * 0.4, y: CY - R * 0.35, r: R * 0.5 },
    { x: CX + R * 0.45, y: CY + R * 0.25, r: R * 0.42 }
  ]
  const corals = []
  ;[[0.68, 0.5, '#f08a9c'], [2.2, 0.72, '#f0a060'], [3.8, 0.62, '#e87a8c'], [5.3, 0.7, '#f0b060']].forEach(([ang, rr, col], ci) => {
    corals.push({ x: CX + Math.cos(ang) * R * rr, y: CY + Math.sin(ang) * R * rr, col, ph: ci * 1.7 })
  })
  const kelps = []
  ;[[1.4, 0.8], [2.9, 0.85], [4.6, 0.78]].forEach(([ang, rr], ki) => {
    kelps.push({ x: CX + Math.cos(ang) * R * rr, y: CY + Math.sin(ang) * R * rr, ph: ki * 2.1 })
  })
  let fxParts = []
  const stars = []
  {
    const skyMax = Math.max(60, CY - R - 40)
    for (let i = 0; i < 24; i++) {
      stars.push({ x: (i * 151 + 30) % W, y: (i * 83) % skyMax, r: 1 + (i % 3), ph: i * 0.7 })
    }
  }
  const sparkles = []
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2
    sparkles.push({ x: CX + Math.cos(a) * R * (0.2 + (i % 5) * 0.15), y: CY + Math.sin(a) * R * (0.25 + (i % 4) * 0.16), ph: i * 0.9 })
  }

  function rr2on (g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }
  const rr2 = (x, y, w, h, r) => rr2on(ctx, x, y, w, h, r)
  // 图标 + 文字 水平居中排版（调用前先设好 font / fillStyle）
  function iconText (icon, text, cx, cy, s, gap) {
    gap = gap == null ? 6 : gap
    const tw = ctx.measureText(text).width
    const total = s + gap + tw
    ctx.drawImage(uiIcons[icon], cx - total / 2, cy - s / 2, s, s)
    const pa = ctx.textAlign
    ctx.textAlign = 'left'
    ctx.fillText(text, cx - total / 2 + s + gap, cy)
    ctx.textAlign = pa
  }

  // ---------- 静态场景层（按主题预渲染，性能关键） ----------
  let bgLayer = null
  function buildBg () {
    const c = bgLayer || makeCanvas(W * 2, H * 2)
    bgLayer = c
    const g = c.getContext('2d')
    g.setTransform(2, 0, 0, 2, 0, 0)
    // 摊位底色
    const bg = g.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, theme.bg[0])
    bg.addColorStop(1, theme.bg[1])
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    // 彩色 bokeh
    for (let i = 0; i < 9; i++) {
      const bx = (i * 97 + 40) % W
      const by = (i * 53) % 90
      const br = 14 + (i * 31) % 22
      const warm = i % 3 !== 0
      const g2 = g.createRadialGradient(bx, by, 1, bx, by, br)
      g2.addColorStop(0, theme.bokeh[warm ? 0 : 1] + '0.13)')
      g2.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = g2
      g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill()
    }
    // 星光夜市：月亮
    if (theme.key === 'starry') {
      const mx = W - 64; const my = 64
      const glow = g.createRadialGradient(mx, my, 6, mx, my, 70)
      glow.addColorStop(0, 'rgba(255,240,200,0.5)')
      glow.addColorStop(1, 'rgba(255,240,200,0)')
      g.fillStyle = glow
      g.beginPath(); g.arc(mx, my, 70, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#fff4d8'
      g.beginPath(); g.arc(mx, my, 26, 0, Math.PI * 2); g.fill()
      g.fillStyle = theme.bg[0]
      g.beginPath(); g.arc(mx - 12, my - 8, 22, 0, Math.PI * 2); g.fill()
    }
    // 国潮庙会：一对大红灯笼
    if (theme.key === 'guochao') {
      ;[[52, 30], [W - 52, 22]].forEach(([lx, ty]) => {
        g.strokeStyle = 'rgba(90,20,15,0.8)'
        g.lineWidth = 2.5
        g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ty); g.stroke()
        g.fillStyle = '#e8b040'
        g.fillRect(lx - 9, ty, 18, 6)
        const lg = g.createRadialGradient(lx - 8, ty + 26, 4, lx, ty + 30, 30)
        lg.addColorStop(0, '#ff8060')
        lg.addColorStop(1, '#d92818')
        g.fillStyle = lg
        g.save()
        g.translate(lx, ty + 30)
        g.scale(1.15, 1)
        g.beginPath(); g.arc(0, 0, 24, 0, Math.PI * 2); g.fill()
        g.restore()
        g.strokeStyle = 'rgba(255,220,150,0.5)'
        g.lineWidth = 1.5
        ;[-10, 0, 10].forEach(ox => {
          g.beginPath()
          g.moveTo(lx + ox, ty + 8)
          g.quadraticCurveTo(lx + ox * 1.3, ty + 30, lx + ox, ty + 52)
          g.stroke()
        })
        g.fillStyle = '#e8b040'
        g.fillRect(lx - 7, ty + 52, 14, 5)
        g.strokeStyle = '#e8b040'
        g.lineWidth = 2
        g.beginPath(); g.moveTo(lx, ty + 57); g.lineTo(lx, ty + 72); g.stroke()
      })
    }
    // —— 主题叙事装饰层 ——
    if (theme.key === 'classic') {
      // 顶部条纹雨棚
      const aw = 36
      for (let x = 0, i = 0; x < W + aw; x += aw, i++) {
        g.fillStyle = i % 2 ? '#ff8a70' : '#fff6e6'
        g.beginPath()
        g.moveTo(x, 0)
        g.lineTo(x + aw, 0)
        g.lineTo(x + aw, 26)
        g.quadraticCurveTo(x + aw / 2, 40, x, 26)
        g.closePath()
        g.fill()
        g.strokeStyle = 'rgba(150,80,50,0.3)'
        g.lineWidth = 1.5
        g.stroke()
      }
      // 悬垂串灯
      g.strokeStyle = 'rgba(90,60,35,0.55)'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(0, 48)
      g.quadraticCurveTo(W / 2, 86, W, 44)
      g.stroke()
      for (let i = 1; i <= 6; i++) {
        const t = i / 7
        const lx = t * W
        const ly = 48 + 34 * 4 * t * (1 - t) + 5
        const glow = g.createRadialGradient(lx, ly, 1, lx, ly, 13)
        glow.addColorStop(0, 'rgba(255,220,120,0.85)')
        glow.addColorStop(1, 'rgba(255,220,120,0)')
        g.fillStyle = glow
        g.beginPath(); g.arc(lx, ly, 13, 0, Math.PI * 2); g.fill()
        g.fillStyle = ['#ffd066', '#ff9a70', '#9fd08a'][i % 3]
        g.beginPath(); g.arc(lx, ly, 4.5, 0, Math.PI * 2); g.fill()
        g.strokeStyle = 'rgba(120,70,30,0.5)'
        g.lineWidth = 1.2
        g.stroke()
      }
    }
    if (theme.key === 'starry') {
      // 远处摊位剪影天际线（带暖窗）
      const hs = [34, 52, 40, 62, 30, 48, 38]
      let sx2 = -4
      hs.forEach((hh, i) => {
        const ww = W / hs.length + 8
        g.fillStyle = 'rgba(20,22,42,0.9)'
        g.fillRect(sx2, 118 - hh, ww - 5, hh)
        g.fillStyle = 'rgba(255,200,110,0.8)'
        g.fillRect(sx2 + ww * 0.28, 126 - hh, 6, 8)
        if (i % 2) g.fillRect(sx2 + ww * 0.6, 138 - hh, 6, 8)
        sx2 += ww
      })
    }
    if (theme.key === 'sakura') {
      // 左上樱花枝
      g.strokeStyle = '#7a4a38'
      g.lineCap = 'round'
      g.lineWidth = 7
      g.beginPath(); g.moveTo(-8, 20); g.quadraticCurveTo(70, 38, 150, 76); g.stroke()
      g.lineWidth = 4
      g.beginPath(); g.moveTo(62, 34); g.quadraticCurveTo(94, 26, 122, 32); g.stroke()
      g.beginPath(); g.moveTo(106, 56); g.quadraticCurveTo(138, 54, 160, 64); g.stroke()
      const flower = (fx, fy, fr) => {
        g.fillStyle = '#ffc9d9'
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2
          g.save()
          g.translate(fx + Math.cos(a) * fr * 0.55, fy + Math.sin(a) * fr * 0.55)
          g.rotate(a)
          g.scale(1, 0.62)
          g.beginPath(); g.arc(0, 0, fr * 0.5, 0, Math.PI * 2)
          g.restore()
          g.fill()
        }
        g.fillStyle = '#ff9ab8'
        g.beginPath(); g.arc(fx, fy, fr * 0.24, 0, Math.PI * 2); g.fill()
      }
      ;[[50, 28, 15], [96, 32, 11], [128, 38, 13], [84, 56, 10], [142, 64, 11], [162, 78, 9], [28, 42, 10]].forEach(f => flower(f[0], f[1], f[2]))
    }
    if (theme.key === 'guochao') {
      // 四角如意云头角花
      const cloud = (cx2, cy2, mx, my) => {
        g.save()
        g.translate(cx2, cy2)
        g.scale(mx, my)
        g.strokeStyle = 'rgba(232,176,64,0.75)'
        g.lineWidth = 2.5
        ;[16, 10.5, 5.5].forEach(rr => {
          g.beginPath(); g.arc(0, 0, rr, 0, Math.PI / 2); g.stroke()
        })
        g.beginPath(); g.moveTo(16, 0); g.lineTo(30, 0); g.stroke()
        g.beginPath(); g.moveTo(0, 16); g.lineTo(0, 30); g.stroke()
        g.restore()
      }
      cloud(14, 96, 1, 1)
      cloud(W - 14, 96, -1, 1)
      cloud(14, H - 14, 1, -1)
      cloud(W - 14, H - 14, -1, -1)
    }
    // 盆底投影
    g.strokeStyle = 'rgba(60,40,25,0.15)'
    g.lineWidth = 14
    g.beginPath(); g.arc(CX, CY + 6, R + 27, 0.25, Math.PI - 0.25); g.stroke()
    // 瓷盆 + 主题色盆边
    g.fillStyle = theme.basin
    g.beginPath(); g.arc(CX, CY, R + 26, 0, Math.PI * 2); g.fill()
    g.strokeStyle = theme.rim
    g.lineWidth = 8
    g.beginPath(); g.arc(CX, CY, R + 21, 0, Math.PI * 2); g.stroke()
    // 盆沿点线装饰纹（青花感）
    g.strokeStyle = 'rgba(255,255,255,0.6)'
    g.lineWidth = 3
    g.setLineDash([3, 9])
    g.beginPath(); g.arc(CX, CY, R + 21, 0, Math.PI * 2); g.stroke()
    g.setLineDash([])
    g.strokeStyle = 'rgba(232,176,64,0.5)'
    g.lineWidth = 1.5
    g.beginPath(); g.arc(CX, CY, R + 14, 0, Math.PI * 2); g.stroke()
    g.strokeStyle = theme.outline
    g.lineWidth = 4
    g.beginPath(); g.arc(CX, CY, R + 26, 0, Math.PI * 2); g.stroke()
    // 水面
    const water = g.createRadialGradient(CX - R * 0.3, CY - R * 0.35, R * 0.1, CX, CY, R * 1.05)
    water.addColorStop(0, theme.water[0])
    water.addColorStop(0.7, theme.water[1])
    water.addColorStop(1, theme.water[2])
    g.fillStyle = water
    g.beginPath(); g.arc(CX, CY, R, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.16)'
    g.lineWidth = 8
    g.beginPath(); g.arc(CX, CY, R - 3, 0, Math.PI * 2); g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.5)'
    g.lineWidth = 5
    g.beginPath(); g.arc(CX, CY, R - 10, -2.6, -0.9); g.stroke()
    // 盆底装饰
    g.save()
    g.beginPath(); g.arc(CX, CY, R, 0, Math.PI * 2); g.clip()
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.9
      const rr = 0.3 + (i % 4) * 0.16
      const px = CX + Math.cos(a) * R * rr
      const py = CY + Math.sin(a) * R * rr
      const sz = 7 + (i * 13) % 9
      g.save()
      g.translate(px, py)
      g.rotate(i)
      g.scale(1.3, 1)
      g.fillStyle = 'rgba(140,165,185,0.35)'
      g.beginPath(); g.arc(0, 0, sz, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(200,220,235,0.25)'
      g.beginPath(); g.arc(-sz * 0.25, -sz * 0.25, sz * 0.45, 0, Math.PI * 2); g.fill()
      g.restore()
    }
    corals.forEach(cc => {
      g.save()
      g.translate(cc.x, cc.y)
      g.globalAlpha = 0.55
      g.lineCap = 'round'
      for (let b = 0; b < 5; b++) {
        const ba = -Math.PI / 2 + (b - 2) * 0.5
        const len = 22 + (b % 3) * 9
        g.strokeStyle = cc.col
        g.lineWidth = 9 - (b % 2) * 2
        g.beginPath()
        g.moveTo(0, 8)
        g.quadraticCurveTo(Math.cos(ba) * len * 0.5, 8 + Math.sin(ba) * len * 0.6, Math.cos(ba) * len, 8 + Math.sin(ba) * len)
        g.stroke()
        g.fillStyle = 'rgba(255,235,240,0.7)'
        g.beginPath()
        g.arc(Math.cos(ba) * len, 8 + Math.sin(ba) * len, 3, 0, Math.PI * 2)
        g.fill()
      }
      g.restore()
    })
    g.restore()
  }
  function applyTheme (lv) {
    const t = themeFor(lv)
    if (t === theme && bgLayer) return
    theme = t
    fxParts = []
    buildBg()
    buildSilhouettes()
  }

  // ---------- 交互 ----------
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h
  const flyingCount = () => fish.filter(f => f.state === 'fly').length
  const slotCenterX = i => trayX + i * slotSize + slotSize / 2
  const slotCenterY = trayY + slotSize / 2

  function feed () {
    if (feedLeft <= 0) return
    feedLeft--
    sfx('click')
    const a = Math.random() * Math.PI * 2
    const d = Math.random() * R * 0.45
    const fx = CX + Math.cos(a) * d
    const fy = CY + Math.sin(a) * d
    for (let i = 0; i < 6; i++) {
      pellets.push({ x: fx + (Math.random() - 0.5) * 56, y: fy + (Math.random() - 0.5) * 56, life: 7 })
    }
    ripples.push({ x: fx, y: fy, t: 0, big: true })
    for (const f of fish) {
      if (f.state !== 'swim') continue
      if (Math.hypot(f.x - fx, f.y - fy) < R * 0.66 && !f.surf) {
        f.surf = true
        f.flipAt = time + 6 + Math.random() * 4
        ripples.push({ x: f.x, y: f.y, t: 0, big: false })
      }
    }
  }

  function splashAt (x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      drops.push({
        x, y,
        vx: Math.cos(a) * (60 + Math.random() * 120),
        vy: Math.sin(a) * (60 + Math.random() * 120) - 120,
        t: 0
      })
    }
  }

  function scoop (best) {
    const idx = slots.filter(s => s.state !== 'pop' && s.kind <= best.kind).length
    best.state = 'fly'
    best.ft = 0
    best.fx = best.x
    best.fy = best.y
    best.tx = slotCenterX(Math.min(idx, SLOT_COUNT - 1))
    best.ty = slotCenterY
    nets.push({ x: best.x, y: best.y, t: 0 })
    ripples.push({ x: best.x, y: best.y, t: 0, big: true })
    splashAt(best.x, best.y, 5)
    for (const f of fish) {
      if (f.state !== 'swim' || f === best) continue
      if (Math.hypot(f.x - best.x, f.y - best.y) < 95) {
        f.dart = 0.55
        f.a += (Math.random() - 0.5) * 2.5
      }
    }
    if (tutStep === 1) tutStep = 2
    if (deps.vibrate) deps.vibrate('light')
    sfx('click')
  }

  // ---------- 道具（失败不消耗次数） ----------
  function applyTool (key) {
    if (key === 'out' || key === 'revive') {
      if (key === 'revive' && state !== 'revive') return false
      if (key === 'out' && state !== 'playing' && state !== 'revive') return false
      const alive = slots.filter(s => s.state !== 'pop')
      if (key === 'out' && !alive.length) return false
      alive.slice(0, 3).forEach(s => {
        const i = slots.indexOf(s)
        if (i >= 0) slots.splice(i, 1)
        fish.push(makeFish(s.kind, true))
      })
      if (key === 'revive') reviveUsed = true
      if (state === 'revive') {
        // 复活广告、或广告期间被飞行鱼挤进 revive 后奖励落地的 out，都要恢复对局
        state = 'playing'
        setBanner(false)
        sfx('match')
      } else {
        sfx('click')
      }
      return true
    }
    if (key === 'catch') {
      if (slots.filter(s => s.state !== 'pop').length + flyingCount() >= SLOT_COUNT) return false
      const cnt = {}
      slots.filter(s => s.state !== 'pop').forEach(s => { cnt[s.kind] = (cnt[s.kind] || 0) + 1 })
      const swimmers = fish.filter(f => f.state === 'swim')
      if (!swimmers.length) return false
      let pick = null
      Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).some(k => {
        pick = swimmers.find(f => f.kind === Number(k))
        return pick
      })
      if (!pick) pick = swimmers[Math.floor(Math.random() * swimmers.length)]
      pick.surf = true
      pick.k = 1
      scoop(pick)
      return true
    }
    if (key === 'double') {
      if (state === 'win' && !winDoubled) {
        winDoubled = true
        coins += winEarn
        saveCoins()
        floats.push({ x: W / 2, y: H * 0.3, text: '+' + winEarn + ' 贝壳翻倍到手！', t: 0 })
        // 追加一波贝壳飞入
        const age0 = time - winShownAt
        const cy0 = (H - 288) / 2
        for (let i = 0; i < 12; i++) {
          coinFlies.push({
            d: age0 + 0.05 + i * 0.05,
            x0: W / 2 + (Math.random() - 0.5) * 180,
            y0: cy0 + 170 + Math.random() * 20,
            cx: W / 2 + (Math.random() - 0.5) * 240,
            cy: cy0 + 150,
            x1: W / 2 + (Math.random() - 0.5) * 26,
            y1: cy0 + 128
          })
        }
        track('double_ad', { level })
        sfx('win')
      }
      return true
    }
    if (key === 'energy') {
      grantEnergy(2)
      floats.push({ x: W / 2, y: H * 0.3, text: '体力 +2', t: 0 })
      track('energy_ad', { level })
      sfx('match')
      resumePending()
      return true
    }
    if (key === 'feed') {
      feedLeft = Math.min(9, feedLeft + 3)
      floats.push({ x: W / 2, y: H * 0.3, text: '鱼食 +3', t: 0 })
      sfx('click')
      return true
    }
    if (key === 'mix') {
      const swimmers = fish.filter(f => f.state === 'swim')
      if (!swimmers.length) return false
      swimmers.forEach(f => {
        const a = Math.random() * Math.PI * 2
        const d = Math.sqrt(Math.random()) * (R - CREATURES[f.kind].r - 10)
        f.x = CX + Math.cos(a) * d
        f.y = CY + Math.sin(a) * d
        f.a = Math.random() * Math.PI * 2
        f.surf = CREATURES[f.kind].floaty ? true : Math.random() > cfg.diveChance
        f.k = f.surf ? 1 : 0
        f.flipAt = time + 3 + Math.random() * 8
        f.state = 'drop'
        f.dropT = -Math.random() * 0.3
      })
      sfx('match')
      return true
    }
    return false
  }

  let adPending = false
  // 道具此刻是否有效（拉广告前先校验，避免看完广告发不出奖励）
  function canUseTool (key) {
    if (key === 'out') return slots.some(s => s.state !== 'pop')
    if (key === 'catch') {
      return slots.filter(s => s.state !== 'pop').length + flyingCount() < SLOT_COUNT &&
        fish.some(f => f.state === 'swim')
    }
    if (key === 'mix') return fish.some(f => f.state === 'swim')
    return true
  }
  // 广告看完后的发奖：失败不静默丢弃，补成 1 次免费使用
  function grantAdReward (key) {
    if (applyTool(key)) return
    if (toolUses[key] != null) {
      toolUses[key]++
      const t = TOOLS.find(tt => tt.key === key)
      floats.push({ x: W / 2, y: H * 0.3, text: (t ? t.label : '道具') + ' 已存入 1 次，稍后可用', t: 0 })
      sfx('click')
    }
  }
  function requestAd (key) {
    if (adPending || adState) return
    track('ad_request', { key })
    if (deps.showAd) {
      adPending = true
      deps.showAd(ok => {
        adPending = false
        if (ok) grantAdReward(key)
      })
    } else {
      adState = { tool: key, t: 0 }
    }
  }

  function onTap (sx, sy) {
    if (!muted) startBgm()
    if (adState || adPending) return
    if (energyOpen) {
      if (inRect(energyAdRect, sx, sy)) requestAd('energy')
      else if (inRect(energyBuyRect, sx, sy)) {
        if (coins >= EN_PRICE) {
          coins -= EN_PRICE
          saveCoins()
          grantEnergy(1)
          track('energy_buy', { level })
          sfx('match')
          resumePending()
        } else {
          sfx('click')
        }
      } else if (inRect(energyCloseRect, sx, sy)) { energyOpen = false; pendingEnergy = null }
      return
    }
    if (dexOpen) {
      dexOpen = false
      return
    }
    if (state === 'title') {
      if (inRect(dexBtnRect, sx, sy)) { dexOpen = true; track('dex_open', { level }); sfx('click'); return }
      if (inRect(titleStartRect, sx, sy)) { if (tryBegin('start')) startGame() }
      return
    }
    if (dailyOpen) {
      dailyOpen = false
      return
    }
    if (rankOpen) {
      if (inRect(rankCloseRect, sx, sy)) rankOpen = false
      return
    }
    if (tutStep === 3) {
      tutStep = 0
      storage.set('tut', 1)
      return
    }
    if (state === 'revive') {
      if (inRect(reviveRect, sx, sy)) { track('revive_watch', { level }); requestAd('revive') }
      else if (inRect(giveupRect, sx, sy)) { state = 'lose'; winShownAt = time; track('level_fail', { level }) }
      return
    }
    if (state !== 'playing') {
      if (state === 'win' && !winDoubled && inRect(doubleRect, sx, sy)) {
        track('double_tap', { level })
        requestAd('double')
        return
      }
      if (state === 'win' && inRect(winShareRect, sx, sy)) {
        track('share_tap', { level, from: 'win' })
        if (deps.share) deps.share(level, winTime)
        else floats.push({ x: W / 2, y: H * 0.3, text: '分享功能在微信内生效', t: 0 })
        return
      }
      if (inRect(restartRect, sx, sy)) {
        if (state === 'win') { if (tryBegin('next')) nextLevel() }
        else { if (tryBegin('retry')) resetGame() }
      }
      return
    }
    if (inRect(muteRect, sx, sy)) {
      muted = !muted
      storage.set('mute', muted ? 1 : 0)
      if (deps.setMute) deps.setMute(muted)
      return
    }
    // 新手引导第 1-2 步：锁住功能按钮，只允许捞鱼（防误触）
    if (tutStep !== 1 && tutStep !== 2) {
      if (inRect(shareRect, sx, sy)) {
        track('share_tap', { level })
        if (deps.share) deps.share(level)
        else floats.push({ x: W / 2, y: H * 0.3, text: '分享功能在微信内生效', t: 0 })
        return
      }
      if (inRect(rankRect, sx, sy)) {
        rankOpen = true
        if (deps.openRank) deps.openRank(Math.round((W - 72) * 2), Math.round((H * 0.62 - 122) * 2))
        return
      }
      if (inRect(feedRect, sx, sy)) {
        if (feedLeft > 0) feed()
        else requestAd('feed')
        return
      }
      for (let i = 0; i < TOOLS.length; i++) {
        if (inRect(toolRects[i], sx, sy)) {
          const key = TOOLS[i].key
          track('tool_tap', { key, free: toolUses[key] > 0 ? 1 : 0 })
          if (toolUses[key] > 0) {
            if (applyTool(key)) toolUses[key]--
          } else if (canUseTool(key)) {
            requestAd(key)
          } else {
            floats.push({ x: W / 2, y: H * 0.3, text: '现在用不上这个道具', t: 0 })
            sfx('click')
          }
          return
        }
      }
    }
    if (slots.filter(s => s.state !== 'pop').length + flyingCount() >= SLOT_COUNT) return
    let best = null; let bd = 1e9
    for (const f of fish) {
      if (f.state !== 'swim' || f.k < 0.7) continue
      const d = Math.hypot(sx - f.x, sy - f.y)
      if (d < CREATURES[f.kind].r * 1.55 && d < bd) { best = f; bd = d }
    }
    if (!best) {
      // 没点到浮面的 → 试试水下影子：戳一下把它唤上来
      let diver = null; let dd = 1e9
      for (const f of fish) {
        if (f.state !== 'swim' || f.k >= 0.7) continue
        const d = Math.hypot(sx - f.x, sy - f.y)
        if (d < CREATURES[f.kind].r * 1.55 && d < dd) { diver = f; dd = d }
      }
      if (diver) {
        diver.surf = true
        diver.flipAt = time + cfg.surfBase + Math.random() * 3
        ripples.push({ x: diver.x, y: diver.y, t: 0, big: false })
        for (let i = 0; i < 3; i++) {
          bubs.push({ x: diver.x + (Math.random() - 0.5) * 18, y: diver.y, r: 2 + Math.random() * 2.5, t: 0 })
        }
        sfx('click')
        return
      }
      if (Math.hypot(sx - CX, sy - CY) < R) {
        ripples.push({ x: sx, y: sy, t: 0, big: false })
        splashAt(sx, sy, 2)
      }
      return
    }
    scoop(best)
  }

  // ---------- 托盘 ----------
  function addToSlots (kind) {
    if (!(dex & (1 << kind))) {
      dex |= (1 << kind)
      storage.set('dex', dex)
      floats.push({ x: W / 2, y: H * 0.3, text: '图鉴点亮 · ' + CREATURES[kind].name, t: 0 })
    }
    const entry = { kind, x: null, state: 'in', t: 0 }
    let idx = slots.findIndex(s => s.kind > kind)
    if (idx === -1) idx = slots.length
    slots.splice(idx, 0, entry)
    if (CREATURES[kind].rare) {
      feedLeft = Math.min(9, feedLeft + 1)
      floats.push({ x: W / 2, y: trayY - 30, text: '鱼食 +1', t: 0 })
    }
    const same = slots.filter(s => s.kind === kind && s.state !== 'pop')
    if (same.length >= MATCH) {
      same.slice(0, MATCH).forEach(s => { s.state = 'pop'; s.t = 0 })
      if (tutStep === 2) tutStep = 3
      comboN = (time - lastMatchAt < 3) ? comboN + 1 : 1
      lastMatchAt = time
      maxCombo = Math.max(maxCombo, comboN)
      if (deps.vibrate) deps.vibrate('medium')
      if (comboN >= 2) {
        floats.push({ x: W / 2, y: H * 0.34, text: comboN + ' 连消！', t: 0 })
      }
      sfx('match')
    }
    const alive = slots.filter(s => s.state !== 'pop').length
    if (alive >= SLOT_COUNT && same.length < MATCH) {
      rankOpen = false
      dailyOpen = false
      if (!reviveUsed) {
        state = 'revive'
        setBanner(true)
        track('revive_show', { level })
        sfx('lose')
      } else {
        state = 'lose'
        winShownAt = time
        setBanner(true)
        track('level_fail', { level })
        sfx('lose')
      }
    }
  }
  function checkWin () {
    if (state !== 'playing') return
    if (queue.length === 0 && fish.every(f => f.state === 'gone') && slots.length === 0) {
      state = 'win'
      rankOpen = false
      dailyOpen = false
      winTime = Math.max(1, Math.round(playT))
      winStars = winTime <= TOTAL * 1.3 ? 3 : winTime <= TOTAL * 2.2 ? 2 : 1
      winEarn = 20 + Math.min(80, level * 8) + Math.min(24, Math.max(1, maxCombo) * 4) + winStars * 10
      winDoubled = false
      coins += winEarn
      saveCoins()
      // 结算演出：弹入 + 三星砸落 + 贝壳飞入
      winShownAt = time
      starFxN = 0
      coinFlies = []
      const cy0 = (H - 288) / 2
      for (let i = 0; i < 12; i++) {
        coinFlies.push({
          d: 0.9 + i * 0.05,
          x0: W / 2 + (Math.random() - 0.5) * 150,
          y0: cy0 + 44 + Math.random() * 34,
          cx: W / 2 + (Math.random() - 0.5) * 220,
          cy: cy0 + 92,
          x1: W / 2 + (Math.random() - 0.5) * 26,
          y1: cy0 + 128
        })
      }
      setBanner(true)
      // 胜利彩带
      for (let i = 0; i < 44; i++) {
        confetti.push({
          x: Math.random() * W,
          y: -20 - Math.random() * H * 0.4,
          vx: (Math.random() - 0.5) * 60,
          vy: 120 + Math.random() * 160,
          rot: Math.random() * 6.3,
          vr: (Math.random() - 0.5) * 8,
          c: ['#ff8a70', '#ffd94d', '#7cb85c', '#8fc4f0', '#f0a8c0'][i % 5],
          t: 0
        })
      }
      track('level_win', { level, secs: winTime, combo: maxCombo })
      if (deps.reportScore) deps.reportScore(level)
      sfx('win')
    }
  }

  // ---------- 更新 ----------
  function update (dt) {
    time += dt
    if (queue.length && basinCount() < BASIN_CAP) {
      refillTimer -= dt
      if (refillTimer <= 0) {
        refillTimer = 0.22
        fish.push(makeFish(queue.pop(), true))
      }
    }
    for (const f of fish) {
      if (f.state === 'drop') {
        f.dropT += dt / 0.45
        if (f.dropT >= 1) {
          f.state = 'swim'
          if (time - lastPlop > 0.12) { sfx('plop'); lastPlop = time }
          ripples.push({ x: f.x, y: f.y, t: 0, big: true })
          splashAt(f.x, f.y, 4)
        }
      } else if (f.state === 'swim') {
        const def = CREATURES[f.kind]
        if (time > f.flipAt && !def.floaty) {
          f.surf = !f.surf
          f.flipAt = time + (f.surf ? cfg.surfBase + Math.random() * 4 : cfg.diveBase + Math.random() * 2.5)
          if (f.surf) ripples.push({ x: f.x, y: f.y, t: 0, big: false })
        }
        f.k += ((f.surf ? 1 : 0) - f.k) * Math.min(1, dt * 2.6)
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
          const ang = Math.atan2(f.y - CY, f.x - CX)
          const dc2 = Math.hypot(f.x - CX, f.y - CY)
          const targetA = ang + Math.PI / 2 + (R - 30 - dc2) * 0.02
          let da = targetA - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 2)
        } else if (def.school) {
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
        const dc = Math.hypot(f.x - CX, f.y - CY)
        if (dc > R - def.r - 14) {
          const ta = Math.atan2(CY - f.y, CX - f.x)
          let da = ta - f.a
          while (da > Math.PI) da -= Math.PI * 2
          while (da < -Math.PI) da += Math.PI * 2
          f.a += da * Math.min(1, dt * 3)
        }
        if (f.dart > 0) f.dart = Math.max(0, f.dart - dt)
        const sp = CREATURES[f.kind].speed * (target && f.k > 0.5 ? 1.8 : 1) * (1 + f.dart * 1.3) * (0.55 + 0.45 * f.k)
        f.x += Math.cos(f.a) * sp * dt
        f.y += Math.sin(f.a) * sp * dt
        f.t += dt * (1 + f.dart * 0.8)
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
    // 分层分离
    const layerOf = f => (f.k > 0.5 ? 1 : 0)
    const swimming = fish.filter(f => f.state === 'swim')
    for (let i = 0; i < swimming.length; i++) {
      for (let j = i + 1; j < swimming.length; j++) {
        const a = swimming[i]; const b = swimming[j]
        if (layerOf(a) !== layerOf(b)) continue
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
    pellets = pellets.filter(p => (p.life -= dt) > 0)
    ripples.forEach(r => { r.t += dt })
    ripples = ripples.filter(r => r.t < 1)
    drops.forEach(d => { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 500 * dt })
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
    if (Math.random() < dt * 1.2) {
      const c = corals[Math.floor(Math.random() * corals.length)]
      bubs.push({ x: c.x + (Math.random() - 0.5) * 16, y: c.y - 6, r: 2 + Math.random() * 3, t: 0 })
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
    if (f.state === 'drop') {
      if (f.dropT < 0) return
      const k = Math.min(1, f.dropT)
      const size = def.r * 3.05 * (0.55 + 0.45 * k)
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
    const fi = inflated ? 3 : [0, 1, 2, 1][Math.floor((f.t * (def.stationary ? 1.2 : 4) + f.kind) % 4)]
    if (depth <= 0.5) {
      const size = def.r * 3.05 * 0.86
      ctx.save()
      ctx.globalAlpha = 0.3 + 0.35 * (depth / 0.5)
      ctx.translate(f.x, f.y)
      ctx.rotate(rot)
      ctx.drawImage(silhouettes[f.kind], -size / 2, -size / 2, size, size)
      ctx.restore()
      return
    }
    const rise = Math.min(1, (depth - 0.5) / 0.4)
    const size = def.r * 3.05 * (0.9 + 0.1 * rise) * (f.state === 'fly' ? f.tScale : 1) * (inflated ? 1.2 : 1)
    if (f.state === 'swim') {
      const sr = def.r * 1.05
      ctx.save()
      ctx.globalAlpha = rise
      ctx.drawImage(shadowTex, f.x + 5 - sr, f.y + 8 - sr, sr * 2, sr * 2)
      ctx.restore()
    }
    ctx.save()
    ctx.globalAlpha = 0.5 + 0.5 * rise
    ctx.translate(f.x, f.y)
    ctx.rotate(rot)
    ctx.drawImage(frames[f.kind][fi], -size / 2, -size / 2, size, size)
    ctx.restore()
  }

  function render () {
    // 静态层一把梭
    ctx.drawImage(bgLayer, 0, 0, W, H)
    // 星光夜市：星星闪烁
    if (theme.fx === 'stars') {
      stars.forEach(st => {
        const tw = 0.35 + 0.65 * Math.max(0, Math.sin(time * 1.8 + st.ph))
        ctx.fillStyle = 'rgba(255,244,216,' + tw + ')'
        ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2); ctx.fill()
        if (st.r > 2) {
          ctx.strokeStyle = 'rgba(255,244,216,' + tw * 0.5 + ')'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(st.x - st.r * 2.4, st.y); ctx.lineTo(st.x + st.r * 2.4, st.y)
          ctx.moveTo(st.x, st.y - st.r * 2.4); ctx.lineTo(st.x, st.y + st.r * 2.4)
          ctx.stroke()
        }
      })
    }
    // 国潮庙会：烟花
    if (theme.fx === 'fireworks') {
      fxParts.forEach(p => {
        ctx.fillStyle = p.c.replace('%a', String(Math.max(0, 1 - p.t / 1.1)))
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill()
      })
    }
    // 樱花夜市：花瓣飘落
    if (theme.fx === 'petals') {
      fxParts.forEach(p => {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.globalAlpha = Math.max(0.25, 1 - p.y / H)
        ctx.fillStyle = '#f8b8cc'
        ctx.beginPath()
        ctx.ellipse(0, 0, 5, 3.2, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,235,242,0.7)'
        ctx.beginPath()
        ctx.ellipse(-1.2, -0.8, 2, 1.3, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      })
      ctx.globalAlpha = 1
    }

    ctx.save()
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip()
    // 灯光斑
    lanterns.forEach((l, i) => {
      const wob = Math.sin(time * 0.8 + i * 2) * 8
      const g2 = ctx.createRadialGradient(l.x + wob, l.y, 4, l.x + wob, l.y, l.r)
      g2.addColorStop(0, 'rgba(255,240,200,0.28)')
      g2.addColorStop(1, 'rgba(255,240,200,0)')
      ctx.fillStyle = g2
      ctx.beginPath(); ctx.arc(l.x + wob, l.y, l.r, 0, Math.PI * 2); ctx.fill()
    })
    // 焦散
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'
    ctx.lineWidth = 14
    for (let i = 0; i < 5; i++) {
      const ox = Math.sin(time * 0.25 + i * 1.9) * R * 0.25
      const oy = Math.cos(time * 0.2 + i * 1.3) * R * 0.22
      ctx.beginPath()
      ctx.arc(CX + ox, CY + oy, R * (0.3 + i * 0.16), i, i + 1.8)
      ctx.stroke()
    }
    // 焦散贴图双层滚动（活水感；overlay 不支持时自动退化为叠加白纹）
    {
      const prevOp = ctx.globalCompositeOperation
      ctx.globalCompositeOperation = 'overlay'
      const layer = (spd, dir, alpha, scale) => {
        ctx.globalAlpha = alpha
        const sz = CAUSTIC_S * scale
        const ox = ((time * spd * dir) % sz + sz) % sz
        const oy = ((time * spd * 0.6) % sz + sz) % sz
        for (let x = CX - R - ox; x < CX + R; x += sz) {
          for (let y = CY - R - oy; y < CY + R; y += sz) {
            ctx.drawImage(causticTile, x, y, sz, sz)
          }
        }
      }
      layer(14, 1, 0.13, 1)
      layer(9, -1, 0.09, 1.7)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = prevOp
    }
    // 波光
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
    // 海草（动态）
    kelps.forEach(kp => {
      const swy = Math.sin(time * 0.9 + kp.ph) * 10
      ctx.strokeStyle = 'rgba(60,150,100,0.45)'
      ctx.lineCap = 'round'
      for (let b = -1; b <= 1; b++) {
        ctx.lineWidth = 5 - Math.abs(b)
        ctx.beginPath()
        ctx.moveTo(kp.x + b * 7, kp.y + 12)
        ctx.quadraticCurveTo(kp.x + b * 10 + swy * 0.5, kp.y - 16, kp.x + b * 6 + swy, kp.y - 42)
        ctx.stroke()
      }
    })
    // 气泡柱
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
    // 生物：潜水层 → 浮面层
    const swimming = fish.filter(f => f.state === 'swim' || f.state === 'drop')
    swimming.filter(f => f.state === 'swim' && f.k <= 0.5).forEach(drawCreature)
    swimming.filter(f => f.state === 'drop' || f.k > 0.5).forEach(drawCreature)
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
    // 纸网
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
      const size = def.r * 3.05 * f.tScale
      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(-0.3)
      if (f.ft < 0.3) {
        const q = 1 - f.ft / 0.3
        ctx.scale(1 + 0.22 * q, 1 - 0.26 * q)   // 果冻挤压
      }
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
    // 轻暗角
    const vig = ctx.createRadialGradient(CX, H * 0.45, R * 1.1, CX, H * 0.45, Math.max(W, H) * 0.8)
    vig.addColorStop(0, 'rgba(0,0,0,0)')
    vig.addColorStop(1, theme.vig)
    ctx.fillStyle = vig
    ctx.fillRect(0, 0, W, H)

    // ----- 标题开始页 -----
    if (state === 'title') {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const bob = Math.sin(time * 1.5) * 5
      const lw = Math.min(W * 0.9, 348)
      const lh = lw * LOGO_H / LOGO_W
      ctx.drawImage(logoCanvas, W / 2 - lw / 2, H * 0.3 + bob - lh * 0.62, lw, lh)
      ctx.fillStyle = theme.sub
      ctx.font = '15px sans-serif'
      ctx.fillText('逛夜市 · 捞金鱼 · 三消解压', W / 2, H * 0.3 + 44 + bob)
      // 关卡徽章
      ctx.fillStyle = 'rgba(255,250,240,0.95)'
      rr2(W / 2 - 62, H * 0.44, 124, 34, 17)
      ctx.fill()
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 2.5
      rr2(W / 2 - 62, H * 0.44, 124, 34, 17)
      ctx.stroke()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 15px sans-serif'
      ctx.fillText((level > 1 ? '第 ' + level + ' 关 · ' : '') + theme.name, W / 2, H * 0.44 + 18)
      // 开始按钮（呼吸）
      const pw = 210 + Math.sin(time * 3) * 5
      const ph = 62
      titleStartRect = { x: (W - pw) / 2, y: H * 0.55, w: pw, h: ph }
      ctx.save()
      ctx.shadowColor = 'rgba(255,111,97,0.45)'
      ctx.shadowBlur = 16
      ctx.fillStyle = '#ff6f61'
      rr2(titleStartRect.x, titleStartRect.y, pw, ph, ph / 2)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 24px sans-serif'
      iconText('catch', '开始捞鱼', W / 2, titleStartRect.y + ph / 2 + 1, 30, 8)
      ctx.fillStyle = theme.sub
      ctx.font = '12.5px sans-serif'
      ctx.fillText('四大夜市摊位轮换 · 好友排行榜', W / 2, H * 0.55 + ph + 30)
      // 体力胶囊
      const enTxt = '体力 ' + energyN + '/' + EN_MAX + (energyN < EN_MAX ? ' · 下一点 ' + energyEta() : '')
      ctx.font = 'bold 13px sans-serif'
      const enW = Math.max(120, ctx.measureText(enTxt).width + 52)
      const enY = H * 0.55 + ph + 50
      ctx.fillStyle = 'rgba(255,250,240,0.92)'
      rr2(W / 2 - enW / 2, enY, enW, 28, 14)
      ctx.fill()
      ctx.strokeStyle = energyN > 0 ? '#e8b070' : '#ff8a70'
      ctx.lineWidth = 2
      rr2(W / 2 - enW / 2, enY, enW, 28, 14)
      ctx.stroke()
      ctx.fillStyle = energyN > 0 ? '#7a5636' : '#d05540'
      iconText('energy', enTxt, W / 2, enY + 15, 18, 4)
      // 贝壳余额 + 图鉴入口
      ctx.font = 'bold 13px sans-serif'
      const cdT1 = String(coins)
      const cdT2 = '图鉴 ' + dexCount() + '/' + CREATURES.length
      const cdW1 = ctx.measureText(cdT1).width
      const cdWd = ctx.measureText(' · ').width
      const cdW2 = ctx.measureText(cdT2).width
      const cdInner = 17 + 4 + cdW1 + cdWd + 17 + 4 + cdW2
      const cdW = Math.max(120, cdInner + 26)
      dexBtnRect = { x: W / 2 - cdW / 2, y: enY + 36, w: cdW, h: 28 }
      ctx.fillStyle = 'rgba(255,250,240,0.92)'
      rr2(dexBtnRect.x, dexBtnRect.y, cdW, 28, 14)
      ctx.fill()
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 2
      rr2(dexBtnRect.x, dexBtnRect.y, cdW, 28, 14)
      ctx.stroke()
      ctx.fillStyle = '#7a5636'
      {
        let px = W / 2 - cdInner / 2
        const py2 = dexBtnRect.y + 15
        ctx.textAlign = 'left'
        ctx.drawImage(uiIcons.shell, px, py2 - 9, 17, 17); px += 21
        ctx.fillText(cdT1, px, py2); px += cdW1
        ctx.fillText(' · ', px, py2); px += cdWd
        ctx.drawImage(uiIcons.book, px, py2 - 9, 17, 17); px += 21
        ctx.fillText(cdT2, px, py2)
        ctx.textAlign = 'center'
      }
      if (dexOpen) drawDexPanel()
      if (energyOpen && !adState) drawEnergyPanel()
      if (adState) drawAdModal()
      return
    }

    // ----- HUD -----
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    {
      const hlw = Math.min(W * 0.56, 216)
      const hlh = hlw * LOGO_H / LOGO_W
      ctx.drawImage(logoCanvas, W / 2 - hlw / 2, 6, hlw, hlh)
    }
    ctx.fillStyle = theme.sub
    ctx.font = '14px sans-serif'
    {
      const subT = theme.name + ' · 第 ' + level + ' 关 · '
      const subW = ctx.measureText(subT).width
      const enW2 = ctx.measureText(String(energyN)).width
      const total = subW + 18 + 3 + enW2
      ctx.textAlign = 'left'
      ctx.fillText(subT, W / 2 - total / 2, 74)
      ctx.drawImage(uiIcons.energy, W / 2 - total / 2 + subW, 74 - 9, 18, 18)
      ctx.fillText(String(energyN), W / 2 - total / 2 + subW + 21, 74)
      ctx.textAlign = 'center'
    }

    // 左侧：分享 / 排行 / 静音（自绘图标）
    ;[[shareRect, 'share'], [rankRect, 'rank'], [muteRect, muted ? 'soundOff' : 'soundOn']].forEach(([r, icon]) => {
      ctx.fillStyle = 'rgba(255,250,240,0.95)'
      rr2(r.x, r.y, r.w, r.h, r.h / 2)
      ctx.fill()
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 2.5
      rr2(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, (r.h - 3) / 2)
      ctx.stroke()
      ctx.drawImage(uiIcons[icon], r.x + r.w / 2 - 14, r.y + r.h / 2 - 14, 28, 28)
    })

    // 撒鱼食
    const feedOn = feedLeft > 0
    ctx.fillStyle = feedOn ? 'rgba(255,250,240,0.95)' : 'rgba(160,158,150,0.55)'
    rr2(feedRect.x, feedRect.y, feedRect.w, feedRect.h, feedRect.h / 2)
    ctx.fill()
    ctx.strokeStyle = feedOn ? '#e8b070' : '#8a887e'
    ctx.lineWidth = 2.5
    rr2(feedRect.x + 1.5, feedRect.y + 1.5, feedRect.w - 3, feedRect.h - 3, (feedRect.h - 3) / 2)
    ctx.stroke()
    ctx.drawImage(uiIcons.feed, feedRect.x + 7, feedRect.y + feedRect.h / 2 - 12, 24, 24)
    ctx.fillStyle = feedOn ? '#7a5636' : '#55534c'
    ctx.font = 'bold 14px sans-serif'
    ctx.fillText('撒鱼食 ×' + feedLeft, feedRect.x + feedRect.w / 2 + 12, feedRect.y + feedRect.h / 2 + 1)

    // 托盘（将满时红色脉冲警示）
    const aliveSlots = slots.filter(s => s.state !== 'pop').length
    const danger = aliveSlots >= SLOT_COUNT - 1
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
    ctx.strokeStyle = danger ? (Math.sin(time * 8) > 0 ? '#ff5040' : '#e8b070') : '#e8b070'
    ctx.lineWidth = danger ? 3.5 : 2.5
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

    // 道具按钮
    toolRects = []
    const tbW = 62; const tbH = 58
    const tbY = trayY - tbH - 20
    TOOLS.forEach((tool, i) => {
      const tbX = W / 2 + (i - 1) * 92 - tbW / 2
      toolRects.push({ x: tbX, y: tbY, w: tbW, h: tbH })
      ctx.save()
      ctx.shadowColor = 'rgba(120,70,30,0.2)'
      ctx.shadowBlur = 8
      ctx.shadowOffsetY = 3
      ctx.fillStyle = 'rgba(255,250,240,0.96)'
      rr2(tbX, tbY, tbW, tbH, 15)
      ctx.fill()
      ctx.restore()
      ctx.strokeStyle = '#e8b070'
      ctx.lineWidth = 2.5
      rr2(tbX + 1.5, tbY + 1.5, tbW - 3, tbH - 3, 14)
      ctx.stroke()
      ctx.drawImage(uiIcons[tool.key], tbX + tbW / 2 - 15, tbY + 5, 30, 30)
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 12px sans-serif'
      ctx.fillText(tool.label, tbX + tbW / 2, tbY + tbH - 14)
      const free = toolUses[tool.key] > 0
      ctx.fillStyle = free ? '#7cb85c' : '#ff8a70'
      ctx.beginPath(); ctx.arc(tbX + tbW - 8, tbY + 8, 10, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 11px sans-serif'
      if (free) { ctx.fillText(String(toolUses[tool.key]), tbX + tbW - 8, tbY + 9) } else { ctx.drawImage(uiIcons[deps.showAd ? 'tv' : 'gift'], tbX + tbW - 15, tbY + 2, 14, 14) }
    })

    // 漂浮提示
    floats.forEach(ft => {
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - ft.t / 1.2)
      ctx.fillStyle = '#e08a2e'
      ctx.font = 'bold 17px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(ft.text, ft.x, ft.y)
      ctx.restore()
    })

    // ----- 黄金锦鲤登场演出 -----
    if (koiFx) {
      const kt = koiFx.t
      const kf = koiFx.f
      if (kf && kf.state !== 'gone' && kt < 1.6) {
        for (let i = 0; i < 3; i++) {
          const rk = (kt * 0.9 + i * 0.33) % 1
          ctx.strokeStyle = 'rgba(255,200,60,' + (0.75 * (1 - rk)).toFixed(3) + ')'
          ctx.lineWidth = 3
          ctx.beginPath(); ctx.arc(kf.x, kf.y, 20 + rk * 46, 0, Math.PI * 2); ctx.stroke()
        }
      }
      const inK = easeOutBack(Math.min(1, kt / 0.4))
      const outK = kt > 1.9 ? Math.min(1, (kt - 1.9) / 0.5) : 0
      const bw4 = 236
      const by = 142 - (1 - inK) * 60
      ctx.save()
      ctx.globalAlpha = 1 - outK
      ctx.fillStyle = 'rgba(60,35,10,0.88)'
      rr2(W / 2 - bw4 / 2, by, bw4, 42, 21)
      ctx.fill()
      ctx.strokeStyle = '#ffcf5e'
      ctx.lineWidth = 2
      rr2(W / 2 - bw4 / 2, by, bw4, 42, 21)
      ctx.stroke()
      ctx.fillStyle = '#ffe9ad'
      ctx.font = 'bold 17px sans-serif'
      ctx.textAlign = 'center'
      iconText('sparkle', '黄金锦鲤出现了！', W / 2, by + 22, 22, 5)
      ctx.restore()
    }

    // ----- 新手引导 -----
    if (tutStep === 1 || tutStep === 2) {
      let tip = '点一只浮上来的小家伙试试'
      let targetKind = -1
      if (tutStep === 2) {
        const cnt = {}
        slots.filter(s => s.state !== 'pop').forEach(s => { cnt[s.kind] = (cnt[s.kind] || 0) + 1 })
        const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]
        if (best !== undefined) targetKind = Number(best)
        tip = targetKind >= 0
          ? '再捞 ' + (MATCH - cnt[targetKind]) + ' 只「' + CREATURES[targetKind].name + '」，凑齐 3 只就消除！'
          : '凑齐 3 只相同的就会消除！'
      }
      const bw = Math.min(W * 0.86, 330)
      ctx.fillStyle = 'rgba(90,60,40,0.85)'
      rr2((W - bw) / 2, 96, bw, 40, 20)
      ctx.fill()
      ctx.fillStyle = '#fff4e0'
      ctx.font = 'bold 14.5px sans-serif'
      ctx.fillText(tip, W / 2, 116)
      let target = null
      for (const f of fish) {
        if (f.state !== 'swim' || f.k < 0.85) continue
        if (tutStep === 2 && targetKind >= 0 && f.kind !== targetKind) continue
        target = f
        break
      }
      if (target) {
        const pulse = CREATURES[target.kind].r * 1.4 + Math.sin(time * 5) * 5
        ctx.strokeStyle = '#ffdf6b'
        ctx.lineWidth = 4
        ctx.beginPath(); ctx.arc(target.x, target.y, pulse, 0, Math.PI * 2); ctx.stroke()
        const pb = Math.sin(time * 6) * 5
        ctx.drawImage(uiIcons.pointer, target.x + 8, target.y + pulse + 6 + pb, 30, 30)
      }
    }
    if (tutStep === 3) {
      ctx.fillStyle = 'rgba(80,55,30,0.55)'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.84, 320); const h = 210
      const x = (W - w) / 2; const y = (H - h) / 2
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 24px sans-serif'
      ctx.fillText('学会啦！', W / 2, y + 44)
      ctx.fillStyle = '#a08a70'
      ctx.font = '13.5px sans-serif'
      ctx.fillText('潜下去的捞不到，戳一下影子把它唤上来', W / 2, y + 80)
      ctx.fillText('卡住了就用下面的道具（每局免费 1 次）', W / 2, y + 102)
      ctx.fillText('右上角撒鱼食能把鱼引上来', W / 2, y + 124)
      const bw2 = 150; const bh2 = 44
      tutBtnRect = { x: (W - bw2) / 2, y: y + h - 62, w: bw2, h: bh2 }
      ctx.fillStyle = '#ff8a70'
      rr2(tutBtnRect.x, tutBtnRect.y, bw2, bh2, 22)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText('开始捞！', W / 2, tutBtnRect.y + bh2 / 2)
    }

    // ----- 每日签到（7 天连续梯度） -----
    if (dailyOpen) {
      ctx.fillStyle = 'rgba(80,55,30,0.55)'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.86, 330); const h = 262
      const x = (W - w) / 2; const y = (H - h) / 2
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 23px sans-serif'
      iconText('gift', '每日签到 · 第 ' + streakN + ' 天', W / 2, y + 40, 26, 6)
      // 7 天进度点（第 7 天大奖标星）
      const dotGap = Math.min(40, (w - 60) / 7)
      for (let i = 0; i < 7; i++) {
        const dx = W / 2 + (i - 3) * dotGap
        const dy = y + 82
        const got = i < streakN
        ctx.fillStyle = got ? '#ffc347' : 'rgba(200,185,160,0.35)'
        ctx.beginPath(); ctx.arc(dx, dy, 13, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = got ? '#c8862a' : 'rgba(160,140,110,0.5)'
        ctx.lineWidth = 2
        ctx.beginPath(); ctx.arc(dx, dy, 13, 0, Math.PI * 2); ctx.stroke()
        ctx.fillStyle = got ? '#7a4a10' : 'rgba(120,105,85,0.7)'
        ctx.font = 'bold 12px sans-serif'
        ctx.fillText(i === 6 ? '★' : String(i + 1), dx, dy + 1)
      }
      ctx.fillStyle = '#a08a70'
      ctx.font = '12px sans-serif'
      ctx.fillText(streakN >= 7 ? '连续 7 天达成，大奖到手！明天开启新一轮' : '连续签到奖励更丰厚，第 7 天有大奖', W / 2, y + 112)
      // 今日奖励行（图标 × 数量）
      {
        ctx.font = 'bold 15px sans-serif'
        ctx.fillStyle = '#7a5636'
        const items = [['shell', '×' + dailyGain], ['energy', '×2'], ['feed', '×1']]
        if (dailyTool) items.push([dailyTool.key, '×1'])
        else if (streakN >= 7) items.push(['out', '×1'], ['catch', '×1'], ['mix', '×1'])
        let total = 0
        const ws = items.map(([, t]) => { const tw = ctx.measureText(t).width; total += 22 + 3 + tw + 14; return tw })
        total -= 14
        let px = W / 2 - total / 2
        const py2 = y + 146
        ctx.textAlign = 'left'
        items.forEach(([ic, t], i) => {
          ctx.drawImage(uiIcons[ic], px, py2 - 11, 22, 22); px += 25
          ctx.fillText(t, px, py2); px += ws[i] + 14
        })
        ctx.textAlign = 'center'
      }
      const bw = 150; const bh = 44
      dailyBtnRect = { x: (W - bw) / 2, y: y + h - 62, w: bw, h: bh }
      ctx.fillStyle = '#7cb85c'
      rr2(dailyBtnRect.x, dailyBtnRect.y, bw, bh, 22)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText('开心收下', W / 2, dailyBtnRect.y + bh / 2)
    }

    // ----- 好友排行榜 -----
    if (rankOpen) {
      ctx.fillStyle = 'rgba(80,55,30,0.55)'
      ctx.fillRect(0, 0, W, H)
      const w = W - 48; const h = H * 0.62
      const x = 24; const y = (H - h) / 2
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 21px sans-serif'
      iconText('rank', '好友排行榜', W / 2, y + 36, 26, 7)
      const rc = deps.getRankCanvas && deps.getRankCanvas()
      if (rc) {
        try { ctx.drawImage(rc, x + 12, y + 58, w - 24, h - 122) } catch (e) {}
      } else {
        ctx.fillStyle = '#a08a70'
        ctx.font = '14px sans-serif'
        ctx.fillText('在微信小游戏内可查看好友排名', W / 2, y + h / 2 - 10)
        ctx.fillText('（按最高通关关卡排序）', W / 2, y + h / 2 + 14)
      }
      const bw3 = 130; const bh3 = 42
      rankCloseRect = { x: (W - bw3) / 2, y: y + h - 58, w: bw3, h: bh3 }
      ctx.fillStyle = '#ff8a70'
      rr2(rankCloseRect.x, rankCloseRect.y, bw3, bh3, 21)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 17px sans-serif'
      ctx.fillText('关闭', W / 2, rankCloseRect.y + bh3 / 2)
    }

    // ----- 复活弹窗（失败救场广告位） -----
    if (state === 'revive' && !adState) {
      ctx.fillStyle = 'rgba(80,55,30,0.55)'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.84, 320); const h = 236
      const x = (W - w) / 2; const y = (H - h) / 2
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 26px sans-serif'
      ctx.fillText('小桶装满了！', W / 2, y + 48)
      ctx.fillStyle = '#a08a70'
      ctx.font = '14px sans-serif'
      ctx.fillText(deps.showAd ? '看个广告，帮你移出 3 只继续捞' : '帮你移出 3 只，继续捞！', W / 2, y + 82)
      const bw = w - 60; const bh = 50
      reviveRect = { x: (W - bw) / 2, y: y + 108, w: bw, h: bh }
      ctx.fillStyle = '#7cb85c'
      rr2(reviveRect.x, reviveRect.y, bw, bh, 25)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 19px sans-serif'
      iconText(deps.showAd ? 'tv' : 'gift', deps.showAd ? '看广告复活' : '免费复活', W / 2, reviveRect.y + bh / 2 + 1, 24, 7)
      giveupRect = { x: (W - 120) / 2, y: y + h - 54, w: 120, h: 34 }
      ctx.fillStyle = '#b8a894'
      ctx.font = '15px sans-serif'
      ctx.fillText('放弃本局', W / 2, giveupRect.y + 17)
    }

    // ----- 结算 -----
    if (state === 'win' || state === 'lose') {
      const age = Math.max(0, time - winShownAt)
      ctx.fillStyle = 'rgba(80,55,30,' + (0.5 * Math.min(1, age / 0.3)) + ')'
      ctx.fillRect(0, 0, W, H)
      const w = Math.min(W * 0.8, 300); const h = state === 'win' ? 288 : 200
      const x = (W - w) / 2; const y = (H - h) / 2
      // 面板弹入（0.6→1 回弹；按钮热区不缩放，0.4 秒后视觉与热区完全一致）
      const scl = 0.6 + 0.4 * easeOutBack(Math.min(1, age / 0.4))
      ctx.save()
      ctx.translate(W / 2, H / 2)
      ctx.scale(scl, scl)
      ctx.translate(-W / 2, -H / 2)
      ctx.save()
      ctx.shadowColor = 'rgba(0,0,0,0.4)'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#fffaf0'
      rr2(x, y, w, h, 20)
      ctx.fill()
      ctx.restore()
      ctx.fillStyle = '#7a5636'
      ctx.font = 'bold 26px sans-serif'
      ctx.fillText(state === 'win' ? '第 ' + level + ' 关通关！' : '差一点点…', W / 2, y + 44)
      if (state === 'win') {
        // 三星逐颗砸落
        for (let i = 0; i < 3; i++) {
          const cx3 = W / 2 + (i - 1) * 34
          ctx.font = '26px sans-serif'
          if (i >= winStars) {
            ctx.fillStyle = 'rgba(160,138,112,0.3)'
            ctx.fillText('★', cx3, y + 78)
            continue
          }
          const t0 = 0.45 + i * 0.28
          if (age < t0) continue
          const st = Math.min(1, (age - t0) / 0.22)
          ctx.save()
          ctx.translate(cx3, y + 78)
          ctx.scale(1.9 - 0.9 * easeOutBack(st), 1.9 - 0.9 * easeOutBack(st))
          ctx.globalAlpha = 0.35 + 0.65 * st
          ctx.fillStyle = '#f0b429'
          ctx.fillText('★', 0, 0)
          ctx.restore()
          ctx.globalAlpha = 1
          // 落定冲击环
          const landAge = age - t0 - 0.22
          if (landAge >= 0 && landAge < 0.3) {
            const rk = landAge / 0.3
            ctx.strokeStyle = 'rgba(240,180,41,' + (0.8 * (1 - rk)) + ')'
            ctx.lineWidth = 2.5
            ctx.beginPath(); ctx.arc(cx3, y + 78, 15 + rk * 22, 0, Math.PI * 2); ctx.stroke()
          }
        }
        // 星星落定的音效/震动（每颗一次）
        const landed = Math.max(0, Math.min(winStars, Math.floor((age - 0.67) / 0.28) + 1))
        if (landed > starFxN) {
          starFxN = landed
          sfx('click')
          if (deps.vibrate) deps.vibrate('light')
        }
        ctx.fillStyle = '#a08a70'
        ctx.font = '13px sans-serif'
        ctx.fillText('用时 ' + winTime + ' 秒 · 最高 ' + Math.max(1, maxCombo) + ' 连消', W / 2, y + 104)
        // 贝壳计数滚动
        const cntK = Math.min(1, Math.max(0, (age - 0.9) / 0.7))
        const shown = Math.round(winEarn * cntK)
        ctx.fillStyle = '#c98a2e'
        ctx.font = 'bold 18px sans-serif'
        iconText('shell', '+' + shown + (winDoubled ? ' ×2' : ''), W / 2, y + 128, 22, 5)
        // 贝壳飞入
        ctx.font = '15px sans-serif'
        coinFlies.forEach(cf => {
          const k2 = (age - cf.d) / 0.55
          if (k2 < 0 || k2 > 1) return
          const u = 1 - k2
          const bx = u * u * cf.x0 + 2 * u * k2 * cf.cx + k2 * k2 * cf.x1
          const by = u * u * cf.y0 + 2 * u * k2 * cf.cy + k2 * k2 * cf.y1
          ctx.globalAlpha = k2 > 0.85 ? (1 - k2) / 0.15 : 1
          ctx.drawImage(uiIcons.shell, bx - 9, by - 9, 18, 18)
        })
        ctx.globalAlpha = 1
        if (!winDoubled) {
          const dw = w - 76; const dh = 40
          doubleRect = { x: (W - dw) / 2, y: y + 146, w: dw, h: dh }
          ctx.fillStyle = '#7cb85c'
          rr2(doubleRect.x, doubleRect.y, dw, dh, 20)
          ctx.fill()
          ctx.fillStyle = '#ffffff'
          ctx.font = 'bold 16px sans-serif'
          iconText(deps.showAd ? 'tv' : 'gift', deps.showAd ? '看广告双倍领取' : '双倍领取', W / 2, doubleRect.y + dh / 2 + 1, 22, 7)
        } else {
          doubleRect = null
          ctx.fillStyle = '#7cb85c'
          ctx.font = 'bold 15px sans-serif'
          ctx.fillText('已翻倍入账 ✓', W / 2, y + 164)
        }
      }
      const bw = 150; const bh = 48
      restartRect = { x: (W - bw) / 2, y: y + h - 72, w: bw, h: bh }
      ctx.fillStyle = '#ff8a70'
      rr2(restartRect.x, restartRect.y, bw, bh, 24)
      ctx.fill()
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 20px sans-serif'
      ctx.fillText(state === 'win' ? '下一关 ▶' : '再来一缸', W / 2, restartRect.y + bh / 2)
      if (state === 'win') {
        winShareRect = { x: (W - 140) / 2, y: y + h - 20, w: 140, h: 30 }
        ctx.fillStyle = '#5f92c8'
        ctx.font = 'bold 14px sans-serif'
        iconText('share', '炫耀战绩', W / 2, winShareRect.y + 15, 18, 5)
      }
      ctx.restore()   // 结束面板弹入缩放（Banner 占位不参与缩放）
      // Banner 广告位（微信原生展示；预览画占位框）
      if (!deps.banner) {
        const bnW = Math.min(W - 40, 320); const bnH = 54
        ctx.strokeStyle = 'rgba(160,138,112,0.6)'
        ctx.lineWidth = 1.5
        ctx.setLineDash([6, 5])
        rr2((W - bnW) / 2, H - bnH - 12, bnW, bnH, 8)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = 'rgba(160,138,112,0.7)'
        ctx.font = '12px sans-serif'
        ctx.fillText('Banner 广告位（正式版由微信展示）', W / 2, H - bnH / 2 - 12)
      }
    }

    // ----- 体力不足面板（可叠加在结算之上） -----
    if (energyOpen && !adState) drawEnergyPanel()

    // ----- 模拟激励视频弹窗（最上层） -----
    if (adState) drawAdModal()

    // 胜利彩带（最顶层）
    confetti.forEach(cf => {
      ctx.save()
      ctx.translate(cf.x, cf.y)
      ctx.rotate(cf.rot)
      ctx.globalAlpha = Math.max(0, 1 - cf.t / 2.6)
      ctx.fillStyle = cf.c
      ctx.fillRect(-5, -3, 10, 6)
      ctx.restore()
    })
  }

  // ---------- 体力不足面板 ----------
  function drawEnergyPanel () {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(80,55,30,0.55)'
    ctx.fillRect(0, 0, W, H)
    const w = Math.min(W * 0.84, 320); const h = 312
    const x = (W - w) / 2; const y = (H - h) / 2
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = 20
    ctx.fillStyle = '#fffaf0'
    rr2(x, y, w, h, 20)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#7a5636'
    ctx.font = 'bold 24px sans-serif'
    iconText('energy', '体力不足', W / 2, y + 44, 28, 6)
    // 体力点
    for (let i = 0; i < EN_MAX; i++) {
      const dx = W / 2 + (i - (EN_MAX - 1) / 2) * 30
      ctx.globalAlpha = i < energyN ? 1 : 0.22
      ctx.drawImage(uiIcons.energy, dx - 11, y + 80 - 11, 22, 22)
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = '#a08a70'
    ctx.font = '13px sans-serif'
    ctx.fillText('体力每 20 分钟恢复 1 点', W / 2, y + 110)
    const eta = energyEta()
    if (eta) ctx.fillText('下一点恢复：' + eta, W / 2, y + 130)
    const bw = w - 60; const bh = 50
    energyAdRect = { x: (W - bw) / 2, y: y + 150, w: bw, h: bh }
    ctx.save()
    ctx.shadowColor = 'rgba(124,184,92,0.5)'
    ctx.shadowBlur = 10
    ctx.fillStyle = '#7cb85c'
    rr2(energyAdRect.x, energyAdRect.y, bw, bh, 25)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 19px sans-serif'
    iconText(deps.showAd ? 'tv' : 'gift', deps.showAd ? '看广告 +2 体力' : '领取 +2 体力', W / 2, energyAdRect.y + bh / 2 + 1, 24, 7)
    // 贝壳换体力
    const canBuy = coins >= EN_PRICE
    const bh2 = 40
    energyBuyRect = { x: (W - bw) / 2, y: y + 212, w: bw, h: bh2 }
    ctx.fillStyle = canBuy ? 'rgba(255,250,240,0.95)' : 'rgba(200,192,178,0.5)'
    rr2(energyBuyRect.x, energyBuyRect.y, bw, bh2, 20)
    ctx.fill()
    ctx.strokeStyle = canBuy ? '#e8b070' : '#a89a86'
    ctx.lineWidth = 2
    rr2(energyBuyRect.x, energyBuyRect.y, bw, bh2, 20)
    ctx.stroke()
    ctx.fillStyle = canBuy ? '#7a5636' : '#8a8478'
    ctx.font = 'bold 15px sans-serif'
    iconText('shell', EN_PRICE + ' 换 1 点体力（现有 ' + coins + '）', W / 2, energyBuyRect.y + bh2 / 2 + 1, 20, 5)
    energyCloseRect = { x: (W - 120) / 2, y: y + h - 48, w: 120, h: 34 }
    ctx.fillStyle = '#b8a894'
    ctx.font = '15px sans-serif'
    ctx.fillText('先休息一下', W / 2, energyCloseRect.y + 17)
  }

  // ---------- 捞鱼图鉴 ----------
  function drawDexPanel () {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(80,55,30,0.55)'
    ctx.fillRect(0, 0, W, H)
    const cols = CREATURES.length > 16 ? 5 : 4
    const w = Math.min(W * 0.92, 344)
    const cell = (w - 36) / cols
    const rows = Math.ceil(CREATURES.length / cols)
    const h = 104 + rows * (cell + 20) + 26
    const x = (W - w) / 2; const y = (H - h) / 2
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.4)'
    ctx.shadowBlur = 20
    ctx.fillStyle = '#fffaf0'
    rr2(x, y, w, h, 20)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#7a5636'
    ctx.font = 'bold 22px sans-serif'
    iconText('book', '捞鱼图鉴 ' + dexCount() + '/' + CREATURES.length, W / 2, y + 40, 26, 7)
    ctx.fillStyle = '#a08a70'
    ctx.font = '12.5px sans-serif'
    ctx.fillText('捞到过的小家伙会点亮', W / 2, y + 68)
    const gy = y + 92
    CREATURES.forEach((def, i) => {
      const cx2 = x + 18 + (i % cols) * cell + cell / 2
      const cy2 = gy + Math.floor(i / cols) * (cell + 20) + cell / 2
      if (dex & (1 << i)) {
        const sc = cell * 0.86
        ctx.drawImage(icons[i], cx2 - sc / 2, cy2 - sc / 2, sc, sc)
        ctx.fillStyle = '#7a5636'
        ctx.font = '10.5px sans-serif'
        ctx.fillText(def.name, cx2, cy2 + cell / 2 + 8)
      } else {
        ctx.fillStyle = 'rgba(165,150,125,0.28)'
        ctx.beginPath(); ctx.arc(cx2, cy2, cell * 0.37, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = 'rgba(125,110,90,0.75)'
        ctx.font = 'bold 19px sans-serif'
        ctx.fillText('?', cx2, cy2 + 1)
        ctx.fillStyle = 'rgba(160,138,112,0.65)'
        ctx.font = '10.5px sans-serif'
        ctx.fillText('？？？', cx2, cy2 + cell / 2 + 8)
      }
    })
    ctx.fillStyle = '#b8a894'
    ctx.font = '13px sans-serif'
    ctx.fillText('点任意处关闭', W / 2, y + h - 22)
  }

  // ---------- 模拟激励视频弹窗 ----------
  function drawAdModal () {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = 'rgba(30,25,20,0.72)'
    ctx.fillRect(0, 0, W, H)
    const w = Math.min(W * 0.82, 310); const h = 200
    const x = (W - w) / 2; const y = (H - h) / 2
    ctx.fillStyle = '#fffaf0'
    rr2(x, y, w, h, 18)
    ctx.fill()
    ctx.fillStyle = '#7a5636'
    ctx.font = 'bold 20px sans-serif'
    iconText('gift', '奖励准备中…', W / 2, y + 44, 26, 6)
    ctx.fillStyle = '#a08a70'
    ctx.font = '13px sans-serif'
    ctx.fillText('小鱼们正在打包你的奖励', W / 2, y + 74)
    const bob2 = Math.sin(time * 5) * 4
    ctx.drawImage(frames[3][1], W / 2 - 44 + bob2, y + 84, 30, 30)
    ctx.drawImage(uiIcons.gift, W / 2 + 16 - bob2, y + 84 - bob2 / 2, 28, 28)
    const bw = w - 60
    ctx.fillStyle = '#f0e0c8'
    rr2(x + 30, y + 124, bw, 14, 7)
    ctx.fill()
    ctx.fillStyle = '#7cb85c'
    rr2(x + 30, y + 124, bw * Math.min(1, adState.t / 3), 14, 7)
    ctx.fill()
    ctx.fillStyle = '#a08a70'
    ctx.font = '12px sans-serif'
    ctx.fillText('还差 ' + Math.max(0, Math.ceil(3 - adState.t)) + ' 秒', W / 2, y + 162)
  }

  // ---------- 主循环 ----------
  let last = -1
  let enChk = 0
  function frame (now) {
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
    last = now
    if (now - enChk > 1000) { enChk = now; if (energyN < EN_MAX) loadEnergy() }
    if (state === 'playing' && !adState && !rankOpen && !dailyOpen) playT += dt
    bubs.forEach(b => { b.t += dt })
    bubs = bubs.filter(b => b.t < 1)
    // 浮字提示在任何状态下都正常漂浮淡出（结算/复活界面上也不冻结）
    floats.forEach(ft => { ft.t += dt; ft.y -= 26 * dt })
    floats = floats.filter(ft => ft.t < 1.2)
    // 主题动效
    if (theme.fx === 'petals') {
      if (fxParts.length < 14 && Math.random() < dt * 3) {
        fxParts.push({ x: Math.random() * W, y: -10, vy: 26 + Math.random() * 30, ph: Math.random() * 6, rot: Math.random() * 6 })
      }
      fxParts.forEach(p => {
        p.y += p.vy * dt
        p.x += Math.sin(time * 1.5 + p.ph) * 20 * dt
        p.rot += dt * 1.2
      })
      fxParts = fxParts.filter(p => p.y < H + 12)
    } else if (theme.fx === 'fireworks') {
      if (Math.random() < dt * 0.55) {
        const cx2 = 40 + Math.random() * (W - 80)
        const cy2 = 30 + Math.random() * Math.max(40, CY - R - 70)
        const col = Math.random() < 0.5 ? 'rgba(255,210,110,%a)' : 'rgba(255,130,100,%a)'
        for (let i = 0; i < 14; i++) {
          const a2 = (i / 14) * Math.PI * 2
          const sp = 55 + Math.random() * 55
          fxParts.push({ x: cx2, y: cy2, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, t: 0, c: col })
        }
      }
      fxParts.forEach(p => {
        p.t += dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.vy += 55 * dt
      })
      fxParts = fxParts.filter(p => p.t < 1.1)
    }
    if (adState) {
      adState.t += dt
      if (adState.t >= 3) {
        applyTool(adState.tool)
        adState = null
      }
    }
    // 黄金锦鲤登场（每关一次）
    if (!koiSeen && state === 'playing') {
      const kf = fish.find(f => CREATURES[f.kind].rare && f.state !== 'gone')
      if (kf) {
        koiSeen = true
        koiFx = { t: 0, f: kf }
        track('koi_show', { level })
        sfx('match')
      }
    }
    if (koiFx) {
      koiFx.t += dt
      if (koiFx.t > 2.4) koiFx = null
    }
    if (state === 'playing') update(dt)
    else {
      time += dt
      ripples.forEach(r => { r.t += dt })
      ripples = ripples.filter(r => r.t < 1)
      if (state === 'title') titleDrift(dt)
      if (state === 'title' && Math.random() < dt * 1.2) {
        const a = Math.random() * Math.PI * 2
        const d = Math.random() * R * 0.8
        ripples.push({ x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, t: 0, big: false })
      }
      confetti.forEach(cf => {
        cf.t += dt
        cf.x += cf.vx * dt
        cf.y += cf.vy * dt
        cf.rot += cf.vr * dt
      })
      confetti = confetti.filter(cf => cf.t < 2.6)
    }
    render()
  }

  applyTheme(level)
  // 标题页门面：几只小鱼慢慢游
  for (let i = 0; i < 6; i++) {
    const k = [0, 3, 5, 6, 10, 14][i % 6] % CREATURES.length
    const f = makeFish(k, false)
    f.surf = true
    f.k = 1
    fish.push(f)
  }
  function titleDrift (dt) {
    for (const f of fish) {
      const def = CREATURES[f.kind]
      f.a += (Math.random() - 0.5) * def.spin * 1.2 * dt
      const dc = Math.hypot(f.x - CX, f.y - CY)
      if (dc > R - def.r - 14) {
        const ta = Math.atan2(CY - f.y, CX - f.x)
        let da = ta - f.a
        while (da > Math.PI) da -= Math.PI * 2
        while (da < -Math.PI) da += Math.PI * 2
        f.a += da * Math.min(1, dt * 3)
      }
      f.x += Math.cos(f.a) * def.speed * 0.8 * dt
      f.y += Math.sin(f.a) * def.speed * 0.8 * dt
      f.t += dt
    }
  }
  return {
    frame,
    onTap,
    // 统一静音通道（浏览器页面按钮与游戏内图标共用同一状态）
    toggleMuted () {
      muted = !muted
      storage.set('mute', muted ? 1 : 0)
      if (deps.setMute) deps.setMute(muted)
      return muted
    },
    isMuted: () => muted,
    debugFill () { for (let k = 0; k < SLOT_COUNT; k++) addToSlots(k) },
    debugWin () { queue = []; fish = []; slots = []; checkWin() },
    debugStart () { if (state === 'title') startGame() }
  }
}
