<img src="./SETLogo.svg" alt="SET 迅教科技" width="64" />

# 反应实验室 · Reaction Lab

AI 互动化学教学游戏，基于 **Electron + React + TypeScript + Vite + Tailwind CSS** 构建。

由 **迅教科技（SET SwiftEducationTechnology）** 出品。

> 同品牌项目：[SETBoard](https://github.com/RejTech/SETBoard) —— 面向触屏教学设备的轻量白板软件。
> 两个项目同属迅教科技品牌，但技术栈相互独立：SETBoard 基于 Avalonia + .NET，本项目的桌面端基于 Electron + Web 技术。

---

## 项目简介

反应实验室面向初中 / 高中化学的方程式与实验现象教学。学生既可以「看现象、还原方程式」，也可以「自由组合反应物与条件，观察自动匹配出的反应」，并通过实时动画理解反应过程。

应用内置 **155 个可交互化学方程式**，并额外收录 **71 条教材拓展方程式**，图鉴合计 **226 条**。覆盖必修一的无机反应（钠、铁、铝、硅、氯、氮、硫、铜等）与高中重要有机反应（取代、加成、消去、氧化、酯化、水解、加聚、缩聚等），同时保留燃烧、分解、置换、复分解、中和、电解等基础类型。AI 助教基于本地反应知识库工作，无需联网，也无需配置 API Key。

## 功能

### 方程式侦探

- 根据实验现象、反应类型和难度线索，还原反应物、生成物与反应条件。
- 反应物、生成物、条件分别判定，答错只给提示，不直接揭晓答案。
- 支持「智能提示」与逐题反馈。
- 根据已学习反应和历史尝试次数自适应选择下一题。

### 反应工坊

- 从反应物库中选择一种或多种物质，支持按单质、氧化物、酸、碱、盐、有机物筛选。
- 设定常温 / 点燃 / 加热 / 高温 / 通电 / 光照等能量条件，并可叠加二氧化锰催化剂。
- 自动匹配化学方程式并显示生成物；未匹配时分析是缺少反应物、多余物质，还是条件不符。
- 成功匹配后记录到「学习覆盖」，支持继续尝试新组合。

### 教材图鉴

- 按「基础实验 / 必修一 / 有机化学 / 拓展」主题浏览全部 226 条方程式。
- 支持按物质、反应名称、条件或现象搜索，快速定位目标反应。
- 可演示条目可直接在右侧观察窗播放实时动画；进阶拓展条目保留完整方程式与条件说明。
- 反应条件支持精确显示，例如「浓硫酸，170℃」「NaOH 乙醇溶液，加热」。

### 实时反应动画

- Canvas 2D 根据实验场景实时绘制加料、加热、通气、导出和生成等操作步骤。
- 支持溶液混合、固体加热、气体制取、水浴、光照、燃烧、电解和催化反应管等装置，并根据物态安排产物标签与运动方向。
- 支持重播与 2× 播放速度，画布按设备像素比渲染并限制上限，兼顾清晰度与性能。

### AI 助教

- 围绕当前反应回答条件、现象、生成物、反应类型、配平思路和实验注意事项。
- 答错时给出分级提示；实验室模式下提示缺失物质或条件问题。
- 全部推理在本地完成，不发送任何数据到外部服务。

### 学习记录

- 已学习反应和作答次数通过 `localStorage` 保存在本机，用于学习覆盖与自适应选题。

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 桌面容器 | Electron 33 |
| 前端框架 | React 18 + TypeScript |
| 构建工具 | Vite 6 |
| 样式 | Tailwind CSS 3 |
| 状态管理 | Zustand（含持久化） |
| 动画 | Canvas 2D + requestAnimationFrame |
| 打包 | electron-builder（NSIS） |

## 快速开始

环境要求：Node.js 20+、npm。

```bash
# 安装依赖
npm install

# Electron + Vite 开发模式（推荐）
npm run dev

# 仅启动浏览器预览
npm run dev:web
```

开发模式下，Electron 会自动打开桌面窗口，前端由 Vite 提供热更新。

## 构建与打包

```bash
# 类型检查 + 前端生产构建，输出到 dist/
npm run build

# 打包 Windows 安装程序，输出到 release/
npm run build:win

# 本地预览生产构建
npm run preview
```

主要验证平台为 Windows 10 / 11；浏览器预览模式也可在任意现代浏览器中运行。

GitHub Actions 工作流 `.github/workflows/build-win.yml` 会在推送到 `main`、推送 `v*` 标签或手动触发时，并行构建 **Windows x86（ia32）** 和 **Windows ARM64** 的 NSIS 安装包。每种架构包含离线版与在线版，共四个安装包；在线版直接加载 `https://setchemistry.netlify.app/`，需要网络连接。构建完成后可在对应工作流运行页面的 Artifacts 中下载 EXE；安装包默认不签名。

四个安装包也会自动发布到 GitHub Releases：`v*` 标签构建进入对应版本 Release，`main` 和手动构建更新 `latest` 预发布。文件名包含 `online`（在线版）以及 `ia32` 或 `arm64`，不会相互覆盖；不含 `online` 的文件为离线版。

## 目录结构

```text
setchemistry-app/
├── electron/
│   ├── main.cjs              Electron 主进程与窗口创建
│   └── preload.cjs           预加载脚本
├── src/
│   ├── components/
│   │   ├── DetectiveMode.tsx 方程式侦探模式
│   │   ├── LabMode.tsx       反应工坊模式
│   │   ├── CurriculumMode.tsx 教材图鉴模式
│   │   ├── ReactionStage.tsx 实时反应动画（Canvas）
│   │   ├── CoachPanel.tsx    AI 助教对话面板
│   │   ├── Chips.tsx         物质 / 条件选择芯片
│   │   ├── Formula.tsx       化学式、方程式渲染
│   │   └── Header.tsx        底部品牌栏与模式切换
│   ├── data/
│   │   ├── substances.ts     基础物质元数据
│   │   ├── extra-substances.ts 必修一与有机化学补充物质
│   │   ├── reactions.ts      基础反应库（合并后共 155 条）
│   │   ├── extra-reactions.ts 必修一 / 有机化学反应
│   │   └── curriculum.ts     教材图鉴拓展方程式
│   ├── lib/
│   │   ├── chem.ts           化学式渲染、条件与方程式匹配
│   │   ├── equation.ts       方程式字符串解析
│   │   ├── ai.ts             本地提示、答疑与自适应选题
│   │   └── cn.ts             类名工具
│   ├── store/
│   │   └── gameStore.ts      模式、学习覆盖、消息与持久化
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── index.html
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

## 扩展反应库

1. 在 `src/data/substances.ts` 或 `src/data/extra-substances.ts` 中补充物质的名称、状态、类别、颜色和提示文案。
2. 在 `src/data/reactions.ts` 或 `src/data/extra-reactions.ts` 中添加可交互反应：

```ts
{
  id: 'example',
  name: '反应名称',
  reactants: [s('A', 2), s('B')],
  products: [s('C', 2)],
  conditions: ['点燃'],       // 能量条件 + 可选 '催化剂'
  type: '化合反应',
  effects: ['flame'],         // 驱动动画效果
  phenomena: '实验现象描述',
  energy: '放热',
  difficulty: 1,              // 1 基础 / 2 进阶 / 3 挑战
  palette: p('#f8f5ee', '#ffe7c9', '#ef7c25'),
}
```

也可以在 `src/data/extra-reactions.ts` 中使用紧凑写法：

```ts
inorganic({ id: 'example', name: '反应名称', eq: 'A + B -> C', cond: ['加热'], type: '化合反应', effects: ['flame'], phenomena: '实验现象', difficulty: 1, theme: 'flame' });
```

3. 只需收录、不参与游戏匹配的进阶方程式，可添加到 `src/data/curriculum.ts` 的 `CURRICULUM_EXTRA`，并填写 `topic`、`title`、`equation` 与 `condition`。

反应系数需要配平。方程式匹配基于「反应物集合 + 条件集合」，侦探模式则按目标反应逐类校验。反应库更新后，自适应选题、实验室匹配、图鉴和动画会自动使用新数据。

## 设计说明

- 界面采用暖白底色、低饱和青绿色强调色与胶囊按钮，保持教学场景下的克制与可读性。
- 化学式统一使用衬线字体与下标渲染，方程式中的条件标注在箭头之上。
- 动画不依赖外部素材或网络资源，所有效果由 Canvas 程序化绘制。
- AI 助教为本地知识推理，不是在线大模型；如需接入外部模型，可在 `src/lib/ai.ts` 的问答入口处替换或扩展。

## 相关项目

- [SETBoard](https://github.com/RejTech/SETBoard)：迅教科技旗下的触屏教学白板软件，基于 Avalonia 11 + .NET 9，支持无限画布、函数图像、三维几何体、桌面批注与课堂授课模式。
- 两个项目共同服务于触屏教学与课堂互动场景，本仓库聚焦化学方程式与实验过程的可视化练习。
