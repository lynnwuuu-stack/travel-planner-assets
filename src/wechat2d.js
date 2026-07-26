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
let mutedW = false
function setMute (m) {
  mutedW = m
  initSound()
  try {
    if (m) { sound.bgm && sound.bgm.pause() } else if (bgmOn) { sound.bgm && sound.bgm.play() }
  } catch (e) {}
}
// 切后台暂停 BGM，回前台恢复
try {
  wx.onHide(() => { try { sound && sound.bgm && sound.bgm.pause() } catch (e) {} })
  wx.onShow(() => { try { if (bgmOn && !mutedW) sound.bgm.play() } catch (e) {} })
} catch (e) {}
// 震动反馈
function vibrate (type) {
  try { wx.vibrateShort({ type: type || 'light' }) } catch (e) {}
}

// ---- 激励视频广告（道具/复活解锁）----
// TODO: 开通微信流量主后，把正式的激励视频广告位 ID 填到这里（形如 adunit-xxxxxxxxxxxxxxxx）
// 注意：小游戏累计注册用户数 ≥ 1000 才能申请开通流量主
const AD_UNIT_ID = ''
let rewardedAd = null
let adShowing = false          // 并发保护：一次只允许一条激励视频在途
function showAd (cb) {
  if (adShowing) return
  adShowing = true
  const done = ok => {
    if (!adShowing) return     // 防止 onClose 与失败路径双触发
    adShowing = false
    cb(ok)
  }
  if (!rewardedAd) rewardedAd = wx.createRewardedVideoAd({ adUnitId: AD_UNIT_ID })
  const onClose = res => {
    rewardedAd.offClose(onClose)
    done(!res || res.isEnded)
  }
  rewardedAd.onClose(onClose)
  rewardedAd.show().catch(() => {
    rewardedAd.load()
      .then(() => rewardedAd.show())
      .catch(() => { rewardedAd.offClose(onClose); done(false) })
  })
}
// 未配置广告位 ID 时不提供 showAd —— fishcore 会回落到内置 3 秒模拟广告
// （全程屏蔽输入，不可连点刷奖励），接入流量主后填入 ID 即自动切换真广告
const showAdDep = (AD_UNIT_ID && typeof wx.createRewardedVideoAd === 'function') ? showAd : null

// ---- Banner 广告（结算/复活页展示）----
// TODO: 开通流量主后填入 Banner 广告位 ID
const BANNER_ID = ''
let bannerAd = null
function banner (show) {
  if (!BANNER_ID || !wx.createBannerAd) return
  try {
    if (!bannerAd) {
      bannerAd = wx.createBannerAd({
        adUnitId: BANNER_ID,
        style: { left: (W - 300) / 2, top: H - 100, width: 300 }
      })
      bannerAd.onResize(size => { bannerAd.style.top = H - size.height - 8 })
    }
    if (show) bannerAd.show()
    else bannerAd.hide()
  } catch (e) {}
}

// ---- 插屏广告（每 3 关一次）----
// TODO: 开通流量主后填入插屏广告位 ID
const INTERSTITIAL_ID = ''
let interAd = null
function interstitial () {
  if (!INTERSTITIAL_ID || !wx.createInterstitialAd) return
  try {
    if (!interAd) interAd = wx.createInterstitialAd({ adUnitId: INTERSTITIAL_ID })
    interAd.show().catch(() => interAd.load().then(() => interAd.show()).catch(() => {}))
  } catch (e) {}
}

// ---- 分享（合规：纯分享不挂奖励，奖励只走广告）----
try {
  wx.showShareMenu({ menus: ['shareAppMessage', 'shareTimeline'] })
  wx.onShareAppMessage(() => ({ title: '夜市抓金鱼｜超解压的捞鱼摊，快来一起捞！🐟', imageUrl: 'share.png' }))
} catch (e) {}
function share (level, secs) {
  const title = secs != null
    ? '我 ' + secs + ' 秒就通了第 ' + level + ' 关，不服来战！🐟'
    : '我在「夜市抓金鱼」捞到第 ' + level + ' 关啦，就差你没来！🐟'
  try { wx.shareAppMessage({ title, imageUrl: 'share.png' }) } catch (e) {}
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
  showAd: showAdDep,
  banner,
  interstitial,
  vibrate,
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
  // changedTouches 才是本次新落下的手指；多指快速点按时 touches[0] 会取到旧手指坐标
  const t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0])
  if (t) game.onTap(t.clientX, t.clientY)
})

function loop (t) {
  game.frame(t)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
