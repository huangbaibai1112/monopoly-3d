# 项目开发进度 (PROGRESS.md)

> **当前阶段**：全部 4 个阶段已完成，3D《中国之旅》大富翁完整可玩版本已交付！

## 开发里程碑清单

### 阶段 1：项目初始化与 3D 沙盘棋盘
- [x] 初始化 Vite + TypeScript + Three.js 项目结构（`src/game/`、`src/scene/`、`src/assets/`、`src/ui/`）
- [x] 搭建奶油桌游马卡龙浅色系 3D 场景与柔和灯光阴影
- [x] 构建回字形 3D 棋盘（28~36 格），使用 `CanvasTexture` 绘制中文城市名与价格

### 阶段 2：Q 版动物棋子与回合镜头旋转
- [x] 实现程序化 Q 版动物占位棋子，并预留 `loadCharacterModel(glbPath)` 接口
- [x] 实现棋子跳跃移动动画与同格 2×2 防穿模站位偏移
- [x] 实现轮到玩家时的镜头平滑旋转聚焦与“视角复位”按钮

### 阶段 3：3D 骰子与完整《中国之旅》规则
- [x] 接入 3D 骰子投掷动画与点数判定
- [x] 实现买地、直接建房升级（1~3 级）、地产归属变色+小旗帜/房屋
- [x] 实现起点向前发薪、机会/命运卡、休息/监狱（停 2 回合且期间免过路费）、70% 自动抵债与破产
- [x] 实现 AI 自动决策与 1x / 2x 倍速切换

### 阶段 4：响应式 UI、存档与结算
- [x] 实现封面介绍页（标题、简介、“开始游戏”与“继续游戏”按钮）与悬浮开局配置卡片（背景 3D 棋盘预览）
- [x] 实现 PC（左棋盘右卡片）与移动端（`100dvh` 锁死，上棋盘下卡片）响应式布局
- [x] 实现顶部 Toast 飘字、可折叠最近记录、点击格子详情弹窗、结算排行榜卡片
- [x] 实现 `localStorage` 自动存档、主动结束清空记录、Web Audio 轻量音效与静音开关

## 最近变更记录
- **精品文创级全维度创意升级（卡片仪式感、角色活人感、3D 微演出与手机战报）**：
  - 实体地契与 3D 翻牌明信片：重构 `GameHud.ts` 与 `main.css`，买地/升级弹窗升级为带区域印章、完整 4 级过路费阶梯高亮、投资回本参考与余额对比的实体地契卡；机会/命运卡升级为 3D Y 轴翻牌入场的国风明信片（含卡背印章、竖排邮戳与效果标签）；终局荣誉榜新增奶油香槟色彩纸动效及自动评选的趣味称号（头号大富翁、基建之王、交通霸主、现金掌柜、文旅地主），并修复模糊遮罩层透明度过渡可能阻塞终局弹窗首帧的问题。
  - 角色活人感与 3D 微演出：在 `GameEngine.ts`、`BoardBuilder.ts`、`SceneManager.ts` 与 `main.ts` 中新增顶部轻量回合丝带、3D 棋子头顶 AI 性格台词漫画气泡、骰子落定后的香槟金目标落点脉冲光环，以及经过起点发薪与建成 3 级地标酒店时的香槟金箔微粒绽放。
  - 信息补齐与 24 张洗牌事件库：在旅人资产栏为当前总资产第一名佩戴小金冠 SVG，格子详情卡新增同区域城市归属一览，手机竖屏新增顶部「战报」抽屉随时查阅最近动态与各 AI 随机流派简介；将 `eventCards.ts` 扩充至 24 张中国旅行主题事件卡（12 机会 + 12 命运，含免费直升 1 级与全员早茶请客等新机制）并采用袋洗牌抽取避免连续重复。
  - 开发服实机复测通过：直连开发服在 Chrome 完成实体地契卡、3D 翻牌机会明信片、总资产领先金冠、终局荣誉榜趣味称号以及 390×844 手机端战报抽屉全项实拍验收，控制台 0 报错。
