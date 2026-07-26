// 微信小游戏入口（捞鱼趣 v8，纯 Canvas 2D，无引擎依赖）
import { createGame } from './fishcore.js'

const canvas = wx.createCanvas()
const info = wx.getSystemInfoSync()
const W = info.windowWidth
const H = info.windowHeight
const DPR = Math.min(2, info.pixelRatio || 2)
canvas.width = W * DPR
canvas.height = H * DPR

// ---- 音频（audio/ 下的原创合成 wav）----
let sound = null
function initSound () {
  if (sound) return
  sound = {}
  try {
    ;['click', 'match', 'win', 'lose', 'plop'].forEach(n => {
      const a = wx.createInnerAudioContext()
      a.src = 'audio/' + n + '.wav'
      sound[n] = a
    })
    const bgm = wx.createInnerAudioContext()
    bgm.src = 'audio/bgm.wav'
    bgm.loop = true
    bgm.volume = 0.6
    sound.bgm = bgm
  } catch (e) { sound = {} }
}
function play (n) {
  const a = sound && sound[n]
  if (!a) return
  try { a.stop(); a.play() } catch (e) {}
}
let bgmOn = false
function startBgm () {
  initSound()
  if (bgmOn || !sound.bgm) return
  try { sound.bgm.play(); bgmOn = true } catch (e) {}
}
function setMute (m) {
  initSound()
  try {
    if (m) { sound.bgm && sound.bgm.pause() } else if (bgmOn) { sound.bgm && sound.bgm.play() }
  } catch (e) {}
}

// ---- 激励视频广告（道具/复活解锁）----
// TODO: 开通微信流量主后，把正式的激励视频广告位 ID 填到这里（形如 adunit-xxxxxxxxxxxxxxxx）
// 注意：小游戏累计注册用户数 ≥ 1000 才能申请开通流量主
const AD_UNIT_ID = ''
let rewardedAd = null
function showAd (cb) {
  if (!AD_UNIT_ID || !wx.createRewardedVideoAd) {
    console.warn('[广告] 未配置 AD_UNIT_ID，开发模式直接发放道具')
    setTimeout(() => cb(true), 300)
    return
  }
  if (!rewardedAd) rewardedAd = wx.createRewardedVideoAd({ adUnitId: AD_UNIT_ID })
  const onClose = res => {
    rewardedAd.offClose(onClose)
    cb(!res || res.isEnded)
  }
  rewardedAd.onClose(onClose)
  rewardedAd.show().catch(() => {
    rewardedAd.load()
      .then(() => rewardedAd.show())
      .catch(() => { rewardedAd.offClose(onClose); cb(false) })
  })
}

// ---- 分享（合规：纯分享不挂奖励，奖励只走广告）----
try {
  wx.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] })
  wx.onShareAppMessage(() => ({ title: '超解压的捞鱼小游戏，快来一起捞！🐟' }))
} catch (e) {}
function share (level) {
  try { wx.shareAppMessage({ title: '我捞鱼捞到第 ' + level + ' 关啦，就差你没来！🐟' }) } catch (e) {}
}

// ---- 数据埋点（需在 mp 后台「自定义分析」配置同名事件）----
function track (ev, data) {
  try { wx.reportAnalytics && wx.reportAnalytics(ev, data || {}) } catch (e) {}
}

// ---- 排行榜（开放数据域，见 open-data/ 子域代码）----
const odc = (typeof wx.getOpenDataContext === 'function') ? wx.getOpenDataContext() : null
function reportScore (lv) {
  try { wx.setUserCloudStorage({ KVDataList: [{ key: 'level', value: String(lv) }] }) } catch (e) {}
}
function openRank (w, h) {
  if (odc) odc.postMessage({ cmd: 'render', w, h })
}
function getRankCanvas () {
  return odc ? odc.canvas : null
}

const game = createGame({
  canvas,
  W,
  H,
  DPR,
  makeCanvas: (w, h) => {
    const c = wx.createCanvas()
    c.width = w
    c.height = h
    return c
  },
  play,
  startBgm,
  setMute,
  showAd,
  share,
  track,
  reportScore,
  openRank,
  getRankCanvas,
  storage: {
    get: k => { try { return Number(wx.getStorageSync('lyq_' + k)) || 0 } catch (e) { return 0 } },
    set: (k, v) => { try { wx.setStorageSync('lyq_' + k, v) } catch (e) {} }
  }
})

wx.onTouchStart(e => {
  const t = e.touches[0]
  game.onTap(t.clientX, t.clientY)
})

function loop (t) {
  game.frame(t)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
