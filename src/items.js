// =============================================================
// 「咕嘟火锅」主题：6 种不规则拟人化食材（全部原创，代码建模/绘制）
// 每种定义：3D 外观(buildVisual) + 物理形状(shapes) + 托盘图标(icon)
// =============================================================

// 通用日系小脸（食材拟人）：豆豆眼 + 腮红 + 小嘴
export function drawKawaiiFace (g, cx, cy, r, opt) {
  opt = opt || {}
  const dot = (x, y, rr) => { g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#4a3b32'
  dot(cx - r * 0.42, cy - r * 0.05, r * 0.11)
  dot(cx + r * 0.42, cy - r * 0.05, r * 0.11)
  g.fillStyle = '#ffffff'
  dot(cx - r * 0.45, cy - r * 0.09, r * 0.04)
  dot(cx + r * 0.39, cy - r * 0.09, r * 0.04)
  g.fillStyle = 'rgba(255,140,160,0.55)'
  dot(cx - r * 0.65, cy + r * 0.22, r * 0.17)
  dot(cx + r * 0.65, cy + r * 0.22, r * 0.17)
  g.strokeStyle = opt.mouthColor || '#b5806b'
  g.lineWidth = Math.max(1.2, r * 0.07)
  g.beginPath()
  g.arc(cx, cy + r * 0.2, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI)
  g.stroke()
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

// 共享材质缓存
function mat (THREE, def, color) {
  def._mats = def._mats || {}
  if (!def._mats[color]) def._mats[color] = new THREE.MeshLambertMaterial({ color })
  return def._mats[color]
}

export const KINDS = [
  // ---------- 🦐 大虾：弯曲三节身 + 扇尾 ----------
  {
    key: 'shrimp', name: '大虾', tint: '#ffe3d6', line: '#e0704f',
    boundR: 0.8, mass: 1.3, faceScale: 0.85,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const c = '#ff9e80', cd = '#f08560'
      const segs = [
        [-0.38, 0.0, 0.40], [0.02, 0.10, 0.34], [0.36, 0.26, 0.27]
      ]
      segs.forEach(([x, y, r], i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(THREE, this, i === 0 ? c : cd))
        m.position.set(x, y, 0)
        g.add(m)
      })
      // 扇尾（压扁的圆锥）
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 10), mat(THREE, this, '#f5b09a'))
      tail.position.set(0.62, 0.42, 0)
      tail.rotation.z = -2.1
      tail.scale.z = 0.4
      g.add(tail)
      return g
    },
    shapes (CANNON) {
      return [
        { shape: new CANNON.Sphere(0.37), offset: [-0.38, 0.0, 0] },
        { shape: new CANNON.Sphere(0.31), offset: [0.02, 0.10, 0] },
        { shape: new CANNON.Sphere(0.25), offset: [0.36, 0.26, 0] }
      ]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#ff9e80'
      g.strokeStyle = '#e0704f'
      g.lineWidth = 3 * u
      const seg = (x, y, r, fill) => {
        g.beginPath(); g.arc(x * u, y * u, r * u, 0, Math.PI * 2)
        g.fillStyle = fill; g.fill(); g.stroke()
      }
      seg(66, 38, 15, '#f08560')
      seg(52, 48, 18, '#f08560')
      g.fillStyle = '#f5b09a'
      g.beginPath()
      g.moveTo(76 * u, 26 * u); g.lineTo(92 * u, 18 * u); g.lineTo(88 * u, 38 * u)
      g.closePath(); g.fill(); g.stroke()
      seg(36, 56, 21, '#ff9e80')
      drawKawaiiFace(g, 36 * u, 56 * u, 16 * u)
    }
  },
  // ---------- 🌽 玉米段：粗圆柱（最大件） ----------
  {
    key: 'corn', name: '玉米', tint: '#fff3c4', line: '#e0a92e',
    boundR: 0.85, mass: 1.6, faceScale: 0.9,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 1.15, 14), mat(THREE, this, '#ffd94d'))
      body.rotation.z = Math.PI / 2
      g.add(body)
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.37, 14, 10), mat(THREE, this, '#ffe98a'))
      e1.position.x = 0.57
      e1.scale.x = 0.5
      g.add(e1)
      const e2 = e1.clone()
      e2.position.x = -0.57
      g.add(e2)
      return g
    },
    shapes (CANNON) {
      return [
        { shape: new CANNON.Sphere(0.37), offset: [-0.4, 0, 0] },
        { shape: new CANNON.Sphere(0.37), offset: [0, 0, 0] },
        { shape: new CANNON.Sphere(0.37), offset: [0.4, 0, 0] }
      ]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#ffd94d'
      g.strokeStyle = '#e0a92e'
      g.lineWidth = 3 * u
      roundRect(g, 26 * u, 18 * u, 48 * u, 64 * u, 22 * u)
      g.fill(); g.stroke()
      // 玉米粒格纹
      g.strokeStyle = 'rgba(224,169,46,0.45)'
      g.lineWidth = 1.5 * u
      for (let i = 1; i < 4; i++) {
        g.beginPath(); g.moveTo((26 + i * 12) * u, 20 * u); g.lineTo((26 + i * 12) * u, 80 * u); g.stroke()
      }
      for (let i = 1; i < 4; i++) {
        g.beginPath(); g.moveTo(28 * u, (18 + i * 16) * u); g.lineTo(72 * u, (18 + i * 16) * u); g.stroke()
      }
      drawKawaiiFace(g, 50 * u, 50 * u, 15 * u)
    }
  },
  // ---------- 🍄 香菇：伞盖 + 菌柄 ----------
  {
    key: 'mushroom', name: '香菇', tint: '#f0e0d0', line: '#96703f',
    boundR: 0.62, mass: 1.0, faceScale: 0.72,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), mat(THREE, this, '#c98a5b'))
      cap.position.y = 0.22
      cap.scale.y = 0.62
      g.add(cap)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.42, 10), mat(THREE, this, '#fff4e0'))
      stem.position.y = -0.12
      g.add(stem)
      return g
    },
    shapes (CANNON) {
      return [
        { shape: new CANNON.Sphere(0.42), offset: [0, 0.2, 0] },
        { shape: new CANNON.Sphere(0.2), offset: [0, -0.14, 0] }
      ]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#fff4e0'
      g.strokeStyle = '#d9b088'
      g.lineWidth = 3 * u
      roundRect(g, 40 * u, 48 * u, 20 * u, 30 * u, 8 * u)
      g.fill(); g.stroke()
      g.fillStyle = '#c98a5b'
      g.strokeStyle = '#96703f'
      g.beginPath()
      g.arc(50 * u, 48 * u, 30 * u, Math.PI, 0)
      g.closePath()
      g.fill(); g.stroke()
      drawKawaiiFace(g, 50 * u, 62 * u, 11 * u)
    }
  },
  // ---------- ⬜ 豆腐：白方块 ----------
  {
    key: 'tofu', name: '豆腐', tint: '#f5f5f0', line: '#b8b0a0',
    boundR: 0.62, mass: 1.0, faceScale: 0.8,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), mat(THREE, this, '#fffdf5'))
      g.add(box)
      return g
    },
    shapes (CANNON) {
      return [{ shape: new CANNON.Box(new CANNON.Vec3(0.36, 0.36, 0.36)), offset: [0, 0, 0] }]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#fffdf5'
      g.strokeStyle = '#c9c0b0'
      g.lineWidth = 3 * u
      roundRect(g, 24 * u, 24 * u, 52 * u, 52 * u, 8 * u)
      g.fill(); g.stroke()
      drawKawaiiFace(g, 50 * u, 52 * u, 15 * u)
    }
  },
  // ---------- 🟤 肉丸：圆球 ----------
  {
    key: 'meatball', name: '肉丸', tint: '#f3ddd0', line: '#b07a5e',
    boundR: 0.5, mass: 0.9, faceScale: 0.8,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), mat(THREE, this, '#ee9c92'))
      g.add(ball)
      return g
    },
    shapes (CANNON) {
      return [{ shape: new CANNON.Sphere(0.44), offset: [0, 0, 0] }]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#ee9c92'
      g.strokeStyle = '#c9756a'
      g.lineWidth = 3 * u
      g.beginPath(); g.arc(50 * u, 50 * u, 28 * u, 0, Math.PI * 2)
      g.fill(); g.stroke()
      g.strokeStyle = 'rgba(176,122,94,0.5)'
      g.lineWidth = 2 * u
      g.beginPath(); g.arc(38 * u, 40 * u, 8 * u, 2.2, 4.2); g.stroke()
      g.beginPath(); g.arc(62 * u, 34 * u, 7 * u, 2.4, 4.4); g.stroke()
      drawKawaiiFace(g, 50 * u, 54 * u, 14 * u)
    }
  },
  // ---------- 🥚 鹌鹑蛋：最小件，会钻缝 ----------
  {
    key: 'egg', name: '鹌鹑蛋', tint: '#fdf3e3', line: '#c9a86e',
    boundR: 0.38, mass: 0.5, faceScale: 0.62,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.29, 16, 12), mat(THREE, this, '#fff4e0'))
      egg.scale.y = 1.2
      g.add(egg)
      return g
    },
    shapes (CANNON) {
      return [{ shape: new CANNON.Sphere(0.3), offset: [0, 0, 0] }]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#fff4e0'
      g.strokeStyle = '#c9a86e'
      g.lineWidth = 3 * u
      g.save()
      g.translate(50 * u, 52 * u)
      g.scale(1, 1.2)
      g.beginPath(); g.arc(0, 0, 22 * u, 0, Math.PI * 2)
      g.fill(); g.stroke()
      g.restore()
      g.fillStyle = 'rgba(160,120,70,0.4)'
      ;[[38, 36], [60, 32], [64, 60], [36, 62]].forEach(([x, y]) => {
        g.beginPath(); g.arc(x * u, y * u, 3 * u, 0, Math.PI * 2); g.fill()
      })
      drawKawaiiFace(g, 50 * u, 52 * u, 12 * u)
    }
  },
  // ---------- 🥬 青菜（第 7 种，留给更高难度） ----------
  {
    key: 'bokchoy', name: '青菜', tint: '#ebf6dd', line: '#6faa46',
    boundR: 0.55, mass: 0.8, faceScale: 0.72,
    buildVisual (THREE) {
      const g = new THREE.Group()
      const stem = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), mat(THREE, this, '#f2f8e8'))
      stem.scale.set(1, 0.62, 1)
      g.add(stem)
      const l1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 9), mat(THREE, this, '#a8d878'))
      l1.position.set(-0.16, 0.24, 0)
      l1.scale.set(0.9, 0.62, 0.7)
      g.add(l1)
      const l2 = l1.clone()
      l2.position.set(0.18, 0.26, 0.05)
      g.add(l2)
      return g
    },
    shapes (CANNON) {
      return [
        { shape: new CANNON.Sphere(0.3), offset: [0, 0, 0] },
        { shape: new CANNON.Sphere(0.22), offset: [0, 0.26, 0] }
      ]
    },
    icon (g, S) {
      const u = S / 100
      g.fillStyle = '#f2f8e8'
      g.strokeStyle = '#a0c880'
      g.lineWidth = 3 * u
      roundRect(g, 36 * u, 46 * u, 28 * u, 32 * u, 12 * u)
      g.fill(); g.stroke()
      g.fillStyle = '#a8d878'
      g.strokeStyle = '#6faa46'
      const leaf = (x, y, rot) => {
        g.save(); g.translate(x * u, y * u); g.rotate(rot)
        g.beginPath()
        g.arc(0, 0, 15 * u, 0, Math.PI * 2)
        g.fill(); g.stroke()
        g.restore()
      }
      leaf(40, 34, -0.3)
      leaf(60, 32, 0.3)
      drawKawaiiFace(g, 50 * u, 60 * u, 11 * u)
    }
  }
]
