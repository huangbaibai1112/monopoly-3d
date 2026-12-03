# 3D《中国之旅》大富翁 (monopoly-3d)

基于 **Vite + TypeScript + Three.js** 打造的文创收藏级 3D 奶油桌游大富翁，支持 1~4 人本地热座与差异化性格 AI 对战、回合镜头平滑旋转聚焦、单颗象牙瓷 3D 骰子投掷、地标建房升级与本地自动存档。

## 核心特色

- **文创桌游 3D 美学**：暖燕麦亚麻桌面与蜂蜜胡桃木倒角棋盘框、拉丝香槟黄铜包角、青釉水盘与中央 4 层阶梯中国微缩沙盘（天坛祈年殿、布达拉宫风格高台宫殿、江南拱桥、东方明珠、桂林喀斯特峰林与微缩长城）。
- **八大区域传统矿物马卡龙色系**：32 格《中国之旅》回字形棋盘（21 座中国城市、4 座交通枢纽、起点、休息驿站及机会/命运格），8 大区域色阶分明、宋瓷宣纸质感高清贴图。
- **4 只文创 3D 盲盒动物棋子（Meshopt 轻量化）**：内置 4 只高精度 3D 动物模型（团子萌兔 `bunny.glb`、元气小鳄 `crocodile.glb`、福气萌犬 `puppy.glb`、威风小虎 `tiger.glb`），经 UV 无损减面、1024px WebP 贴图压缩与 Meshopt 几何压缩后总体积仅约 2.5 MB，开局先出程序化占位并异步秒级无缝替换；支持 1×1 / 1×2 / 2×2 动态防穿模站位与弹性跳跃动效。
- **8 套随机不重复 AI 性格池**：内置稳健守财、激进抢地、枢纽精算、地标大亨、基建狂魔、精明淘金、热血赌徒、现金掌柜 8 套差异化 AI 流派，每局开赛自动洗牌抽取互不重复的性格组合，动态评估全场对手最高过路费风险与残局冲刺，并附带专属台词。
- **完整《中国之旅》规则与即时反馈**：
  - 单颗大号象牙瓷 3D 骰子（1~6 点）适配 32 格节奏，贴水盘抛物线弹跳落点。
  - 起点仅正常向前经过/停留发放 ¥2,000 旅费薪资；交通枢纽按拥有数量享 ¥300 ~ ¥2,400 阶梯过路费。
  - 自有城市可直接建房升级 1 级小屋 / 2 级洋房 / 3 级地标酒店（满级悬浮旋转金冠标识）。
  - 休息驿站停 2 回合且期间名下地产免收过路费；现金不足时按原价 70% 自动由低到高变卖抵债直至破产。
  - 棋子头顶 3D 投影 `+¥ / -¥` 悬浮飘字、买地/升级余额变化预览、键盘快捷键（`Space`/`Enter` 掷骰与确认、`Esc` 取消）及 Web Audio 五声音阶轻音效。
- **全端适配与无损存档**：PC 桌面端与移动端竖屏（`100dvh` 锁死防滚动）双端适配；`localStorage` 自动实时存档，刷新即可继续上次对局，也支持主动结束清空存档。

## 本地运行与构建

需要 Node.js 18+ 环境：

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 类型检查并构建生产包
npm run build

# 预览生产构建结果
npm run preview
```

## 项目架构

```text
monopoly-3d/
├── public/models/             # 4 只轻量化 3D 动物棋子 .glb（bunny / crocodile / puppy / tiger）
├── src/
│   ├── assets/modelLoader.ts  # GLTF/GLB + Meshopt 解码加载与奶油光影材质校准
│   ├── game/
│   │   ├── boardData.ts       # 32 格《中国之旅》棋盘数据与八大区域色板
│   │   ├── eventCards.ts      # 14 张中国风机会/命运事件卡
│   │   ├── aiProfiles.ts      # 8 套 AI 性格池、洗牌不重复抽签与决策台词引擎
│   │   ├── GameEngine.ts      # 回合状态机、薪资/过路费/建房/抵债/破产与终局结算
│   │   ├── storage.ts         # localStorage 自动存档与旧版存档兼容迁移
│   │   ├── soundEffects.ts    # 纯前端 Web Audio 五声音阶与桌游音效合成器
│   │   └── types.ts           # 核心类型定义与 4 只动物预设
│   ├── scene/
│   │   ├── SceneManager.ts    # Three.js 渲染循环、灯光阴影、射线拾取与 3D 屏幕投影
│   │   ├── BoardBuilder.ts    # 倒角胡桃木棋盘、黄铜包角、32 格砖块与动态站位算法
│   │   ├── CenterDiorama.ts   # 中央微缩中国地形与地标建筑群
│   │   ├── ProceduralMaterials.ts # 程序化木纹、亚麻、青釉水盘、石膏与黄铜材质
│   │   ├── TileTextureFactory.ts  # 高清 CanvasTexture 格子贴图绘制
│   │   ├── AnimalPieceFactory.ts  # 程序化陶瓷 Q 版动物棋子（首帧即时占位）
│   │   ├── PlayerPiece.ts     # 棋子跳跃动画、底座光环与 .glb 自动缩放贴合
│   │   ├── DiceController.ts  # 单颗象牙瓷 3D 骰子物理弹跳与精确朝上判定
│   │   ├── PropertyVisuals.ts # 地产旗帜、1~3 级中式建筑与满级酒店旋转金冠
│   │   └── CameraDirector.ts  # 最短弧回合视角平滑追踪与拖拽让权
│   ├── ui/
│   │   ├── OverlayScreens.ts  # 封面介绍页与 1~4 人悬浮开局配置卡片
│   │   └── GameHud.ts         # 资产栏、可折叠记录、决策弹窗、3D 悬浮飘字与快捷键
│   ├── styles/main.css        # 奶油黄铜桌游主题样式与 100dvh 响应式布局
│   └── main.ts                # 应用入口与模块装配
├── PROMPT.md                  # 完整需求与美学规范
└── PROGRESS.md                # 里程碑进度与变更记录
```

## 替换自定义 3D 动物模型（.glb）

游戏已内置 4 只经 Meshopt 压缩优化的动物棋子模型，并在 `src/game/types.ts` 中映射如下路径：

- `public/models/bunny.glb`（团子萌兔）
- `public/models/crocodile.glb`（元气小鳄）
- `public/models/puppy.glb`（福气萌犬）
- `public/models/tiger.glb`（威风小虎）

如需替换其他 `.glb` 角色模型，直接覆盖对应文件即可（支持普通 `.glb` 或 Meshopt 压缩 `.glb`）。`PlayerPiece` 会自动按边界框缩放、居中并贴合黄铜底座，同时若某模型缺失也会自动回退至程序化陶瓷棋子。建议单模型面数控制在 10,000~30,000 三角面、文件体积控制在 1 MB 以内以保证流畅加载。

## 规范与进度文档

- 完整玩法规则与视觉规范见 [PROMPT.md](./PROMPT.md)
- 开发里程碑与版本变更记录见 [PROGRESS.md](./PROGRESS.md)
