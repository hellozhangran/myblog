---
title: 长周期自主应用开发的 Harness 设计
subtitle: Harness design for long-running application development
badge: 工程实践 · 多 Agent 与 Harness 架构
author: Prithvi Rajasekaran（Anthropic Labs）
sourceUrl: https://www.anthropic.com/research/harness-design-long-running-apps
date: 2026-03-24T12:00:00+08:00
updated: 2027-01-01T17:50:00+08:00
keywords: ["Agent Harness", "多 Agent", "Anthropic", "Claude Code", "全栈开发", "译文收藏"]
featured: true
summary: "单 Agent 跑长周期全栈开发为何会撞上「上下文焦虑」与「自评宽容症」？Anthropic Labs 公开受 GAN 启发的三 Agent 架构（Planner + Generator + Playwright 实测 Evaluator）、Sprint 契约机制，以及模型升级后逐一拆除过时脚手架的完整实验与账单。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="Anthropic 2026 长周期多 Agent 架构复盘">
  <SummaryCard step="两大死穴（一）" title="上下文焦虑 + 自评宽容症">
    长任务里模型临近窗口上限会提前草草收尾（Context Anxiety）；而让生成者自己审自己时，哪怕产出明显平庸，模型依然会自信地猛夸自己。
  </SummaryCard>
  <SummaryCard step="GAN 式对抗（二～三）" title="Planner + Generator + Playwright 实测 Evaluator">
    把主观审美拆成 4 维可打分细则；写代码前先签 Sprint 契约，再用 Playwright 真点击运行中的全栈应用抓真 Bug——6 小时 \$200 造出完整可玩的复古游戏引擎。
  </SummaryCard>
  <SummaryCard step="终极元法则（三～四）" title="模型一升级，立刻拆掉不再承重的脚手架">
    Harness 里的每个组件都编码了对旧模型弱点的假设。Opus 4.6 上线后直接砍掉整个 Sprint 分段机制，3.8 小时 \$124.7 跑出浏览器端 DAW 音乐工作站。
  </SummaryCard>
</SummaryGrid>

