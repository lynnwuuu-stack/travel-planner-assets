# 萌宠抓抓乐（暂定名）— 3D 物理三消微信小游戏

「抓大鹅」式玩法：一箱 **3D 扭蛋小动物** 堆在木质围栏里（真实物理堆叠），点一只放进底部托盘，凑齐 3 只相同即消除。抓走一只，堆会自然塌落滚动。

**所有美术（8 只日系小动物脸、场景、图标）由代码绘制，音效与 BGM 为程序合成，全部原创，无第三方素材，无版权风险。**

技术栈：three.js（经 three-platformize 适配微信）+ cannon-es 物理引擎，打包为单文件 `game.js`。

## 玩法

- 围栏里 54 只小动物球（6 种 × 9 只），带物理碰撞地堆成一堆。
- 点任意一只 → 飞入底部 **7 格托盘**（按花色自动归类）。
- 托盘凑齐 **3 只相同** → 弹出消除。
- 全部抓完 = 通关；托盘占满且无法消除 = 失败。

## 目录结构

```
├── game.js             # 打包产物（three + cannon + 游戏逻辑，勿手改）
├── game.json           # 小游戏运行配置
├── project.config.json # 开发者工具项目配置（src/ 已设为不打包）
├── icon.png            # 512x512 图标（程序生成）
├── audio/              # 原创合成音频
│   ├── bgm.wav / click.wav / match.wav / win.wav / lose.wav
└── src/                # 源码（修改后需重新打包）
    ├── core.js         # 游戏核心（平台无关：物理/拾取/托盘/三消/渲染）
    ├── faces.js        # 8 只小动物脸绘制 + 配色
    ├── wechat.js       # 微信入口（three-platformize 适配）
    ├── browser.js      # 浏览器预览入口
    └── audio-web.js    # 浏览器版 WebAudio 合成
```

## 如何运行

1. 微信开发者工具 → 「+」→「**导入项目**」→ 选择本文件夹，AppID 选「测试号」。
2. 编译即可试玩；「预览」扫码可真机体验。
3. 首次点击屏幕后 BGM 开始播放。

## 如何重新打包（改了 src/ 之后）

```bash
npm i three cannon-es three-platformize esbuild
npx esbuild src/wechat.js --bundle --minify --format=iife \
  --banner:js='var __gg=typeof GameGlobal!=="undefined"?GameGlobal:globalThis;if(!__gg.performance){__gg.performance={now:function(){return Date.now()}}}' \
  --outfile=game.js
```

## 如何发布（需要你自己完成）

1. 微信公众平台注册「小游戏」账号（多数类目要求企业/个体工商户主体）。
2. 正式 AppID 填入 `project.config.json`。
3. 定正式名称（先做商标检索），上传 `icon.png`。
4. 开发者工具「上传」→ 提交审核 → 发布。

## 可扩展方向

- 关卡递增（动物种类 7→8、数量、围栏变小）
- 道具：洗牌（重新撒一把）、撤销、移出 3 只
- 消除粒子特效、球体挤压果冻动画
- 排行榜（开放数据域）、分享复活
