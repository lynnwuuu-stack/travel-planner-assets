// =============================================================
// 咕嘟火锅（暂定名）— 3D 物理抓取三消 核心
// 不规则食材（复合刚体）堆在锅里，点一样捞进托盘，三个相同消除
// 平台无关：由入口注入 THREE / CANNON / canvas / 音频钩子
// =============================================================
import { KINDS, drawKawaiiFace } from './items.js'

export function createGame (deps) {
  const { THREE, CANNON, canvas, W, H, DPR, makeCanvas, play, startBgm } = deps
  // 真实 3D 模型覆盖表：{ 食材key: THREE.Group }，存在则替代代码拼的外观
  const modelOverrides = deps.modelOverrides || {}

  const TITLE = '咕嘟火锅'
  const USE_KINDS = 6          // 本局食材种类
  const PER_KIND = 9           // 每种 9 个
  const MATCH = 3
  const SLOT_COUNT = 7
  const POT_R = 2.95           // 锅内半径

  // ---------- 渲染器 ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(DPR)
  renderer.setSize(W, H, false)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#ffe9e0')

  const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 100)
  camera.position.set(0, 11.8, 8.8)
  camera.lookAt(0, 0, 0.3)

  scene.add(new THREE.HemisphereLight(0xfff7ec, 0xffd9c9, 1.05))
  const sun = new THREE.DirectionalLight(0xffffff, 0.8)
  sun.position.set(5, 12, 6)
  scene.add(sun)

  // ---------- 桌面 + 锅 ----------
  const tableTex = (() => {
    const c = makeCanvas(256, 256)
    const g = c.getContext('2d')
    g.fillStyle = '#ffeadf'
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = 'rgba(255,255,255,0.55)'
    for (let i = 0; i < 12; i++) {
      g.beginPath()
      g.arc((i * 71) % 256, (i * 113) % 256, 8 + (i * 17) % 12, 0, Math.PI * 2)
      g.fill()
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(6, 6)
    return t
  })()
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({ map: tableTex })
  )
  table.rotation.x = -Math.PI / 2
  table.position.y = -0.6
  scene.add(table)

  // 隔热垫（大圆盘）
  const plate = new THREE.Mesh(
    new THREE.CircleGeometry(POT_R + 1.2, 40),
    new THREE.MeshBasicMaterial({ color: '#f5d9a8' })
  )
  plate.rotation.x = -Math.PI / 2
  plate.position.y = -0.58
  scene.add(plate)

  // 锅壁（奶白珐琅，上宽下窄）
  const potWall = new THREE.Mesh(
    new THREE.CylinderGeometry(POT_R + 0.28, POT_R + 0.05, 2.0, 36, 1, true),
    new THREE.MeshLambertMaterial({ color: '#fff4e8', side: THREE.DoubleSide })
  )
  potWall.position.y = 0.4
  scene.add(potWall)
  // 锅沿（番茄红圈）
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(POT_R + 0.28, 0.13, 10, 40),
    new THREE.MeshLambertMaterial({ color: '#ff8a70' })
  )
  rim.rotation.x = Math.PI / 2
  rim.position.y = 1.4
  scene.add(rim)
  // 锅底
  const potFloor = new THREE.Mesh(
    new THREE.CircleGeometry(POT_R + 0.05, 36),
    new THREE.MeshBasicMaterial({ color: '#ffd9c4' })
  )
  potFloor.rotation.x = -Math.PI / 2
  potFloor.position.y = -0.55
  scene.add(potFloor)
  // 汤面（半透明番茄浓汤）
  const broth = new THREE.Mesh(
    new THREE.CircleGeometry(POT_R + 0.02, 36),
    new THREE.MeshBasicMaterial({ color: '#ff9a80', transparent: true, opacity: 0.4, depthWrite: false })
  )
  broth.rotation.x = -Math.PI / 2
  broth.position.y = 0.35
  broth.renderOrder = 2
  scene.add(broth)

  // 汤面泡泡（气氛）
  const bubbleTex = (() => {
    const c = makeCanvas(64, 64)
    const g = c.getContext('2d')
    const gr = g.createRadialGradient(32, 32, 4, 32, 32, 30)
    gr.addColorStop(0, 'rgba(255,255,255,0.9)')
    gr.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  })()
  const bubbles = []
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true, depthWrite: false }))
    s.raycast = function () {}
    const a = (i / 10) * Math.PI * 2
    s.userData = { a, r: 0.5 + (i % 5) * 0.45, t: i / 10 }
    scene.add(s)
    bubbles.push(s)
  }

  // ---------- 物理 ----------
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) })
  world.allowSleep = true
  const phyMat = new CANNON.Material('m')
  world.addContactMaterial(new CANNON.ContactMaterial(phyMat, phyMat, { friction: 0.4, restitution: 0.05 }))

  // 锅底
  const floorBody = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), material: phyMat })
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  floorBody.position.y = -0.55
  world.addBody(floorBody)
  // 圆形锅壁（16 段盒体围一圈，够高防溢出）
  const SEGS = 16
  for (let i = 0; i < SEGS; i++) {
    const a = (i / SEGS) * Math.PI * 2
    const segLen = 2 * Math.PI * POT_R / SEGS + 0.25
    const b = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(segLen / 2, 4, 0.18)),
      material: phyMat
    })
    b.position.set(Math.sin(a) * (POT_R + 0.18), 3, Math.cos(a) * (POT_R + 0.18))
    b.quaternion.setFromEuler(0, a, 0)
    world.addBody(b)
  }

  // ---------- 贴图 ----------
  // 通用小脸（3D 食材身上的贴纸）
  const faceTex = (() => {
    const S = 192
    const c = makeCanvas(S, S)
    drawKawaiiFace(c.getContext('2d'), S / 2, S / 2, S * 0.42)
    return new THREE.CanvasTexture(c)
  })()
  const faceMat = new THREE.SpriteMaterial({ map: faceTex, transparent: true })
  // 托盘图标（食材圆底 + 图案）
  const slotTex = KINDS.map(def => {
    const S = 256
    const c = makeCanvas(S, S)
    const g = c.getContext('2d')
    g.fillStyle = def.tint
    g.beginPath()
    g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2)
    g.fill()
    g.lineWidth = 8
    g.strokeStyle = def.line
    g.stroke()
    def.icon(g, S)
    return new THREE.CanvasTexture(c)
  })
  const slotMats = slotTex.map(t => new THREE.SpriteMaterial({ map: t, transparent: true }))

  // ---------- HUD ----------
  const hudScene = new THREE.Scene()
  const hudCam = new THREE.OrthographicCamera(0, W, H, 0, -50, 50)
  const toHud = sy => H - sy

  const slotSize = Math.min((W * 0.92) / SLOT_COUNT, 58)
  const trayW = slotSize * SLOT_COUNT
  const trayX = (W - trayW) / 2
  const trayY = H - slotSize - 20

  function hudPlane (w, h, draw, z) {
    const c = makeCanvas(Math.ceil(w * 2), Math.ceil(h * 2))
    const g = c.getContext('2d')
    g.scale(2, 2)
    draw(g)
    const t = new THREE.CanvasTexture(c)
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: t, transparent: true })
    )
    m.position.z = z || 0
    hudScene.add(m)
    return { mesh: m, tex: t, canvas: c }
  }
  function rr (g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }

  const tray = hudPlane(trayW + 24, slotSize + 24, g => {
    g.fillStyle = 'rgba(255,255,255,0.95)'
    rr(g, 0, 0, trayW + 24, slotSize + 24, 16)
    g.fill()
    g.strokeStyle = '#f0cfae'
    g.lineWidth = 3
    rr(g, 1.5, 1.5, trayW + 21, slotSize + 21, 15)
    g.stroke()
    g.fillStyle = '#fdf0e0'
    for (let i = 0; i < SLOT_COUNT; i++) {
      rr(g, 12 + i * slotSize + 2, 12 + 2, slotSize - 4, slotSize - 4, 9)
      g.fill()
    }
  }, 0)
  tray.mesh.position.set(W / 2, toHud(trayY + slotSize / 2), 0)

  const header = hudPlane(W, 70, g => {}, 0)
  header.mesh.position.set(W / 2, toHud(46), 0)
  let headerCount = -1
  function redrawHeader (count) {
    if (count === headerCount) return
    headerCount = count
    const g = header.canvas.getContext('2d')
    g.setTransform(2, 0, 0, 2, 0, 0)
    g.clearRect(0, 0, W, 70)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#8a5c4a'
    g.font = 'bold 24px sans-serif'
    g.fillText(TITLE, W / 2, 22)
    g.fillStyle = '#b08a76'
    g.font = '13px sans-serif'
    g.fillText('锅里还剩 ' + count + ' 样好料', W / 2, 52)
    header.tex.needsUpdate = true
  }

  // 「搅一搅」按钮
  const stirW = 86, stirH = 36
  const stirRect = { x: W - stirW - 14, y: 84, w: stirW, h: stirH }
  const stirBtn = hudPlane(stirW, stirH, g => {
    g.fillStyle = '#ffffff'
    rr(g, 0, 0, stirW, stirH, stirH / 2)
    g.fill()
    g.strokeStyle = '#f0cfae'
    g.lineWidth = 2.5
    rr(g, 1.5, 1.5, stirW - 3, stirH - 3, (stirH - 3) / 2)
    g.stroke()
    g.fillStyle = '#8a5c4a'
    g.font = 'bold 15px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('🥢 搅一搅', stirW / 2, stirH / 2 + 1)
  }, 1)
  stirBtn.mesh.position.set(stirRect.x + stirW / 2, toHud(stirRect.y + stirH / 2), 1)

  let overlay = null
  let restartRect = null
  function showOverlay (win) {
    const w = Math.min(W * 0.8, 300), h = 190
    overlay = hudPlane(W, H, g => {
      g.fillStyle = 'rgba(90,60,50,0.5)'
      g.fillRect(0, 0, W, H)
      const x = (W - w) / 2, y = (H - h) / 2
      g.fillStyle = '#fffdf8'
      rr(g, x, y, w, h, 20)
      g.fill()
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#8a5c4a'
      g.font = 'bold 26px sans-serif'
      g.fillText(win ? '开饭啦！🎉' : '捞不动了…', W / 2, y + 58)
      const bw = 150, bh = 48
      restartRect = { x: (W - bw) / 2, y: y + h - 76, w: bw, h: bh }
      g.fillStyle = '#ff8a70'
      rr(g, restartRect.x, restartRect.y, bw, bh, 24)
      g.fill()
      g.fillStyle = '#ffffff'
      g.font = 'bold 20px sans-serif'
      g.fillText('再来一锅', W / 2, restartRect.y + bh / 2)
    }, 5)
    overlay.mesh.position.set(W / 2, toHud(H / 2), 5)
  }
  function hideOverlay () {
    if (overlay) { hudScene.remove(overlay.mesh); overlay = null; restartRect = null }
  }

  // ---------- 食材 ----------
  let items = []   // { group, sprite, body, kind, state:'pile'|'fly'|'gone', t, from, to }
  let slots = []   // { kind, sprite, x, state, t }
  let state = 'playing'

  function spawnItems () {
    const pool = []
    for (let k = 0; k < USE_KINDS; k++) for (let i = 0; i < PER_KIND; i++) pool.push(k)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    pool.forEach((kind, i) => {
      const def = KINDS[kind]
      const override = modelOverrides[def.key]
      const group = override ? override.clone(true) : def.buildVisual(THREE)
      group.userData.isItem = true
      scene.add(group)

      // 真模型自带五官，不再贴卡通脸
      let sprite = null
      if (!override) {
        sprite = new THREE.Sprite(faceMat)
        sprite.raycast = function () {}
        scene.add(sprite)
      }

      const body = new CANNON.Body({
        mass: def.mass,
        material: phyMat,
        allowSleep: true,
        sleepSpeedLimit: 0.3,
        sleepTimeLimit: 0.8
      })
      def.shapes(CANNON).forEach(s => {
        body.addShape(s.shape, new CANNON.Vec3(s.offset[0], s.offset[1], s.offset[2]))
      })
      const ra = Math.random() * Math.PI * 2
      const rd = Math.random() * (POT_R - 1.2)
      body.position.set(Math.sin(ra) * rd, 1.5 + (i % 9) * 1.1 + Math.random() * 0.5, Math.cos(ra) * rd)
      body.quaternion.setFromEuler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3)
      world.addBody(body)

      items.push({ group, sprite, body, kind, state: 'pile', t: 0, from: null, to: null })
    })
  }

  function resetGame () {
    items.forEach(it => {
      scene.remove(it.group)
      if (it.sprite) scene.remove(it.sprite)
      if (it.body) world.removeBody(it.body)
    })
    slots.forEach(s => hudScene.remove(s.sprite))
    items = []
    slots = []
    state = 'playing'
    hideOverlay()
    spawnItems()
  }

  // ---------- 交互 ----------
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  function worldFromScreen (sx, sy, dist) {
    const v = new THREE.Vector3((sx / W) * 2 - 1, -(sy / H) * 2 + 1, 0.5)
    v.unproject(camera)
    const dir = v.sub(camera.position).normalize()
    return camera.position.clone().addScaledVector(dir, dist)
  }
  const slotCenterX = i => trayX + i * slotSize + slotSize / 2
  const slotCenterY = trayY + slotSize / 2
  const inRect = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h

  const flyingCount = () => items.filter(it => it.state === 'fly').length

  function stir () {
    play('click')
    items.forEach(it => {
      if (it.state !== 'pile' || !it.body) return
      it.body.wakeUp()
      it.body.applyImpulse(new CANNON.Vec3(
        (Math.random() - 0.5) * 5,
        3 + Math.random() * 3.5,
        (Math.random() - 0.5) * 5
      ))
      it.body.angularVelocity.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8)
    })
  }

  function onTap (sx, sy) {
    startBgm()
    if (state !== 'playing') {
      if (inRect(restartRect, sx, sy)) resetGame()
      return
    }
    if (inRect(stirRect, sx, sy)) { stir(); return }
    if (slots.length + flyingCount() >= SLOT_COUNT) return

    pointer.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const groups = items.filter(it => it.state === 'pile').map(it => it.group)
    const hits = raycaster.intersectObjects(groups, true)
    if (!hits.length) return
    let o = hits[0].object
    while (o && !o.userData.isItem) o = o.parent
    const item = items.find(it => it.group === o)
    if (!item) return

    world.removeBody(item.body)
    item.body = null
    items.forEach(it => { if (it.state === 'pile' && it.body) it.body.wakeUp() })

    const idx = slots.filter(s => s.state !== 'pop' && s.kind <= item.kind).length
    item.state = 'fly'
    item.t = 0
    item.from = item.group.position.clone()
    item.to = worldFromScreen(slotCenterX(Math.min(idx, SLOT_COUNT - 1)), slotCenterY, 9)
    play('click')
  }

  // ---------- 托盘 ----------
  function addToSlots (kind) {
    const sprite = new THREE.Sprite(slotMats[kind])
    sprite.position.set(0, 0, 1)
    hudScene.add(sprite)
    const entry = { kind, sprite, x: null, state: 'in', t: 0 }
    let idx = slots.findIndex(s => s.kind > kind)
    if (idx === -1) idx = slots.length
    slots.splice(idx, 0, entry)

    const same = slots.filter(s => s.kind === kind && s.state !== 'pop')
    if (same.length >= MATCH) {
      same.slice(0, MATCH).forEach(s => {
        s.state = 'pop'
        s.t = 0
        s.sprite.material = s.sprite.material.clone()
      })
      play('match')
    }
    const alive = slots.filter(s => s.state !== 'pop').length
    if (alive >= SLOT_COUNT && same.length < MATCH) {
      state = 'lose'
      play('lose')
      showOverlay(false)
    }
  }

  function checkWin () {
    if (state !== 'playing') return
    if (items.every(it => it.state === 'gone') && slots.length === 0) {
      state = 'win'
      play('win')
      showOverlay(true)
    }
  }

  // ---------- 主循环 ----------
  const camDir = new THREE.Vector3()
  let last = -1
  let bubbleT = 0

  function frame (now) {
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
    last = now

    if (state === 'playing') world.step(1 / 60, dt, 3)

    // 泡泡上浮
    bubbleT += dt
    bubbles.forEach((s, i) => {
      const k = (s.userData.t + bubbleT * 0.22 + i * 0.017) % 1
      const a = s.userData.a + bubbleT * 0.1
      s.position.set(Math.sin(a) * s.userData.r, 0.42 + k * 0.9, Math.cos(a) * s.userData.r)
      const sc = 0.1 + k * 0.22
      s.scale.set(sc, sc, 1)
      s.material.opacity = 0.65 * (1 - k)
    })

    for (const it of items) {
      if (it.state === 'pile' && it.body) {
        it.group.position.copy(it.body.position)
        it.group.quaternion.copy(it.body.quaternion)
      } else if (it.state === 'fly') {
        it.t += dt / 0.38
        const k = Math.min(1, it.t)
        const e = 1 - Math.pow(1 - k, 3)
        it.group.position.lerpVectors(it.from, it.to, e)
        const s = 1 - 0.5 * e
        it.group.scale.set(s, s, s)
        if (k >= 1) {
          it.state = 'gone'
          scene.remove(it.group)
          if (it.sprite) scene.remove(it.sprite)
          addToSlots(it.kind)
        }
      }
      if (it.sprite && (it.state === 'pile' || it.state === 'fly')) {
        const def = KINDS[it.kind]
        camDir.subVectors(camera.position, it.group.position).normalize()
        it.sprite.position.copy(it.group.position).addScaledVector(camDir, def.boundR * 1.02)
        const sc = def.faceScale * 1.3 * it.group.scale.x
        it.sprite.scale.set(sc, sc, 1)
      }
    }

    let popDone = false
    for (let i = slots.length - 1; i >= 0; i--) {
      const s = slots[i]
      const aliveBefore = slots.slice(0, i).filter(o => o.state !== 'pop').length
      const tx = slotCenterX(aliveBefore)
      if (s.x === null) s.x = tx
      s.x += (tx - s.x) * Math.min(1, dt * 14)
      s.sprite.position.set(s.x, toHud(slotCenterY), 1)

      if (s.state === 'in') {
        s.t += dt / 0.15
        const k = Math.min(1, s.t)
        const sc = slotSize * (0.4 + 0.6 * k)
        s.sprite.scale.set(sc, sc, 1)
        if (k >= 1) s.state = 'idle'
      } else if (s.state === 'idle') {
        s.sprite.scale.set(slotSize - 4, slotSize - 4, 1)
      } else if (s.state === 'pop') {
        s.t += dt / 0.2
        const k = Math.min(1, s.t)
        const sc = (slotSize - 4) * (1 + 0.5 * k)
        s.sprite.scale.set(sc, sc, 1)
        s.sprite.material.opacity = 1 - k
        if (k >= 1) {
          hudScene.remove(s.sprite)
          slots.splice(i, 1)
          popDone = true
        }
      }
    }
    if (popDone) checkWin()

    redrawHeader(items.filter(it => it.state !== 'gone').length + slots.filter(s => s.state !== 'pop').length)

    renderer.autoClear = true
    renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(hudScene, hudCam)
    renderer.autoClear = true
  }

  spawnItems()
  redrawHeader(USE_KINDS * PER_KIND)

  return { frame, onTap }
}
