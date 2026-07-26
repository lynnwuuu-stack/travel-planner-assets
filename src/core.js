// =============================================================
// 萌宠抓抓乐 — 3D 物理版三消（抓大鹅式玩法）核心
// 平台无关：由入口注入 THREE / CANNON / canvas / 音频钩子
// =============================================================
import { ANIMALS, drawFace } from './faces.js'

export function createGame (deps) {
  const { THREE, CANNON, canvas, W, H, DPR, makeCanvas, play, startBgm } = deps

  const KINDS = 6            // 本局使用的动物种类
  const PER_KIND = 9         // 每种 9 个（3 的倍数，保证可消完）
  const MATCH = 3
  const SLOT_COUNT = 7
  const R = 0.55             // 球半径（物理/渲染共用）
  const PEN = 6.6            // 围栏内边长

  // ---------- 渲染器 ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(DPR)
  renderer.setSize(W, H, false)

  // ---------- 主场景 ----------
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#ffe9ef')

  const camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 100)
  camera.position.set(0, 12.5, 9.5)
  camera.lookAt(0, 0, 0.6)

  scene.add(new THREE.HemisphereLight(0xfff7ec, 0xffd9e0, 1.0))
  const sun = new THREE.DirectionalLight(0xffffff, 0.85)
  sun.position.set(5, 12, 6)
  scene.add(sun)

  // 地面（奶油色 + 波点纹理）
  const groundTex = (() => {
    const c = makeCanvas(256, 256)
    const g = c.getContext('2d')
    g.fillStyle = '#ffeef4'
    g.fillRect(0, 0, 256, 256)
    g.fillStyle = 'rgba(255,255,255,0.6)'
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
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({ map: groundTex }) // 不受光照，保持马卡龙原色
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.01
  scene.add(ground)

  // 围栏（低矮可爱的奶茶色墙）
  const wallMat = new THREE.MeshLambertMaterial({ color: '#e8c39a' })
  const wallH = 1.15, wallT = 0.35
  const wallDefs = [
    [0, -PEN / 2 - wallT / 2, PEN + wallT * 2, wallT],
    [0, PEN / 2 + wallT / 2, PEN + wallT * 2, wallT],
    [-PEN / 2 - wallT / 2, 0, wallT, PEN],
    [PEN / 2 + wallT / 2, 0, wallT, PEN]
  ]
  wallDefs.forEach(([x, z, sx, sz]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, wallH, sz), wallMat)
    m.position.set(x, wallH / 2, z)
    scene.add(m)
  })
  // 围栏内地板（浅一点）
  const floorIn = new THREE.Mesh(
    new THREE.PlaneGeometry(PEN, PEN),
    new THREE.MeshBasicMaterial({ color: '#fff3e0' })
  )
  floorIn.rotation.x = -Math.PI / 2
  floorIn.position.y = 0.001
  scene.add(floorIn)

  // ---------- 物理世界 ----------
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18, 0) })
  world.allowSleep = true
  const phyMat = new CANNON.Material('m')
  world.addContactMaterial(new CANNON.ContactMaterial(phyMat, phyMat, { friction: 0.35, restitution: 0.08 }))

  // 地板 + 四面高墙（物理墙比可见墙高，防止弹飞）
  const floorBody = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), material: phyMat })
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(floorBody)
  wallDefs.forEach(([x, z, sx, sz]) => {
    const b = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(sx / 2, 4, sz / 2)),
      material: phyMat
    })
    b.position.set(x, 4, z)
    world.addBody(b)
  })

  // ---------- 贴图 ----------
  function faceTexture (kind, withTile) {
    const S = 256
    const c = makeCanvas(S, S)
    const g = c.getContext('2d')
    if (withTile) {
      g.fillStyle = ANIMALS[kind].tint
      g.beginPath()
      g.arc(S / 2, S / 2, S / 2 - 6, 0, Math.PI * 2)
      g.fill()
      g.lineWidth = 8
      g.strokeStyle = ANIMALS[kind].line
      g.stroke()
    }
    drawFace(g, kind, S)
    const t = new THREE.CanvasTexture(c)
    return t
  }
  const faceTex = [], slotTex = []
  for (let k = 0; k < 8; k++) {
    faceTex.push(faceTexture(k, false))
    slotTex.push(faceTexture(k, true))
  }

  // ---------- HUD（正交相机；y 轴向上，用 toHud() 把屏幕 y 转过去） ----------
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
  function roundRect (g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }

  // 托盘
  const tray = hudPlane(trayW + 24, slotSize + 24, g => {
    g.fillStyle = 'rgba(255,255,255,0.95)'
    roundRect(g, 0, 0, trayW + 24, slotSize + 24, 16)
    g.fill()
    g.strokeStyle = '#f0cfae'
    g.lineWidth = 3
    roundRect(g, 1.5, 1.5, trayW + 21, slotSize + 21, 15)
    g.stroke()
    g.fillStyle = '#fdf0e0'
    for (let i = 0; i < SLOT_COUNT; i++) {
      roundRect(g, 12 + i * slotSize + 2, 12 + 2, slotSize - 4, slotSize - 4, 9)
      g.fill()
    }
  }, 0)
  tray.mesh.position.set(W / 2, toHud(trayY + slotSize / 2), 0)

  // 顶部标题（数量变化时重绘）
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
    g.fillStyle = '#8a6d5c'
    g.font = 'bold 24px sans-serif'
    g.fillText('萌宠抓抓乐', W / 2, 22)
    g.fillStyle = '#a98b7a'
    g.font = '13px sans-serif'
    g.fillText('还剩 ' + count + ' 只小可爱', W / 2, 52)
    header.tex.needsUpdate = true
  }

  // 结算卡片（按需创建）
  let overlay = null
  let restartRect = null
  function showOverlay (win) {
    const w = Math.min(W * 0.8, 300), h = 190
    overlay = hudPlane(W, H, g => {
      g.fillStyle = 'rgba(90,70,60,0.5)'
      g.fillRect(0, 0, W, H)
      const x = (W - w) / 2, y = (H - h) / 2
      g.fillStyle = '#fffdf8'
      roundRect(g, x, y, w, h, 20)
      g.fill()
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#8a6d5c'
      g.font = 'bold 26px sans-serif'
      g.fillText(win ? '全部抓到啦！' : '托盘满了…', W / 2, y + 58)
      const bw = 150, bh = 48
      restartRect = { x: (W - bw) / 2, y: y + h - 76, w: bw, h: bh }
      g.fillStyle = '#ff9e9e'
      roundRect(g, restartRect.x, restartRect.y, bw, bh, 24)
      g.fill()
      g.fillStyle = '#ffffff'
      g.font = 'bold 20px sans-serif'
      g.fillText('再来一局', W / 2, restartRect.y + bh / 2)
    }, 5)
    overlay.mesh.position.set(W / 2, toHud(H / 2), 5)
  }
  function hideOverlay () {
    if (overlay) { hudScene.remove(overlay.mesh); overlay = null; restartRect = null }
  }

  // ---------- 球与槽位 ----------
  const ballGeo = new THREE.SphereGeometry(R, 22, 16)
  const ballMats = ANIMALS.map(a => new THREE.MeshLambertMaterial({ color: a.body }))
  const spriteMats = faceTex.map(t => new THREE.SpriteMaterial({ map: t, transparent: true }))
  const slotSpriteMats = slotTex.map(t => new THREE.SpriteMaterial({ map: t, transparent: true }))

  let balls = []    // { mesh, sprite, body, kind, state:'pile'|'fly', t, from, to }
  let slots = []    // { kind, sprite, x, state:'in'|'idle'|'pop', t }
  let state = 'playing'

  function spawnBalls () {
    const pool = []
    for (let k = 0; k < KINDS; k++) for (let i = 0; i < PER_KIND; i++) pool.push(k)
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    pool.forEach((kind, i) => {
      const mesh = new THREE.Mesh(ballGeo, ballMats[kind])
      const sprite = new THREE.Sprite(spriteMats[kind])
      sprite.scale.set(R * 2.3, R * 2.3, 1)
      sprite.raycast = function () {}   // 射线只打球体
      scene.add(mesh)
      scene.add(sprite)

      const body = new CANNON.Body({
        mass: 1,
        shape: new CANNON.Sphere(R),
        material: phyMat,
        allowSleep: true,
        sleepSpeedLimit: 0.25,
        sleepTimeLimit: 0.8
      })
      body.position.set(
        (Math.random() - 0.5) * (PEN - 2 * R - 0.4),
        2.5 + (i % 9) * 1.15 + Math.random() * 0.5,
        (Math.random() - 0.5) * (PEN - 2 * R - 0.4)
      )
      world.addBody(body)
      balls.push({ mesh, sprite, body, kind, state: 'pile', t: 0, from: null, to: null })
    })
  }

  function resetGame () {
    balls.forEach(b => {
      scene.remove(b.mesh)
      scene.remove(b.sprite)
      if (b.body) world.removeBody(b.body)
    })
    slots.forEach(s => hudScene.remove(s.sprite))
    balls = []
    slots = []
    state = 'playing'
    hideOverlay()
    spawnBalls()
  }

  // ---------- 拾取 ----------
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()

  function worldFromScreen (sx, sy, dist) {
    const v = new THREE.Vector3((sx / W) * 2 - 1, -(sy / H) * 2 + 1, 0.5)
    v.unproject(camera)
    const dir = v.sub(camera.position).normalize()
    return camera.position.clone().addScaledVector(dir, dist)
  }
  function slotCenterX (i) { return trayX + i * slotSize + slotSize / 2 }
  const slotCenterY = trayY + slotSize / 2

  function flyingCount () { return balls.filter(b => b.state === 'fly').length }

  function onTap (sx, sy) {
    startBgm()
    if (state !== 'playing') {
      if (restartRect && sx >= restartRect.x && sx <= restartRect.x + restartRect.w &&
          sy >= restartRect.y && sy <= restartRect.y + restartRect.h) resetGame()
      return
    }
    if (slots.length + flyingCount() >= SLOT_COUNT) return

    pointer.set((sx / W) * 2 - 1, -(sy / H) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const meshes = balls.filter(b => b.state === 'pile').map(b => b.mesh)
    const hits = raycaster.intersectObjects(meshes, false)
    if (!hits.length) return
    const ball = balls.find(b => b.mesh === hits[0].object)
    if (!ball) return

    // 从物理世界拿走并唤醒邻居（堆会自然塌落）
    world.removeBody(ball.body)
    ball.body = null
    balls.forEach(b => { if (b.state === 'pile' && b.body) b.body.wakeUp() })

    // 飞往它排序后应落的槽位
    const idx = slots.filter(s => s.state !== 'pop' && s.kind <= ball.kind).length
    ball.state = 'fly'
    ball.t = 0
    ball.from = ball.mesh.position.clone()
    ball.to = worldFromScreen(slotCenterX(Math.min(idx, SLOT_COUNT - 1)), slotCenterY, 9)
    play('click')
  }

  // ---------- 槽位逻辑 ----------
  function addToSlots (kind) {
    const sprite = new THREE.Sprite(slotSpriteMats[kind])
    sprite.position.set(0, 0, 1)
    hudScene.add(sprite)
    const entry = { kind, sprite, x: null, state: 'in', t: 0 }
    // 按花色插入
    let idx = slots.findIndex(s => s.kind > kind)
    if (idx === -1) idx = slots.length
    slots.splice(idx, 0, entry)

    // 三连检测
    const same = slots.filter(s => s.kind === kind && s.state !== 'pop')
    if (same.length >= MATCH) {
      same.slice(0, MATCH).forEach(s => {
        s.state = 'pop'
        s.t = 0
        s.sprite.material = s.sprite.material.clone() // 独立材质做淡出
      })
      play('match')
    }
    // 失败：无消除且占满
    const alive = slots.filter(s => s.state !== 'pop').length
    if (alive >= SLOT_COUNT && same.length < MATCH) {
      state = 'lose'
      play('lose')
      showOverlay(false)
    }
  }

  function checkWin () {
    if (state !== 'playing') return
    if (balls.every(b => b.state === 'gone') && slots.length === 0) {
      state = 'win'
      play('win')
      showOverlay(true)
    }
  }

  // ---------- 主循环 ----------
  const camDir = new THREE.Vector3()
  let last = -1

  function frame (now) {
    const dt = last < 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000)
    last = now

    if (state === 'playing') world.step(1 / 60, dt, 3)

    // 同步球体
    for (const b of balls) {
      if (b.state === 'pile' && b.body) {
        b.mesh.position.copy(b.body.position)
      } else if (b.state === 'fly') {
        b.t += dt / 0.38
        const k = Math.min(1, b.t)
        const e = 1 - Math.pow(1 - k, 3) // ease-out
        b.mesh.position.lerpVectors(b.from, b.to, e)
        const s = 1 - 0.55 * e
        b.mesh.scale.set(s, s, s)
        if (k >= 1) {
          b.state = 'gone'
          scene.remove(b.mesh)
          scene.remove(b.sprite)
          addToSlots(b.kind)
        }
      }
      // 脸贴纸贴在球面朝向镜头一侧
      if (b.state === 'pile' || b.state === 'fly') {
        camDir.subVectors(camera.position, b.mesh.position).normalize()
        b.sprite.position.copy(b.mesh.position).addScaledVector(camDir, R * 1.12)
        const sc = R * 2.3 * b.mesh.scale.x
        b.sprite.scale.set(sc, sc, 1)
      }
    }

    // 槽位动画（位置插值 + 入场 + 消除弹出）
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

    redrawHeader(balls.filter(b => b.state !== 'gone').length + slots.filter(s => s.state !== 'pop').length)

    renderer.autoClear = true
    renderer.render(scene, camera)
    renderer.autoClear = false
    renderer.clearDepth()
    renderer.render(hudScene, hudCam)
    renderer.autoClear = true
  }

  spawnBalls()
  redrawHeader(KINDS * PER_KIND)

  return { frame, onTap }
}
