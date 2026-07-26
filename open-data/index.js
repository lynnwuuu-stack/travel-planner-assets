// =============================================================
// 开放数据域：好友排行榜（按最高通关关卡排序）
// 主域通过 postMessage({cmd:'render', w, h}) 触发渲染
// =============================================================
const sharedCanvas = wx.getSharedCanvas()
const ctx = sharedCanvas.getContext('2d')

wx.onMessage(msg => {
  if (msg && msg.cmd === 'render') {
    sharedCanvas.width = msg.w
    sharedCanvas.height = msg.h
    render(msg.w, msg.h)
  }
})

function render (W, H) {
  ctx.clearRect(0, 0, W, H)
  ctx.textBaseline = 'middle'
  ctx.font = (26 * (W / 700) | 0) + 'px sans-serif'
  ctx.fillStyle = '#a08a70'
  ctx.textAlign = 'center'
  ctx.fillText('加载中…', W / 2, H / 2)

  wx.getFriendCloudStorage({
    keyList: ['level'],
    success (res) {
      const list = (res.data || [])
        .map(u => ({
          nick: u.nickname || '好友',
          avatar: u.avatarUrl || '',
          lv: Number(((u.KVDataList || []).find(k => k.key === 'level') || {}).value) || 1
        }))
        .sort((a, b) => b.lv - a.lv)
        .slice(0, 20)
      draw(list, W, H)
    },
    fail () {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#a08a70'
      ctx.textAlign = 'center'
      ctx.fillText('暂无好友数据', W / 2, H / 2)
    }
  })
}

function draw (list, W, H) {
  ctx.clearRect(0, 0, W, H)
  const u = W / 700
  const rowH = 84 * u
  ctx.textBaseline = 'middle'
  if (!list.length) {
    ctx.fillStyle = '#a08a70'
    ctx.textAlign = 'center'
    ctx.font = (26 * u | 0) + 'px sans-serif'
    ctx.fillText('还没有好友玩过，快去分享吧～', W / 2, H / 2)
    return
  }
  list.forEach((p, i) => {
    const y = i * rowH
    if (y + rowH > H) return
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(232,207,168,0.18)'
      ctx.fillRect(0, y, W, rowH)
    }
    ctx.textAlign = 'center'
    ctx.font = 'bold ' + (30 * u | 0) + 'px sans-serif'
    ctx.fillStyle = i < 3 ? ['#e8a020', '#9aa4b8', '#c08a5a'][i] : '#a08a70'
    ctx.fillText(String(i + 1), 44 * u, y + rowH / 2)
    const size = 56 * u
    const ax = 84 * u
    const ay = y + (rowH - size) / 2
    if (p.avatar) {
      const img = wx.createImage()
      img.onload = () => {
        ctx.save()
        ctx.beginPath()
        ctx.arc(ax + size / 2, ay + size / 2, size / 2, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(img, ax, ay, size, size)
        ctx.restore()
      }
      img.src = p.avatar
    }
    ctx.textAlign = 'left'
    ctx.font = (26 * u | 0) + 'px sans-serif'
    ctx.fillStyle = '#5b4632'
    const nick = p.nick.length > 8 ? p.nick.slice(0, 8) + '…' : p.nick
    ctx.fillText(nick, 160 * u, y + rowH / 2)
    ctx.textAlign = 'right'
    ctx.font = 'bold ' + (28 * u | 0) + 'px sans-serif'
    ctx.fillStyle = '#e0703f'
    ctx.fillText('第 ' + p.lv + ' 关', W - 30 * u, y + rowH / 2)
  })
}
