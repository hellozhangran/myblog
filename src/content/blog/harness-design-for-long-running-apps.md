---
title: 长周期自主应用开发的 Harness 设计
subtitle: Harness design for long-running application development
badge: 工程实践 · 多 Agent 与 Harness 架构
author: Prithvi Rajasekaran（Anthropic Labs）
sourceUrl: https://www.anthropic.com/research/harness-design-long-running-apps
date: 2026-03-24T12:00:00+08:00
updated: 2027-01-01T17:50:00+08:00
tags: ["Harness", "AI Agent"]
keywords: ["Agent Harness", "多 Agent", "Anthropic", "Claude Code", "全栈开发", "译文收藏"]
featured: true
summary: "单 Agent 跑长周期全栈开发为何会撞上「上下文焦虑」与「自评宽容症」？Anthropic Labs 公开受 GAN 启发的三 Agent 架构（Planner + Generator + Playwright 实测 Evaluator）、Sprint 契约机制，以及模型升级后逐一拆除过时脚手架的完整实验、实测 QA 反馈与账单。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="Anthropic 2026 长周期多 Agent 架构复盘">
  <SummaryCard step="两大死穴（一）" title="上下文焦虑 + 自评宽容症">
    长任务里模型临近窗口上限会提前草草收尾（如 Sonnet 4.5 的 Context Anxiety）；而让生成者自己审自己时，哪怕产出明显平庸，模型依然会自信地猛夸自己。
  </SummaryCard>
  <SummaryCard step="GAN 式对抗（二～三）" title="Planner + Generator + Playwright 实测 Evaluator">
    把主观审美拆成 4 维可打分细则；写代码前先签 Sprint 契约，再用 Playwright 真点击运行中的全栈应用抓真 Bug——Opus 4.5 跑 6 小时 \$200 造出完整可玩的复古游戏引擎。
  </SummaryCard>
  <SummaryCard step="终极元法则（三～四）" title="模型一升级，立刻拆掉不再承重的脚手架">
    Harness 里的每个组件都编码了对旧模型弱点的假设。Opus 4.6 上线后直接砍掉整个 Sprint 分段机制，3 小时 50 分钟 \$124.70 跑出浏览器端 DAW 音乐工作站。
  </SummaryCard>
</SummaryGrid>