- **实机视觉与游玩手感打磨（桌面端 + 手机竖屏全量复测通过）**：
  - 首屏无损展陈：移除 `OverlayScreens` 全屏背景模糊，仅保留卡片本体磨砂玻璃与极轻暖色暗角，开屏首帧清晰呈现旋转中的 3D 中国沙盘与 4 只盲盒棋子。
  - 操作区去遮挡重构：在 `GameHud.ts` 与 `main.css` 中将辅助工具按钮（音效、倍速、全景、复位、结束）拆分为左上角紧凑工具条，右下角仅留独立金边主按钮「掷骰子」；同步缩短对局 HUD 淡入过渡至 `0.14s`。
  - 界面安全区相机与手办比例升级：在 `SceneManager.ts` 中为桌面端全景/掷骰/回合聚焦镜头加入右侧边栏避让偏移，为手机竖屏加入底部卡片区上移偏移；在 `PlayerPiece.ts` 将盲盒棋子缩放由 `0.86` 提升至 `0.98`，并在 `BoardBuilder.ts` 同步放宽 2×2 站位间距防碰头。
  - 开发服全量实玩复测：直连开发服在桌面端（1280×800）与手机竖屏（390×844）完成封面、开局、空格掷骰、哈尔滨购地余额预览（`¥15,000 → ¥13,800`）、回车插旗变色、头顶 3D 金额飘字（`-¥1,200`）、AI 接力掷骰、刷新续玩与手机触控掷骰全链路实拍验收，构图零遮挡、控制台 0 报错。
- **真实 3D 动物棋子轻量化接入 & 8 套随机不重复 AI 性格池**：
  - 3D 资产极限瘦身（压缩率 99.1%）：使用 `@gltf-transform` + `meshoptimizer` + `sharp` 对 `public/models/` 中 4 个约 200 万面、4K 贴图的原始模型进行 UV 无损减面、1024px WebP 贴图压缩与 Meshopt 几何压缩，总体积由 265.2 MB 降至 2.40 MB（`bunny.glb` 362 KB / 21.5k 面、`crocodile.glb` 670 KB / 30.9k 面、`puppy.glb` 860 KB / 42.9k 面、`tiger.glb` 572 KB / 20.7k 面）。
  - 角色预设与自动异步加载：更新 `types.ts`、`AnimalPieceFactory.ts` 为团子萌兔、元气小鳄、福气萌犬、威风小虎 4 位旅人；在 `modelLoader.ts` 注册 Three.js 内置 `MeshoptDecoder` 并针对奶油展陈灯光校准金属度/粗糙度；在 `SceneManager.ts` 与 `PlayerPiece.ts` 自动触发异步加载、缩放归一化与底座贴合。
  - 8 套随机不重复 AI 性格池：重构 `aiProfiles.ts` 建立 8 套流派数组（稳健守财、激进抢地、枢纽精算、地标大亨、基建狂魔、精明淘金、热血赌徒、现金掌柜），通过 Fisher-Yates 洗牌算法在每局 `GameEngine.startNewGame` 为所有 AI 席位抽取互不重复的性格组合，同步写入开局日志、资产栏徽章与 `localStorage` 存档迁移逻辑。
  - 端到端实拍验证：`npm run build`（3.40s）0 报错通过；无头 Google Chrome 实测 4 个 `.glb` 均返回 200 且正常解码渲染，3 倍放大检视确认朝向一致、脚底严密贴合黄铜底座、2×2 站位无穿模，AI 性格徽章随机且互不重复，控制台 0 报错。
- **全项目高价值打磨（质感、辨识度与交互体验升级）**：
  - 色彩与层次重构：重新调校 `src/game/boardData.ts` 八大区域传统矿物马卡龙色板（消除邻近蓝/绿色混淆），并将 `ProceduralMaterials.ts` / `BoardBuilder.ts` / `SceneManager.ts` / `main.css` 升级为暖燕麦亚麻桌面（`#EAE0D1`）+ 蜂蜜胡桃木倒角棋盘框（`#CCA77C`）+ 暖象牙瓷格面，显著提升展陈级主体与背景分离度。
  - 3D 细节精度升级：校准 `DiceController.ts` 单骰贴地高度（`restY = 1.052` / `shadowY = 0.538`）使其严丝合缝坐落于青釉水盘；为 `PropertyVisuals.ts` 3 级地标酒店新增缓缓旋转悬浮的镀金钻石冠标识，高额过路费地标一目了然。
  - 玩法反馈与操作打磨：新增 3D 屏幕投影头顶悬浮 `+¥ / -¥` 飘字反馈（`SceneManager.projectPlayerScreenPos` + `GameEngine.onCashDelta` + `GameHud.showFloatingDelta`）、购地/升级弹窗实时余额变化预览（`余额 ¥X → ¥Y`）、桌面快捷键（`Space`/`Enter` 掷骰与确认、`Esc` 取消/关闭卡片）与主动退出时异步弹窗 Promise 干净收敛；同步完善 `README.md` 项目文档与 `.glb` 模型替换指南。