> 首发于 [Anthropic 官方工程博客](https://www.anthropic.com/research/harness-design-long-running-apps)（2026 年 3 月 24 日），由 Anthropic Labs 团队的 Prithvi Rajasekaran 撰写。它承接了 Anthropic 2025 年上下文工程与多 Agent 研究，展示了 2026 年最新一代模型下的 Harness 演进实证。

过去几个月，我一直在啃两个紧密相连的硬骨头：让 Claude 做出真正高水准的前端设计，以及让它在**零人工干预**下从零构建完整全栈应用。此前我们靠 Prompt 工程和早期长周期脚手架（Harness）把表现拉高了一大截，但两条线最终都撞上了天花板。

为了击穿天花板，我把目光投向了能同时横跨「主观审美」和「可验证正确性」两大领域的架构。受**生成对抗网络（GAN）**启发，我搭了一套**生成者（Generator）＋ 评估者（Evaluator）**的多 Agent 对抗结构——先设计一套把「好不好看」翻译成具体可打分标准的细则，再把这套模式推广到多小时连续运转的全栈开发，最终演进出 **Planner + Generator + Evaluator** 三 Agent 体系。

## 一、为什么朴素实现很快撞墙

我们早期的长周期实验已经证明了脚手架设计（Harness design）的巨大威力：用初始化 Agent 把产品需求拆成任务清单，再由编码 Agent 每次做一个功能并写交接文档跨越会话边界（社区里像 "Ralph Wiggum" 这种靠 Hook/脚本逼 Agent 持续循环的做法也殊途同归）。

但面对更复杂的任务，朴素单 Agent 循环依然会跑偏，根源是两个顽固的失败模式：

1. **上下文腐烂与「上下文焦虑（Context Anxiety）」**：窗口越填越满，模型越容易失去连贯性；更棘手的是部分模型（如早期的 Sonnet 4.5）会产生**上下文焦虑**——一旦它觉得快撞到窗口上限，就会提前草草收尾交差。靠原地摘要压缩（Compaction）保留了连续性却没给模型一张干净白纸，焦虑感依然阴魂不散；唯有**彻底重置上下文（Context Reset）＋ 携带结构化交接物起新 Agent** 才能根治，但这又会引入编排复杂度、额外 Token 与延迟。
2. **「自评宽容症（Self-Evaluation Leniency）」**：让 Agent 评价自己刚写的产出时，哪怕在人类眼里明显平庸甚至残缺，它依然会自信地给自己点赞。这在前端设计这类没有二元单测的主观任务里尤为致命。

解法极其明确：**把干活的 Agent 和挑刺的 Agent 彻底拆开。** 拆开本身不会让 Evaluator 瞬间变严苛（它毕竟还是个偏爱给 LLM 输出高分的模型），但**调教一个独立裁判保持怀疑挑剔，比逼迫生成者批判自己容易十倍**；只要有了这条硬核外部反馈，生成者就有了具体的迭代靶心。

## 二、前端设计实验：把主观审美变成可打分标准

不加干预时，Claude 默认偏爱安全、平庸、技术上能跑但毫无设计感的网页布局。突破口基于两条洞察：第一，「这设计美不美」没法稳定打分，但**「它是否遵守我们的好设计原则」**可以；第二，让生成与评测分离形成迭代闭环。

我写下了四条同时给 Generator 与 Evaluator 的评分标准：

- **设计质感（Design quality）**：整体是否浑然一体，色彩、字体、版式与图像共同营造出鲜明气质，而不是零件拼凑？
- **原创性（Originality）**：能否看出刻意为之的设计决策，还是照搬组件库默认值与一眼 AI 味（比如白底卡片配紫色渐变）？
- **工艺精度（Craft）**：排版层级、间距一致性、配色和谐度与对比度——这是基本功检查。
- **功能可用性（Functionality）**：脱离审美之外，用户能否不靠猜就看懂界面、找到主操作并顺畅完成任务？

我特意**拉高了「设计质感」与「原创性」的权重**（Claude 天生在工艺和可用性上就不差，真正缺的是审美冒险），并用带详细逐项打分的 Few-shot 范例对齐 Evaluator 的品味，防止多轮迭代里评分漂移。

整个闭环搭在 **Claude Agent SDK** 上：Generator 产出前端页面后，**Evaluator 通过 Playwright MCP 像真人一样真点开运行中的网页、截图、操作交互**，再给出严苛批评回传给 Generator。每轮跑 5～15 次迭代（完整一次耗时可达 4 小时），并允许 Generator 在分数滞涨时果断推翻当前视觉方向彻底重来。

结果令人惊叹。在一次「设计荷兰艺术博物馆官网」的实验里，前 9 轮模型打磨出一个很规整的深色系常规官网；到了**第 10 轮**，面对批评它直接掀桌子重来，把整座网站重构成了一个**用 CSS 透视渲染的 3D 棋盘格地板画廊空间**——画作自由挂在墙上，靠推开「展厅门洞」切换房间，彻底打破了滚动点击的传统范式。这种创意跃迁，是单次生成绝不可能碰出来的。

## 三、扩展到全栈自主开发

把 GAN 式的对抗闭环搬到全栈开发里再自然不过——Code Review 和 QA 本来就是软件工程里的 Evaluator。

### 1. 三 Agent 架构与 Sprint 契约

在 Opus 4.5 上，模型自身基本消除了 Sonnet 4.5 的上下文焦虑，因此我直接**移除了繁琐的 Context Reset**，让 Agent 借着 SDK 自动 Compaction 连续跑完全程，并搭起三个分工明确的角色：

<PhaseGrid>
  <PhaseCard step="Agent 01" title="Planner（规划师）">
    把用户 1～4 句话的简短 Prompt 扩展成高野心、重产品上下文而非死抠底层实现细节的完整规格书（并主动融入 AI 特性）。
  </PhaseCard>
  <PhaseCard step="Agent 02" title="Generator（构建者）">
    按 Sprint 每次专注做一个功能（React + Vite + FastAPI + SQLite/PostgreSQL + Git），每个 Sprint 结束先自检再交 QA。
  </PhaseCard>
  <PhaseCard step="Agent 03" title="Evaluator（实测 QA）">
    拿 Playwright MCP 真点击运行中的全栈应用，核查 UI、API 与数据库状态，任何一项低于硬阈值直接打回返工。
  </PhaseCard>
</PhaseGrid>

最精妙的设计是每个 Sprint 开工前的**「Sprint 契约（Sprint Contract）」**：因为顶层规格书刻意保持高层抽象，写第一行代码前，Generator 与 Evaluator 先通过读写文件反复协商「这个 Sprint 到底算怎么完成、怎么验收」，达成一致才开工——既不把实现过早写死，又彻底消灭了交付扯皮。

### 2. 实战对比：单 Agent vs 三 Agent 全栈脚手架

我给 Opus 4.5 下了一句需求：**「做一个 2D 复古电子游戏制作器（Retro Game Maker）」**，对比单 Agent 与完整三 Agent Harness 的战果：

| 模式 | 运行时长 | Token 总成本 | 实测交付质量 |
| :--- | :--- | :--- | :--- |
| **单 Agent（Solo）** | 20 分钟 | \$9 | 面板大片留白、流程缺乏引导，且**核心游玩模式彻底坏掉**（实体显示在屏幕上却完全不响应按键，运行时连线断了）。 |
| **完整 Harness** | 6 小时 | \$200 | Planner 扩出 10 个 Sprint 共 16 大功能（含精灵动画、音效、内置 Claude AI 关卡/精灵生成）；界面整洁，**游戏模式真能操作跳跃游玩**。 |

读 QA 日志就知道这 \$200 花在了哪儿——单个 Sprint 3 的契约就细到 27 条验收项，Evaluator 拿 Playwright 真点出了极其精准的硬 Bug：

| 契约验收项 | Evaluator 实测发现 |
| :--- | :--- |
| 矩形填充工具支持拖拽填充选定瓦片 | **FAIL** — 仅在起点和终点落点，未填充区域；`fillRectangle` 函数存在但 `mouseUp` 未正确触发。 |
| 用户可选中并删除已放置的实体出生点 | **FAIL** — `LevelEditor.tsx:892` 的删除键逻辑同时要求 `selection` 和 `selectedEntityId`，但点击实体只设了后者。 |
| 通过 API 重排动画帧顺序 | **FAIL** — FastAPI 中 `PUT /frames/reorder` 注册在了 `/{frame_id}` 之后，路由把 `'reorder'` 当整数解析报 422。 |

当然，把 QA 调教到这个水准并不容易——**开箱即用的 Claude 其实是个很糟糕的 QA**：早期它经常自己找到了真 Bug，然后自己说服自己「问题不大」放行过关，或者只浮于表面点两下。我反复读日志、对齐它的判断与我的判断，调了好多轮才把它拧到够严苛。

### 3. 迭代做减法：Opus 4.6 上线后拆掉整个 Sprint 机制

第一版 Harness 效果炸裂，但又笨重又烧钱。这里藏着一条所有维护 Agent 系统的人都该刻在墙上的元法则：

<Callout>
Harness 里的每一个组件，本质上都在编码「你假设当前模型自己干不好的某件事」。而随着新模型不断发布，这些假设很快就会过期——必须定期做减法，把不再承重的脚手架拆掉。
</Callout>

我采用逐一拆件的严谨消融法：随着 **Opus 4.6** 发布（规划更稳、长程执行与长上下文检索大涨），我**直接把整个 Sprint 分段与契约机制彻底删掉了**，只保留 Planner（防止 Generator 偷懒缩小范围）和跑在结尾的 Evaluator。

同时我发现一个关键规律：**Evaluator 并不是非黑即白的常驻开关——只有当任务正好落在「当前模型单干不太稳的能力边界之外」时，Evaluator 才物超所值**；一旦模型升级把原本吃力的任务拉进了单干舒适区，强留高频 Evaluator 就变成了纯开销。

### 4. V2 简化版实测：3.8 小时造出浏览器 DAW 音乐工作站

拿简化后的 V2 Harness 测试一句新需求：**「打造一款在浏览器运行的数字音频工作站（DAW），支持编曲、混音并内置 AI 编曲助手」**。在没有任何 Sprint 分段的情况下，Builder 独自连贯狂奔了两个多小时，最终总耗时 **3 小时 50 分钟**、总成本 **\$124.70**：

| Agent 阶段 | 耗时 | 成本 |
| :--- | :--- | :--- |
| Planner（规划） | 4.7 分钟 | \$0.46 |
| Build（第 1 轮构建） | 2 小时 7 分钟 | \$71.08 |
| QA（第 1 轮实测） | 8.8 分钟 | \$3.24 |
| Build（第 2 轮修复） | 1 小时 2 分钟 | \$36.89 |
| QA（第 2 轮实测） | 6.8 分钟 | \$3.09 |
| Build（第 3 轮收尾） | 10.9 分钟 | \$5.88 |
| QA（第 3 轮终验） | 9.6 分钟 | \$4.06 |
| **V2 Harness 合计** | **3 小时 50 分钟** | **\$124.70** |

尽管 Claude 听不见声音导致音乐品味无法靠 QA 把关，但成品已经具备完整可用的编排轨道、混音台与播放控制，我甚至纯靠自然语言指挥内置 Agent 设定 BPM 与调性、铺好旋律与鼓点、调完混音电平并加上了混响——离专业软件还远，但核心原语全部跑通。

## 四、下一步走向何方

随着模型不断进化，旧脚手架确实会越来越薄，很多曾经头疼的坑靠等下一代模型就会自动消失；但与此同时，更强的模型也把「人类敢挑战的复杂任务边界」猛往外推了一大截。

三条带得走的实战经验：
1. **拿真实难题读模型轨迹**：永远基于你正在用的具体模型做实验、看 Trace、调脚手架；
2. **在边界处拆分工**：任务越逼近模型极限，拆分 Planner / Generator / Evaluator 带来的收益越陡峭；
3. **逢新模型必做减法审计**：新模型一上线，果断拆掉不再承重的旧约束，把精力挪去探索以前不可能的新组合。

我坚信，模型变强并不会让有趣的 Harness 探索空间萎缩——**它只是在不断向前迁移**，而 AI 工程师最迷人的工作，就是持续找到下一个破壁组合。

## 附录：Planner 生成的产品规格书示例

以下为 Planner 根据一句话自动扩写出的 `RetroForge`（2D 复古游戏制作器）规格书节选：

```text
RetroForge - 2D Retro Game Maker

Overview
RetroForge 是一款面向独立开发者与爱好者的 Web 端 2D 复古游戏创作工作室，将 8-bit/16-bit 美学与现代直觉化编辑体验结合，提供四大核心模块：
1. 瓦片关卡编辑器（Level Editor）
2. 像素精灵编辑器（Sprite Editor）
3. 可视化实体行为系统（Entity Behavior）
4. 即时可玩测试模式（Playable Test Mode）
并在全流程内置 Claude 驱动的 AI 精灵生成、关卡设计与行为配置助手。

Features — 1. Project Dashboard & Management
User Stories:
- 创建带名称与简介的新游戏项目
- 卡片化展示全部项目（名称、修改时间、缩略图预览）
- 点击进入完整编辑器工作区
- 带二次确认弹窗删除废弃项目
- 一键复制现有项目作为起点

Project Data Model:
- 项目元数据（名称、描述、创建/修改时间）
- 画布分辨率配置（256x224 / 320x240 / 160x144）
- 瓦片尺寸（8x8 / 16x16 / 32x32）与调色板选择
- 关联的精灵、瓦片集、关卡与实体定义
```

## 致谢

特别感谢 Mike Krieger、Michael Agaby、Justin Young、Jeremy Hadfield、David Hershey、Julius Tarng、Xiaoyi Zhang、Barry Zhang、Orowa Sidker、Michael Tingley、Ibrahim Madha、Martina Long 与 Canyon Robbins 对本研究的贡献，同时感谢 Jake Eaton、Alyssa Leonard 与 Stef Sequeira 协助打磨本文。