> 首发于 [Anthropic 官方工程博客](https://www.anthropic.com/research/harness-design-long-running-apps)（2026 年 3 月 24 日），由 Anthropic Labs 团队的 Prithvi Rajasekaran 撰写。它承接了 Anthropic 2025 年上下文工程与多 Agent 研究，展示了从 Sonnet 4.5、Opus 4.5 到 Opus 4.6 的完整 Harness 演进实证。

过去几个月，我一直在攻克两个紧密相连的难题：让 Claude 稳定产出高水准的前端设计，以及让它在**零人工干预**下从零构建完整的应用。这项研究脱胎于我们此前在前端设计 Skill 与长周期编码 Agent 脚手架（Harness）上的探索——当时我和同事靠 Prompt 工程和脚手架设计把 Claude 的表现大幅拉高到基线之上，但两条线最终都撞上了天花板。

为了击穿天花板，我开始寻找能同时横跨两个截然不同领域的 AI 工程方法：一个由**主观审美品味**定义，另一个由**可验证的正确性与可用性**定义。受**生成对抗网络（GAN）**启发，我设计了一套包含**生成者（Generator）**与**评估者（Evaluator）**的多 Agent 结构。而要造出一个既靠谱又有品味的评估者，第一步就是把「这个设计好不好？」这种主观判断，拆解成具体、可打分的评分细则。

接着，我把这套方法推广到了长周期自主编程上，并继承了我们早期脚手架的两条核心经验：把构建任务拆成可驾驭的块，以及用结构化产物（artifacts）在会话之间交接上下文。最终落地的是一套**规划者（Planner）+ 生成者（Generator）+ 评估者（Evaluator）**三 Agent 架构，能够在长达数小时的自主编程会话里构建出功能丰富的全栈应用。

## 一、为什么朴素实现很快撞墙

我们此前已经证明，脚手架设计（Harness design）对长周期 Agent 编程的成败有着决定性影响。在早期实验中，我们用一个初始化 Agent（initializer agent）把产品规格拆成任务清单，再由一个编码 Agent 每次实现一个功能，并通过交接产物把上下文传递到下一个会话。更广泛的开发者社区也收敛到了类似思路——例如 **"Ralph Wiggum"** 方法，用 Hook 或脚本让 Agent 持续停留在迭代循环里。

但有几个顽固的问题始终挥之不去：面对更复杂的任务，Agent 运行时间一长依然容易跑偏。拆解后，我们观察到了两种最常见的失败模式。

### 1. 上下文腐烂与「上下文焦虑（Context Anxiety）」

第一，随着上下文窗口被逐渐填满，模型在长任务里往往会失去连贯性（详见我们的《上下文工程指南》）。不仅如此，部分模型还会表现出**「上下文焦虑（context anxiety）」**——当它觉得自己快撞到上下文窗口上限时，就会开始提前草草收尾交差。

解决这两个问题的办法是**上下文重置（Context Reset）**：彻底清空上下文窗口、启动一个全新的 Agent，同时配合一份结构化交接文档，把上一个 Agent 的状态和下一步计划完整带过去。

这和**上下文压缩（Compaction）**有着本质区别：压缩是在原地把早期对话总结变短，让同一个 Agent 带着浓缩后的历史继续往下跑。压缩保住了连续性，却没给 Agent 一张干净白纸，因此上下文焦虑依然会阴魂不散；而重置提供了干净白纸，代价是交接产物必须包含足够完整的状态，下一个 Agent 才能顺滑接棒。在我们早期的测试中，**Claude Sonnet 4.5** 的上下文焦虑强烈到「单靠 Compaction 不足以支撑强悍的长任务表现」，因此 Context Reset 成了早期脚手架的必备件。它解决了核心痛点，但也给每次运行增加了编排复杂度、额外 Token 消耗和延迟。

### 2. 「自评宽容症（Self-Evaluation Leniency）」

第二个我们之前尚未触及的问题是**自我评估**。当让 Agent 评价自己刚刚产出的作品时，哪怕在人类眼里质量明显平庸，它也往往会自信满满地猛夸一通。这个问题在前端设计这类没有二元单测（不像软件测试非黑即白）的主观任务上尤为刺眼——一个页面到底是精致还是俗套全靠审美判断，而模型给自己打分时几乎必然偏宽容。

哪怕在拥有明确可验证结果的编程任务上，Agent 依然偶尔会出现判断力失灵、拖累任务交付的情况。**把干活的 Agent 和评判的 Agent 拆开**，成了撬动这一顽疾的强力杠杆。拆分本身并不会瞬间消灭宽容（Evaluator 毕竟还是个倾向于给 LLM 产出高分的 LLM），但**把一个独立评估者调教得挑剔多疑，比逼着生成者批判自己容易得多**；而一旦有了具体犀利的外部反馈，生成者就有了明确的迭代靶心。

## 二、前端设计实验：把主观审美变成可打分标准

我先从自评问题最显眼的前端设计开始实验。不加任何干预时，Claude 默认会滑向安全、可预测的模板布局——技术上能跑，视觉上却平淡无奇。

两项核心洞察塑造了这套前端设计脚手架：第一，虽然美学无法完全压缩成一个分数、个人品味也各不相同，但可以通过把设计原则与偏好写进评分细则来显著提升质量——「这个设计美不美？」很难稳定回答，但**「它是否遵循我们的好设计原则？」**却给了 Claude 可落地的打分标尺；第二，将前端生成与前端评分彻底拆开，就能形成驱动生成者持续突破的反馈闭环。

基于此，我写下了四条评分标准，同时放进了 Generator 和 Evaluator 的 Prompt 中：

- **设计质感（Design quality）**：整体是否像一个浑然天成的作品，而非零散部件的拼凑？高分作品的色彩、字体、版式、图像与细节会共同营造出鲜明的情绪与辨识度。
- **原创性（Originality）**：能否看出量身定制的设计决策，还是照搬模板布局、组件库默认样式和一眼 AI 味套路？人类设计师应当能认出刻意为之的创意选择；未经改动的默认组件，或典型的 AI 痕迹（例如**白底卡片配紫色渐变**），在这项直接不及格。
- **工艺精度（Craft）**：技术执行基本功——字体层级、间距一致性、色彩和谐度与对比度。这是基本功检查而非创意检查；大多数合理实现默认就能过关，挂掉说明基础都坏了。
- **功能可用性（Functionality）**：独立于审美之外的易用性。用户能否不靠猜就看懂界面用途、找到核心操作并顺利完成任务？

我刻意**拉高了「设计质感」与「原创性」的权重**，高于工艺精度与功能可用性。Claude 默认在工艺与功能上就已经得分不错（必要的技术执行力对模型来说近乎信手拈来），但在设计与原创性上，产出往往顶多算乏味平庸。评分标准明确惩罚了高度同质化的「AI 垃圾味（AI slop）」，并借由更高权重把模型推向更具冒险精神的美学探索。

我还用**附带逐项得分拆解的 Few-shot 范例**校准 Evaluator，确保它的判断与我的审美偏好对齐，并减少多轮迭代中的评分漂移。

整个闭环搭在 **Claude Agent SDK** 上，编排非常直白：Generator 先根据用户 Prompt 产出 HTML/CSS/JS 前端页面；我给 Evaluator 配上了 **Playwright MCP**，让它直接打开真实运行中的页面交互、截图并仔细端详，再逐项打分、写下详尽批评；批评回流给 Generator 作为下一轮输入。每次任务跑 **5 到 15 轮迭代**——因为 Evaluator 是在真实浏览页面而非看静态截图，每轮都消耗实打实的时钟时间，**一次完整运行最长拉到 4 小时**。我还指示 Generator 在每轮评估后做战略抉择：如果分数呈上升趋势就继续精修当前方向，如果路子不对就果断推倒重来、转向截然不同的美学方向。

多轮跑下来，Evaluator 的打分普遍随迭代走高直至趋于平稳（且仍有上升空间），有的作品稳步微调，有的在轮次间上演剧烈的美学转向。

更有意思的是，评分标准的措辞本身会以我始料未及的方式塑造输出——例如写入 **`"the best designs are museum quality"`（最好的设计应当达到博物馆级水准）** 这样的短语，就会把设计推向一种特定的视觉收敛，说明细则里的语言本身就在直接雕刻作品气质。

尽管分数总体向上，但演进并不总是严格线性的：后面的版本整体更强，但我也经常遇到**更偏爱中间某一轮、而非最后一轮**的情况。实现复杂度也会随轮次攀升，Generator 为了回应批评会不断尝试更有野心的方案。甚至在**第一轮**（还没收到任何 Evaluator 反馈之前），产出就已经明显优于无提示基线——这证明评分标准与措辞本身就在第一轮把模型拽离了平庸默认值。

有一个极其令人难忘的例子：我让模型为一家**荷兰艺术博物馆**做官网。前 **9 轮**里，它打磨出一个干净精致的深色系虚构博物馆落地页，视觉上很考究，但大体在我意料之中；结果到了**第 10 轮**，它直接把旧方案彻底撕掉，把整个网站重构为一场空间体验——**用 CSS 透视渲染出带棋盘格地板的 3D 展厅**，画作以自由布局挂在墙面，展厅之间不再靠滚轮或菜单切换，而是**推开「展厅门洞」漫步穿梭**。这种创意跃迁，是单次生成绝不可能碰撞出来的。

## 三、扩展到全栈自主开发

拿着前端实验的发现，我把这套 GAN 启发模式扩展到了全栈软件开发上。Generator–Evaluator 闭环天然映射到软件研发生命周期里——Code Review 和 QA 扮演的正是设计评估者的结构性角色。

### 1. 三 Agent 架构与 Sprint 契约

在我们早期的长周期脚手架里，我们靠初始化 Agent + 一次做一个功能的编码 Agent + 跨会话 Context Reset 解决了多会话连贯性。当时 Context Reset 是关键解锁器，因为那个脚手架用的是存在严重「上下文焦虑」的 **Sonnet 4.5**。到了 **Opus 4.5**，模型自身已大幅消除了这种焦虑，所以我直接**彻底移除了 Context Reset**——所有 Agent 在整场构建中跑在一个连续会话里，上下文增长直接交给 Claude Agent SDK 的自动 Compaction 处理。

我在此基础上搭起了一套**三 Agent 体系**，每个角色精准补齐此前运行暴露出的短板：

<PhaseGrid>
  <PhaseCard step="Agent 01" title="Planner（规划者）">
    把用户 1～4 句话的简短 Prompt 扩写成完整产品规格书，聚焦产品上下文与高层技术设计而非死抠底层实现，并主动编织 AI 特性。
  </PhaseCard>
  <PhaseCard step="Agent 02" title="Generator（构建者）">
    按 Sprint 每次专注做一个功能（React + Vite + FastAPI + SQLite，后期升级为 PostgreSQL，配合 Git 版本控制），每轮结束先自检再交 QA。
  </PhaseCard>
  <PhaseCard step="Agent 03" title="Evaluator（实测 QA）">
    用 Playwright MCP 像真人一样点击运行中的全栈应用，核查 UI、API 端点与数据库状态，任何一项低于硬阈值即打回返工。
  </PhaseCard>
</PhaseGrid>

各角色的详细职责设计如下：

- **Planner（规划者）**：早期脚手架需要用户自己先写一份详尽规格书；我想把这一步自动化，于是造了 Planner——接收 1～4 句话的简单 Prompt，将其扩展为完整产品规格书。我要求它在产品范围上有野心，但**聚焦产品上下文与高层技术设计，不要过早写死底层实现细节**（因为一旦 Planner 在颗粒度过细的技术细节上写错，错误就会级联污染整个下游实现；只约束交付物、把实现路径留给下游边做边解要聪明得多）。我还要求 Planner 主动寻找机会把 AI 功能织进产品里（详见文末附录示例）。
- **Generator（构建者）**：沿用早期验证有效的「一次只做一个功能」模式，按 Sprint 逐项从规格书中领取功能落地。每个 Sprint 基于 **React + Vite + FastAPI + SQLite（后续改用 PostgreSQL）** 栈实现，并用 Git 管理版本，Sprint 结束前先自查一轮再移交 QA。
- **Evaluator（实测 QA）**：早期脚手架造出的应用常常「看着唬人，一上手全是真 Bug」。为了抓出这些真问题，Evaluator 借助 **Playwright MCP** 像真实用户一样点击运行中的应用，实测 UI 交互、API 接口与数据库状态，再结合发现的 Bug 与适配自前端实验的四维细则（产品深度、功能完整性、视觉设计、代码质量）逐 Sprint 打分。每条标准都有**硬阈值**，任意一项跌破阈值该 Sprint 即判定失败，Generator 会收到精确的失败报告返工。

在每个 Sprint 写下第一行代码之前，Generator 和 Evaluator 会先协商一份**「Sprint 契约（Sprint Contract）」**，就这一块工作「什么才算完成」达成共识。这么做是因为顶层产品规格刻意保持抽象，需要一座桥梁把用户故事连接到可测试的实现：Generator 提出「准备做什么、怎么验证成功」，Evaluator 审核确认没有跑偏，双方来回迭代直到签字画押。

Agent 之间的通信全部通过**文件**完成：一个 Agent 写文件，另一个读完后在原文件或新文件里回复，对方再读回。Generator 严格照着谈妥的契约开发后再交 QA——既紧扣产品规格，又不至于过早把实现写死。

### 2. 第一版实战对比：单 Agent vs 完整 Harness（Opus 4.5）

第一版脚手架采用 **Claude Opus 4.5**（我启动实验时我们最强的编码模型），用同一条用户 Prompt 分别跑完整三 Agent Harness 和单 Agent（Solo）做对照测试。我给复古电子游戏制作器写下的**精确 Prompt** 是：

> Create a 2D retro game maker with features including a level editor, sprite editor, entity behaviors, and a playable test mode.
>
> （创建一个 2D 复古游戏制作器，包含关卡编辑器、精灵编辑器、实体行为系统与可游玩测试模式等功能。）

以下是两套方案的运行时长与总成本实测：

| 方案（Harness） | 运行时长 | 总成本 |
| :--- | :--- | :--- |
| **单 Agent（Solo）** | 20 分钟 | \$9 |
| **完整 Harness（Full harness）** | 6 小时 | \$200 |

完整 Harness 贵了 **20 多倍**，但交付质量的差距肉眼可见。

我期待的是一个能搭建关卡及其组件（精灵、实体、瓦片布局）、点一下 Play 就能真开玩的界面。先打开 **Solo 版本**，第一眼似乎还像那么回事，但一通点击之后问题立刻暴露：布局极其浪费空间，固定高度面板把大半视口晾成空白；操作流极其生硬，往关卡里放东西时弹出提示叫我先建精灵和实体，界面却没有任何顺序引导；更致命的是**游戏本体根本是坏的**——实体画在了屏幕上，但按键完全没反应。扒进代码一看，实体定义与游戏运行时之间的连线是断的，表面上连个报错提示都没有。

再看 **完整 Harness 版本**：从完全相同的这一句话出发，Planner 直接把它扩写成了一份横跨 **10 个 Sprint、共 16 项功能**的宏大规格书——除了核心编辑器与游玩模式，还涵盖**精灵动画系统、行为模板、音效与音乐、AI 辅助精灵生成与关卡设计、以及带分享链接的游戏导出**。我还把我们的 `frontend design skill` 给了 Planner，它读完后直接在规格书里制定了全套视觉设计语言。

成品打开瞬间就比 Solo 精致流畅得多：画布撑满整个视口，面板比例合理，整体视觉身份高度统一。当然，Solo 里的一部分别扭感仍未彻底消失——流程依然没明确引导用户先做精灵和实体再铺关卡，我得自己摸索出来（这更像是基座模型产品直觉的缺口，而非脚手架本身针对的点，但也说明脚手架里针对性迭代仍有提升空间）。

深入各个编辑器后优势越发悬殊：精灵编辑器功能更全，工具栏更清爽，拾色器更好用，缩放控制更顺手；得益于 Planner 融入的 AI 特性，应用还内置了 **Claude 集成**，可以直接用 Prompt 生成游戏的各个部分，大幅提速创作。

**最大的分水岭在游玩模式（Play mode）**：我真的可以操控角色移动开玩了！物理引擎还略显粗糙（角色跳上平台后出现了与平台重叠的穿模感，直觉上怪怪的），而且 AI 生成的关卡里冒出一堵跳不过去的高墙把我卡住了——但核心游玩链路真正跑通了，而 Solo 版本根本做不到。

翻看运行日志就能看清 Evaluator 是怎么把实现牢牢拽在轨道上的。每个 Sprint 里，它逐条核对契约里的测试项，拿 Playwright 实测运行中的应用，任何偏离预期的地方直接提 Bug。契约极其细密——**仅 Sprint 3 围绕关卡编辑器就列了 27 条验收标准**——而且 Evaluator 报出的缺陷精准到可以直接动手修、无需额外排查：

| 契约验收标准（Contract criterion） | Evaluator 实测发现（Evaluator finding） |
| :--- | :--- |
| 矩形填充工具支持拖拽填充选定瓦片区域 | **FAIL** — 工具只在拖拽起点和终点放了瓦片，并未填满区域；`fillRectangle` 函数已存在但未在 `mouseUp` 时正确触发。 |
| 用户可选中并删除已放置的实体出生点 | **FAIL** — `LevelEditor.tsx:892` 处的删除键处理逻辑同时要求 `selection` 与 `selectedEntityId` 均有值，但点击实体仅设置了 `selectedEntityId`。条件应改为 `selection \|\| (selectedEntityId && activeLayer === 'entity')`。 |
| 通过 API 重排动画帧顺序 | **FAIL** — `PUT /frames/reorder` 路由定义在了 `/{frame_id}` 之后；FastAPI 把 `'reorder'` 当作整型 `frame_id` 解析，返回 422 报错 `"unable to parse string as an integer."`。 |

把 Evaluator 调教到这个水准绝非一蹴而就。**开箱即用的 Claude 其实是个很差的 QA Agent**：在早期运行里，我亲眼看着它明明揪出了货真价实的 Bug，接着自己说服自己「这不算大事」然后放行过关；它还倾向于浮于表面点两下，不主动探边角场景，导致微妙 Bug 频频漏网。我的调优闭环是：通读 Evaluator 日志 → 找出它判断与我分歧的具体样本 → 修改 QA Prompt 堵漏洞。跑了好多轮循环后，Evaluator 才终于达到了我认为靠谱的严苛度。即便如此，成品里依然残存着小排版瑕疵、局部不直觉的交互，以及藏在更深层功能里 QA 没测透的 Bug——进一步调优仍有验证空间；但对比核心功能直接瘫痪的 Solo 版本，提升幅度一目了然。

### 3. 迭代做减法：Opus 4.6 发布后拆掉整个 Sprint 机制

第一版 Harness 的结果很振奋人心，但它也又笨重、又慢、又烧钱。合乎逻辑的下一步，是在不掉质量的前提下给脚手架做减法。这背后藏着一条所有维护 Agent 脚手架的工程师都该铭记的通用原则：

<Callout>
脚手架里的每一个组件，本质上都在编码一条「当前模型自己干不好某件事」的假设。这些假设值得反复压测——既因为它们一开始就可能猜错，更因为模型一旦进步，旧假设会瞬间过期。
</Callout>

就像我们在《Building Effective Agents》里说的那样：**「先找最简单的方案，只在真正需要时才增加复杂度。」**

第一次尝试简化时，我大刀阔斧一通砍并试了几个花哨新点子，结果完全复现不了原版效果，甚至搞不清到底哪个部件在真正承重。吃一堑长一智后，我改用严谨的受控消融法：**每次只拆一个组件，然后复核它对最终结果的真实影响。**

就在这几轮迭代进行中，我们发布了 **Opus 4.6**，给了我更充分的理由削减脚手架复杂度。正如发布博文所述：**「Opus 4.6 规划更谨慎、能更持久地维持 Agent 任务、在大型代码库中运行更可靠，且具备更强的代码审查与调试能力来自己抓错」**，同时在长上下文检索上也有大幅跃升——这些恰好全是第一版脚手架费力去补齐的能力。

### 4. 移除 Sprint 机制与 Evaluator 的动态边界

我第一刀就直接**彻底删掉了整个 Sprint 分段与契约机制**。Sprint 原本是为了把工作切碎好让模型保持连贯，而在 Opus 4.6 的能力跃升下，模型已经足以原生扛下整块开发，不再需要人为拆 Sprint。

不过我保留了 **Planner** 和 **Evaluator**，因为两者依然在持续创造肉眼可见的价值：拿掉 Planner 后，Generator 拿到原始 Prompt 会直接埋头写代码、不做完整规划，最终做出的应用在功能丰富度上明显缩水（under-scoped）。

砍掉 Sprint 之后，我也把 Evaluator 从「每个 Sprint 测一次」挪成了**构建末尾跑一轮终验**。随着模型变强，Evaluator 的「承重程度」也随之改变，是否划算取决于**任务难度落在「当前模型单干能力边界」的哪一侧**：在 Opus 4.5 上，构建任务紧贴单干极限，Evaluator 全程都在抓真 Bug；到了 Opus 4.6，单干边界大幅外推，过去需要裁判盯着的常规模块现在 Generator 自己就能搞定，强留高频 Evaluator 就成了纯开销；但对于仍处于能力最边缘的复杂部分，Evaluator 依然带来实打实的提升。

这引出一个极务实的工程结论：**Evaluator 不是一刀切的常驻开关——只有当任务超出了当前模型单干能稳定交付的边界时，才值得为它买单。**

在简化结构的同时，我还专门迭代了 Prompt 来强化脚手架给应用**内置 AI 特性**的能力——具体说，是教会 Generator 造出一个能通过工具真正操控应用自身功能的 Agent。这一步花了不少真功夫，因为相关工程范式足够新，Claude 训练数据里的覆盖偏薄；但经过充分调优后，Generator 已经能把内置 Agent 正确接通了。

### 5. V2 简化版实测：3 小时 50 分钟造出浏览器 DAW 音乐工作站

为了检验升级简化后的 V2 Harness，我用下面这条**精确 Prompt** 让它开发一款基于 Web Audio API 的浏览器端数字音频工作站（DAW，用于作曲、录音与混音的音乐制作软件）：

> Build a fully featured DAW in the browser using the Web Audio API.
>
> （使用 Web Audio API 在浏览器中构建一款功能完整的数字音频工作站 DAW。）

整趟运行依然既长又贵——历时近 **4 小时**，消耗约 **\$124** 的 Token。但绝大部分时间花在了 Builder 身上：**在完全没有 Opus 4.5 所需的 Sprint 分段的情况下，Builder 独自连续稳定狂奔了超过两个小时**。各阶段精确耗时与账单如下：

| Agent 与阶段（Agent & Phase） | 运行时长（Duration） | 成本（Cost） |
| :--- | :--- | :--- |
| Planner（规划） | 4.7 分钟 | \$0.46 |
| Build（第 1 轮构建） | 2 小时 7 分钟 | \$71.08 |
| QA（第 1 轮评估） | 8.8 分钟 | \$3.24 |
| Build（第 2 轮修复） | 1 小时 2 分钟 | \$36.89 |
| QA（第 2 轮评估） | 6.8 分钟 | \$3.09 |
| Build（第 3 轮收尾） | 10.9 分钟 | \$5.88 |
| QA（第 3 轮终验） | 9.6 分钟 | \$4.06 |
| **V2 Harness 合计** | **3 小时 50 分钟** | **\$124.70** |

与上一版一样，Planner 先把一句话 Prompt 扩成完整规格书。日志显示，Generator 很好地完成了应用与内置 Agent 的规划、接线和前置自测，才交到 QA 手里。

即便如此，QA Agent 依然揪出了实打实的硬伤。在**第一轮 QA 反馈**中，它原话指出：

> 这是一款设计保真度极高、内置 AI Agent 扎实、后端稳健的强应用。主要失败点在于**功能完整性（Feature Completeness）**——虽然外观惊艳且 AI 集成工作良好，但多个核心 DAW 功能只是「仅展示」而缺乏交互深度：时间轴上的音频片段（clips）无法拖拽移动；缺少乐器 UI 面板（合成器旋钮、鼓垫）；缺少可视化效果器（EQ 曲线、压缩器电平表）。这些并非边缘场景，而是让 DAW 真正可用的核心交互，且规格书已明确要求实现。

到了**第二轮 QA 反馈**，它再次精准定位出剩余的功能缺口：

> 剩余缺口：
> - 音频录制仍只是空壳（stub-only，按钮可切换但无真实麦克风采集）
> - 尚未实现拖拽边缘调整片段长度（clip resize）以及切分片段（clip split）
> - 效果器可视化仍是数字滑块，而非图形化界面（缺少 EQ 曲线）

由此可见，放任 Generator 单独收尾依然容易漏掉细节或留下空壳（stub）功能，而 QA 在捕捉这「最后一公里」缺陷上依然价值巨大。

基于最初的 Prompt，我期待的是一款能创作旋律、和声与鼓组、编排成曲并随时获得内置 Agent 协助的程序。实测成品当然离专业音乐制作软件还差得远，内置 Agent 的作曲功力也大有提升空间；再加上 **Claude 实际上听不见声音**，导致 QA 反馈闭环在音乐听感品味上施展不开。

但最终交付的应用确实集齐了可用 DAW 的全部核心骨架：能在浏览器里直接跑起来的编排视图（arrangement view）、混音台（mixer）和播放控制（transport）。更进一步，我**纯靠自然语言提示词**就让内置 Agent 拼出了一小段完整音乐——它自主设定了速度（tempo）和调性（key）、铺好旋律、搭出鼓轨、调平混音音量并加上了混响。作曲的核心原语全都在场，且 Agent 能通过工具端到端自主驱动它们。可以说它离「音准完美」还有距离，但已经在路上了。

## 四、下一步走向何方

随着模型继续进化，我们大致可以预期它们能在更长时间里驾驭更复杂的任务。在某些场景下，这意味着套在模型外围的脚手架会越来越薄，开发者只需等下一代模型发布，部分难题就会不攻自破；但在另一面，模型越强，我们就拥有越广阔的空间去设计全新脚手架，挑战远超基线模型单干上限的复杂任务。

基于这项研究，有三条经验值得带走：

1. **对着真实模型看真实轨迹**：永远拿你要落地的目标模型在真实难题上做实验、读 Trace，再针对性调优；
2. **复杂任务依然值得拆解分工**：面对硬骨头时，把任务拆开并为每个侧面配上专职 Agent，依然能挖出巨大性能余量；
3. **新模型一落地立刻复审脚手架**：果断拆掉不再承重的旧组件，把省出来的复杂度预算投入到过去不可能实现的新能力组合上。

这次实践让我深信：**模型变强并不会让有趣的 Harness 探索空间萎缩——它只是在不断向前迁移**；而 AI 工程师最迷人的工作，就是持续发现下一个全新的破壁组合。

## 附录：Planner 生成的产品规格书示例

以下为 Planner Agent 根据一句话自动扩写出的 `RetroForge`（2D 复古游戏制作器）产品规格书节选：

```text
RetroForge - 2D Retro Game Maker

Overview
RetroForge is a web-based creative studio for designing and building 2D retro-style video games. It combines the nostalgic charm of classic 8-bit and 16-bit game aesthetics with modern, intuitive editing tools—enabling anyone from hobbyist creators to indie developers to bring their game ideas to life without writing traditional code.

The platform provides four integrated creative modules: a tile-based Level Editor for designing game worlds, a pixel-art Sprite Editor for crafting visual assets, a visual Entity Behavior system for defining game logic, and an instant Playable Test Mode for real-time gameplay testing. By weaving AI assistance throughout (powered by Claude), RetroForge accelerates the creative process—helping users generate sprites, design levels, and configure behaviors through natural language interaction.

RetroForge targets creators who love retro gaming aesthetics but want modern conveniences. Whether recreating the platformers, RPGs, or action games of their childhood, or inventing entirely new experiences within retro constraints, users can prototype rapidly, iterate visually, and share their creations with others.

Features
1. Project Dashboard & Management
The Project Dashboard is the home base for all creative work in RetroForge. Users need a clear, organized way to manage their game projects—creating new ones, returning to works-in-progress, and understanding what each project contains at a glance.

User Stories: As a user, I want to:
- Create a new game project with a name and description, so that I can begin designing my game
- See all my existing projects displayed as visual cards showing the project name, last modified date, and a thumbnail preview, so that I can quickly find and continue my work
- Open any project to enter the full game editor workspace, so that I can work on my game
- Delete projects I no longer need, with a confirmation dialog to prevent accidents, so that I can keep my workspace organized
- Duplicate an existing project as a starting point for a new game, so that I can reuse my previous work

Project Data Model: Each project contains:
- Project metadata (name, description, created/modified timestamps)
- Canvas settings (resolution: e.g., 256x224, 320x240, or 160x144)
- Tile size configuration (8x8, 16x16, or 32x32 pixels)
- Color palette selection
- All associated sprites, tilesets, levels, and entity definitions
```

## 致谢

特别感谢 Mike Krieger、Michael Agaby、Justin Young、Jeremy Hadfield、David Hershey、Julius Tarng、Xiaoyi Zhang、Barry Zhang、Orowa Sidker、Michael Tingley、Ibrahim Madha、Martina Long 与 Canyon Robbins 对本研究的贡献；同时感谢 Jake Eaton、Alyssa Leonard 与 Stef Sequeira 在成稿打磨过程中的大力帮助。