- **单颗 3D 骰子节奏优化**：根据 32 格棋盘尺寸将双骰调整为单颗大号象牙瓷 3D 骰子（1~6 点），提升单圈踩中城市与自建升级频率，同步兼容旧存档格式并更新 HUD 点数徽章。
- **阶段 4 完成（完整版交付）**：
  - 封面介绍页与开局配置卡片：新增 `src/ui/OverlayScreens.ts`，进入页面展示缓慢旋转的 3D 沙盘棋盘背景与奶油黄铜封面卡片（含“开始游戏”与检测到本地存档时自动显示的“继续上次对局”按钮）；支持 1~4 人数、人类/AI 操控切换、动物棋子防重选、10/20/30 回合或淘汰制配置。
  - 本地自动存档与主动结束：新增 `src/game/storage.ts`，对局过程自动保存至 `localStorage`（`monopoly3d_save_v1`），刷新后可无损恢复 3D 棋子位置、建筑等级与现金；点击“结束”经弹窗确认后清空存档并返回封面。
  - Web Audio 轻量合成音效与静音开关：新增 `src/game/soundEffects.ts`，纯前端合成木质点击、象牙骰子敲击、五声音阶跳跃、购地/升级和弦、收租硬币与胜利号角音效，并在操作栏接入持久化静音开关。
  - 端到端验收：`npm run build` 0 报错通过；无头浏览器验证封面页、开局配置、自动存档写入、刷新恢复“继续上次对局”、主动结束清空存档及 390×844 移动端适配全部通过，控制台 0 报错。
- **阶段 3 完成**：
  - 3D 骰子系统：新增 `src/scene/DiceController.ts`，制作两颗传统中式象牙瓷 3D 骰子（1/4 点朱砂红、2/3/5/6 点暖墨棕），支持抛物线落入中央南侧青瓷水盘空旷区、三段物理弹跳、四元数精确朝上落点与动态阴影，仅计总点数（不设豹子连掷）。
  - 3D 地产归属与建筑动效：新增 `src/scene/PropertyVisuals.ts` 并接入 `src/scene/BoardBuilder.ts`，购地后格子底座切换为玩家专属色并弹性弹出黄铜旗帜；踩到自有城市可直接升级 1 级小屋 / 2 级洋房 / 3 级地标酒店（带弹性回弹与金环粒子反馈）。
  - 完整《中国之旅》规则与差异化性格 AI：新增 `src/game/eventCards.ts`（14 张中国风机会/命运卡）、`src/game/aiProfiles.ts`（4 套差异化 AI 流派：稳健守财 / 激进抢地 / 枢纽精算 / 地标大亨，动态评估对手最高过路费风险、残局冲刺及角色台词）与 `src/game/GameEngine.ts`，实现完整回合计数、起点仅正常前进发薪 ¥2,000、交通枢纽阶梯过路费、休息驿站停 2 回合且期间免过路费、70% 自动抵债、破产与终局资产结算。
  - 可玩对局 HUD：新增 `src/ui/GameHud.ts` 替换 `Stage2Hud.ts`，提供 4 人实时资产栏与 AI 性格标签、可折叠最近记录、掷骰子主按钮、买地/升级决策弹窗、机会/命运卡弹窗、实时归属格子详情卡、终局排行榜及 1x / 2x 倍速切换。
  - 验证结果：`npm run build` 0 报错通过；无头浏览器实测掷骰子、3D 骰子精确点数朝上落地、日志展开与回合流转控制台 0 报错。
- **阶段 2 完成**：
  - 动物棋子预设与建模：扩展 `src/game/types.ts`（`AnimalKind`、`CHARACTER_PRESETS`，预留 `/models/*.glb` 路径），新增 `src/scene/AnimalPieceFactory.ts`，构建 4 只陶瓷文创风 Q 版动物棋子（滚滚熊猫、赤狐小侠、玉兔团子、福气金柴），配备高光豆豆眼、玩家色围巾与黄铜铃铛。
  - 棋子实体与动效：新增 `src/scene/PlayerPiece.ts`，为棋子配备车木黄铜棋子底座、当前回合脉冲金环、外部 `.glb` 模型自动归一化替换接口 `tryLoadExternalModel(glbPath)`、待机微呼吸、逐格弹性抛物线跳跃、落地 Squash & Stretch 回弹及扩散光圈，并支持同格进出时的平滑滑动排布。
  - 动态防穿模与回合镜头：在 `src/scene/BoardBuilder.ts` 实现单人居中 / 双人并排 / 三四人 2×2 动态站位算法与转角法向平滑混合；新增 `src/scene/CameraDirector.ts` 实现最短弧轨道平滑旋转聚焦、跳跃实时追踪及自由拖拽让权。
  - 交互验证面板：升级 `src/scene/SceneManager.ts`、`src/ui/Stage2Hud.ts`、`src/styles/main.css`、`src/main.ts`，移除旧 `Stage1Hud.ts`，支持 4 人旅人队列点击切视角、前进试跳、切换回合、视角复位、全景切换、1x / 2x 倍速及顶部飘字提示，并通过桌面端与 390×844 移动端无头浏览器 0 报错验证。
- **阶段 1 视觉质感升级（文创收藏级桌游工艺）**：
  - 新增 `src/scene/ProceduralMaterials.ts`，程序化生成白橡木纹与凹凸贴图、亚麻桌面纹理、带经纬罗盘与四壁内凹环境遮蔽的宋瓷青釉水盘、水波微凹凸贴图、石膏地形肌理、桌面底部接触阴影以及拉丝香槟黄铜材质。
  - 重构 `src/scene/BoardBuilder.ts`：使用 `RoundedBoxGeometry` 倒角木框、四角拉丝黄铜包角与内圈黄铜嵌条、加深格子沟槽对比、香槟金起点底座、桌面柔和接触阴影，并接入鼠标悬停微抬升与边框高亮反馈。
  - 重构 `src/scene/CenterDiorama.ts`：升级为 4 层石膏肌理阶梯等高线中国地形、复脊雕塑山脉、天坛祈年殿三层汉白玉圆坛与南向阶梯、布达拉宫风格高台宫殿、江南拱桥、东方明珠微缩塔、桂林喀斯特峰林、微缩长城、建筑比例松柏、黄铜地理铆钉、薄片祥云与朱砂印章铭牌。
  - 升级 `src/scene/TileTextureFactory.ts`、`src/game/boardData.ts` 与 `src/styles/main.css`：优化 8 大区域莫兰迪色阶辨识度，采用细纸纹底、宋体排印、香槟金细线回纹与胡桃棕克制 HUD，无头浏览器实测控制台 0 报错。
- **阶段 1 完成**：
  - 新增项目工程配置：`package.json`、`tsconfig.json`、`vite.config.ts`、`.gitignore`、`index.html`、`public/models/.gitkeep`。
  - 数据与资源接口：创建 `src/game/types.ts`、`src/game/boardData.ts`（32 格完整《中国之旅》回字形棋盘：21 座中国城市、4 座交通枢纽、起点、休息驿站及机会/命运格）与 `src/assets/modelLoader.ts`（预留 `loadCharacterModel(glbPath)` 接口）。
  - 3D 奶油桌游场景：实现 `src/scene/SceneManager.ts`（`#FAF7F2` 暖奶白底色、柔和半球光与 `PCFSoftShadowMap` 阴影、`OrbitControls` 阻尼拖拽、平滑视角复位与点击射线检测）、`src/scene/TileTextureFactory.ts`（高清 `CanvasTexture` 动态绘制中文城市名、莫兰迪/马卡龙色条、交通图标与价格标签）、`src/scene/BoardBuilder.ts`（浅木纹立体棋盘托盘、32 格带归属变色底座的卡片砖块，已预留 `getTileSlotPosition` 2×2 站位偏移与 `setTileOwnerVisual` 接口）及 `src/scene/CenterDiorama.ts`（中央中国风 3D 沙盘底座：微缩中国轮廓地形、青瓷水盘、雪山、双江、亭台宝塔、长城与漂浮云朵）。
  - 轻量预览 UI：实现 `src/ui/Stage1Hud.ts`、`src/styles/main.css`、`src/main.ts`，支持拖拽/缩放、缓慢旋转开关、视角复位与点击任意格子弹出详情卡。
  - 本地验证：`npm run build`（`tsc && vite build`）通过无报错；无头浏览器（1280×800 桌面端与 390×844 移动端）渲染验证控制台 0 报错，贴图清晰、配色温润。
- **初始化**：完成需求对齐，创建 `README.md`、`PROMPT.md`、`AGENTS.md`、`PROGRESS.md`。

## 待办与注意事项
- 4 个 3D 棋子模型已轻量化并落地在 `public/models/`（`bunny.glb`、`crocodile.glb`、`puppy.glb`、`tiger.glb`），使用 Meshopt 压缩；后续如需替换新模型，直接覆盖同名文件即可自动对齐底座。
- `BoardBuilder` 已内置 `getTileSlotPosition(tileId, playerSlot)`、`getTileOutwardNormal(tileId)` 与 `setTileOwnerVisual(tileId, colorHex)`。
- 中央沙盘南侧水盘与“中国之旅”铭牌区域留出了开阔空间，单颗 3D 骰子落在该区域无穿模。
