---
title: Uber 如何评测每月 100 万次 Agent Skill 调用
subtitle: How Uber Evals 1 Million Agent Skill Invocations a Month
badge: 工程实践 · Agent Skill 架构与评测
author: Mager、Jason Varbedian、Uday Kiran Medisetty（Uber Engineering）
sourceUrl: https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/
date: 2026-11-24T10:00:00+08:00
updated: 2026-12-01T09:30:00+08:00
tags: ["Evals", "AI Agent"]
keywords: ["Agent Skills", "Uber", "Evals", "Code Mode", "AI 工程效能"]
featured: true
summary: "Uber 内部共享 Skill 市场一年从 1 个涨到 5,000+ 个、月调用超 100 万次。本文系统披露 Uber 如何用统一 CLI、三阶段按需加载、轨迹 Eval、消融实验、Code Mode 降本与 Agent 自报 Papercut 飞轮，把 Skill 做成工业级基础设施。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="5,000+ Skill · 月均 100 万次调用实战">
  <SummaryCard step="分发与治理" title="单 Git 仓 + 三层分级 + 统一 CLI">
    用 Domain / Core / Always-on 三级准入控制质量；通过自研 CLI `aifx` 一次配置同步到 Claude Code、Codex、OpenCode、Cursor 等全部客户端。
  </SummaryCard>
  <SummaryCard step="质量与评测" title="Spec 先行 + 轨迹 Eval + 消融减词">
    5% 黄金用例 + 80% 真实 Prompt 轨迹评测 + 15% 人工评审，全在干净沙盒跑；用「有 vs 无 Skill」盲评做消融实验，模型变强就给 Skill 瘦身甚至退役。
  </SummaryCard>
  <SummaryCard step="降本与自愈" title="Code Mode 省 5–7 万 Token + Papercut 飞轮">
    禁用 `.mcp.json` 全量灌工具定义，改用确定性脚本；常驻 `log-papercut` 让 Agent 踩坑后自己提结构化 Bug 单，3 个月提数千单、修数百个暗坑。
  </SummaryCard>
</SummaryGrid>

> 原文发布于 [Uber Engineering 官方博客](https://www.uber.com/us/en/blog/optimizing-ubers-agent-skills/)，并由 `@UberEng` 同步发布于 X。

一个 Skill 本质上是一份 Markdown 文件，用来教会 AI Agent 把一件具体的活干好——比如提一个 Pull Request、查指标数仓，或者起草一份每周销售汇报。Skill 是 Uber「软件工厂（software factory）」的核心积木之一。

在短短一年内，Uber 内部共享的 Skill 市场从 2025 年 10 月的 **1 个**爆发增长到超过 **5,000 个**；数千名员工亲手写过 Skill，Agent 在单月内调用 Skill 的次数突破 **100 万次**。

在企业级规模下，Skill 的管理、质量、成本效率与跨端分发会冒出一整套全新挑战。这篇文章写给正在全公司铺开 Agent 的团队，完整分享我们如何把 Skill 工程化，以及如何让 Agent 反过来帮我们打磨 Skill。

## 一、什么是 Skill？三阶段按需加载架构

Skill 就是一条工作流——正如行业常说的：**「企业的原子单位就是工作流。」** 一个 Skill 封装一套具体流程：一份运维手册（runbook）、一个团队的协作 SOP，或者专家平时手工做的一项任务。它可以短到改一条 Linear 工单，也可以长到做一次完整的线上根因排查。

在磁盘上，一个 Skill 就是一个目录：核心文件 `SKILL.md` 包含名称、描述与操作正文，目录下还可以附带脚本和参考文档。Agent 分**三个阶段**按需加载它，确保即便库里有几千个 Skill，常驻上下文的开销也极低：

<PhaseGrid>
  <PhaseCard step="阶段 01 · 常驻加载" title="名称 + 描述（约 100 Token）">
    永远留在上下文里，Agent 仅凭这段简短描述判断是否需要触发该 Skill。
  </PhaseCard>
  <PhaseCard step="阶段 02 · 触发加载" title="SKILL.md 正文（严控 500 行内）">
    只有当 Agent 决定调用该 Skill 时，才把指令正文读入上下文。
  </PhaseCard>
  <PhaseCard step="阶段 03 · 按需加载" title="脚本与参考资料">
    只有执行到具体依赖它们的步骤时，才去读取对应脚本或参考文件。
  </PhaseCard>
</PhaseGrid>

## 二、企业级分发：治理 5,000 个 Skill 的混乱

我们把所有 Skill 收口到了一个统一的地方，让员工无论在哪个 Agent 里都能随手加载。实践证明最佳载体就是**一个统一的 Git 仓库**——版本控制天然自带 Owner 归属、Code Review 流程和完整变更历史。

### 三级市场分级：Always-On、Core 与 Domain

我们的目标是「既让每个团队写 Skill 毫无阻力，又给所有人默认配好一套精选高质量工具」。为此，我们把市场切成三层，Skill 往上晋级时，对质量与效率的要求逐级拉高（晋级必须过 Eval 和质量门禁）：

<StageList>
  <StageItem num="01" title="Domain（业务域层）" en="团队自治 · 快速试错">
    任何团队都能开辟自己的目录并指定审核人，只要 1 位同组同事批准 + CI 通过即可发布，无需等中台排队。
  </StageItem>
  <StageItem num="02" title="Core（核心层）" en="跨团队复用 · 平台把关" highlight>
    被广泛复用的 Skill 会晋升到这里。它们有专人维护、有完整测试，每次改动都由平台团队亲自评审。
  </StageItem>
  <StageItem num="03" title="Always-on（全局默认层）" en="约 100 个高频 Skill · 开箱即用" highlight>
    覆盖 PR、Code Review、工具访问、数据分析与聊天协作，新员工第一次打开 Agent 就自带全套能力。
  </StageItem>
</StageList>

### 一键跨端安装：`aifx` 统一 CLI

支持多种不同的 Agent 是我们的既定策略——工程师可以根据任务挑最趁手的工具（Claude Code、Codex、OpenCode、Cursor 以及内部自研 Agent），但代价是每家的 Skill 定义与安装方式各不相同。

我们打造了一个名为 **`aifx`** 的统一命令行工具，包揽 Agent 启动、账号登录、Skill 管理、MCP 调用与可观测性配置。运行 `aifx plugin add data-analyst` 可安装一组打包好的 Skill 插件，运行 `aifx skill add analyze` 可安装单个 Skill。

`aifx` 把选择写进统一配置文件，并在启动任意 Agent 时按 **6 层优先级自动合并配置**（公司默认 → 团队/项目 → 仓库 → 工作目录 → 个人 → 本地覆盖），且遵循「后层只增不减」原则——这样每个代码仓库都能声明全员必备的插件，工程师在 Claude Code、Codex 和 OpenCode 之间切换时，手头的 Skill 始终保持一致。

### 发现与度量：让好 Skill 浮出水面

当库里有 5,000 多个 Skill 时，「找得到」变得至关重要：
- **用 Skill 找 Skill**：我们内置了 `find-skills`，结合 Eval 分数与调用频次算出「Skill 质量分」，按场景推荐并安装。借助内部上下文图谱，任何员工都可以直接问：**「把我同组同事都在用、但我还没用过的 Skill 找给我。」**
- **基于 OpenTelemetry 的隐私安全埋点**：通过 Agent Hooks 在会话启动、工具调用时上报事件，记录 Skill 名称、版本、以及是「Agent 自主触发」还是「用户手动敲命令」（绝不上报 Prompt 原文与文件内容）。据此为每个 Skill 算出 **12 项核心指标**（活跃用户、留存、单次成本、耗时、报错率等），汇总到作者工具 **Skill Workshop** 的看板中。

## 三、永无止境的质量攻坚：Spec、Linter、Eval 与消融实验

Skill 构建出的工作流往往要跑在千差万别的上下文、不同 Agent 底座和需要人类主观判断的复杂领域里。我们为此打造了 **Skill Workshop**（插件 + Web 应用），用科学评测驱动 Skill 的整个生命周期——从编写、测试、上线、按真实轨迹调优，直到模型进化让它不再必要而体面退役。

### 1. Spec 先行，随模型换代重新编译

模型和 Agent 框架变化极快，我们不希望每次换模型都把 Skill 推倒重来。每个 Skill 从一份 **`spec.md`** 起步，写清不变的意图：目标是什么、产出什么、必须/禁止调用哪些工具、面向哪些 Agent 和模型。Skill Workshop 从 Spec 自动编译出 `SKILL.md` 和测试 Prompt；一旦底层模型换代，直接重新编译。

### 2. 把坏味道沉淀进 Skill Linter

我们把线上踩坑经验、论文与官方提示词指南浓缩成了一套非黑即白的自动化 Linter 检查，其中最有用的三条是：

<PillList items={[
  "步骤必须编号，每一步只干一件事，且至少具备一种可验证（含软验证）的方法",
  "每一步给出具体可执行的命令，并在进入下一步前明确检查执行结果",
  "必须包含「错误恢复」章节：列出具体失败现象与修复动作的对照表（只写「重试」直接不通过）"
]} />

### 3. 三段配比 Eval + 干净沙盒防「我电脑能跑」

为了摆脱全靠用户口头反馈，我们给每个 Skill 的 Eval 套件定了清晰的黄金配比：

<PhaseGrid>
  <PhaseCard step="5% · 确定性底线" title="黄金用例（Golden Cases）">
    固定输入 + Mock 工具 + 预期输出，守住基础回归不炸。
  </PhaseCard>
  <PhaseCard step="80% · 核心主体" title="真实 Prompt 轨迹评测">
    回放真实用户 Prompt，不只看最终答案，而是审视「轨迹（Trajectory）」：有没有按正确顺序调用对的工具、查对的表、走对的错误恢复？
  </PhaseCard>
  <PhaseCard step="15% · 主观校准" title="作者人工标注与评审">
    LLM-as-judge 必须靠人工标注集校准，防止裁判只盯格式却漏掉严重幻觉。
  </PhaseCard>
</PhaseGrid>

所有 Eval 都强制跑在三个隔离的云端环境（后台 Agent 平台 Minion、托管沙盒 AES、远程开发机 devpods）。这套「洁净室」抓出了一大堆作者本机隐藏依赖——写死的本地路径、缓存文档、或特定系统命令行工具。

<Callout>
面对非确定性的大模型，通过率在 70%–90% 的 Eval 往往比通过率 100% 的更有价值——100% 全绿通常意味着你的评测题太水，漏掉了答案里真正重要的差异。
</Callout>

### 4. 少即是多：消融实验（Ablation）

我们会在隔离环境中用同一批真实 Prompt 跑对比：**「开这个 Skill」vs「关掉这个 Skill」**，甚至测试**删掉 Skill 里的部分文字**，由盲评裁判选出更好的结果。

结果非常反直觉也极其清晰：
- 绝大多数情况下，Skill 显著提升了成功率并降低了成本——收益最大的是那些**给 Agent 补充「它自己找不到或读不懂的内部知识」**的 Skill（如内部文档入口、数仓查表逻辑）。
- 在一次针对**数仓查询 Skill** 的消融测试中：不用 Skill 的会话多花了 **13% 工具调用**、工具报错数高出 **6 倍**、耗时长了 **31%**；在盲评里，开了 Skill 的回答赢下了 **87%** 的对决。
- 但**随着基础模型越来越强，多余的指令文字反而会拖累表现**。因此必须持续跑消融测试，给旧 Skill 瘦身，甚至果断退役。

## 四、Skill 降本实战：四板斧与「Code Mode」

Skill 虽然能提高成功率，但本身也会吃 Token——指令文本、工具定义和工具返回值一旦进到上下文，后面每一轮对话都要为它们重复买单。

我们通过会话快照前后的成本差值精准核算每个 Skill 的**单次调用成本（Cost per Invocation）**，并把 Skill 效率像软件 KPI 一样交给平台负责人盯盘，靠四大杠杆把成本打了下来：

<GameGrid>
  <GameCard name="杠杆 1 · Code Mode" role="能写代码绝不用 LLM" sub="全面封杀 Skill/插件里自带 .mcp.json 灌工具定义">
    把固定不变的查数、发 Slack、搜代码、发邮件等流程收进确定性脚本，通过统一网关调用并把结果写文件，Agent 只读自己需要的那几行。
  </GameCard>
  <GameCard name="杠杆 2 · 便宜小模型 Worker" role="实测降本 46%" variant="boss" sub="某追踪 Skill 改造后单次成本直降 46%（但须逐个实测验证）">
    Skill 派发独立 subagent 执行查询，小模型干检索、大模型干归因；庞大的工具输出留在 worker 内部，只返回有界摘要，不污染主上下文。
  </GameCard>
  <GameCard name="杠杆 3 · 加载时预执行脚本" role="实测降本 32%" sub="某搜索 Skill 从 4 轮交互压到 3 轮，平均成本降 32%">
    对于体量小且每次必用的基础数据，在 Skill 加载瞬间直接跑脚本把结果注入 Prompt，直接省掉一整轮 LLM 往返。
  </GameCard>
  <GameCard name="杠杆 4 · 把轮询踢出主会话" role="砍掉 1/3 账单" variant="danger" sub="最高消费 Top 20 会话里，约 1/3 预算白烧在轮询通知上">
    把 PR 状态监控等周期性轮询拆到跑便宜模型的后台 Agent，别让满载长上下文的主会话一轮轮白白空转。
  </GameCard>
</GameGrid>

### 为什么「Code Mode」是降本杀手锏？

默认安装的 MCP Server 有个致命开销：它会把每个工具的完整 Schema 定义全塞进每一次模型请求里。当工具超过 100 个时，**用户还没敲一个字，上下文就已经被吃掉了 50,000 到 70,000 Token**。

受 Cloudflare 的 Code Mode 启发，我们把高频工具流改写成统一的实用脚本包，经由 `aifx` 和工具网关调用、结果落盘到文件，彻底免去了预加载海量工具定义的开销。其他业务 Skill 只需按名称引用这些高质量脚本包，同时我们在市场规范里直接**禁止 Skill 和插件携带 `.mcp.json`**。

## 五、持续进化飞轮：让 Agent 自己给自己提 Bug

一个好好的 Skill 可能因为一千种理由突然失效：模型升级改了指令理解偏好、命令行工具改了参数名、或者 Agent 框架换了调度方式。

最奇妙的是：**Agent 自己完全知道什么时候出了鬼**。当它为了一个诡异报错硬磕了 100 轮、撞上一个帮助文档写了但执行时报错的 flag、遇到一个出错却返回退出码 `0` 的命令，或者本该命中却返回空的查询——它能清楚感知到自己在受折磨。

于是我们上线了一个全局常驻 Skill：**`log-papercut`**（Papercut 意为「小割伤 / 体验暗刺」）。任何 Agent 在任何会话里撞到摩擦或暗坑，不需要人吩咐就能自动提一张结构化故障单，写明「试了什么、预期是什么、实际发生了什么、怎么修」。

<LoopStrip items={["Agent 踩坑触发 log-papercut", "自动聚类到 Skill 看板", "人工分诊与根因分析", "修复并跑 Eval 验证", "上线监控防回归后关单"]} />

仅仅 **3 个月**，Agent 们就自己提交了**数千张 Papercut 单**，团队据此修掉了**数百个真实暗坑**，把流程效率和 Token 消耗双双优化了一大截。以下是几个极其经典的真实修坑案例：

- 某个 PR Skill 把 commit message 写进了同一个共享临时文件，导致两个并发会话互相篡改对方的 PR 描述；
- 某个部署 Skill 教 Agent 传 Unix 秒级时间戳，但接口实际要的是毫秒；
- 某个配置查询 Skill 在 key 不存在时既不报错，还悄悄返回了另一个不相关的属性；
- 某个 PR Skill 在没有配置 CI 的仓库里死等 CI 状态，对着同一个 404 一直重试到超时。

与此同时，在 Uber 的自动代码维护工厂（Fawkes）里，我们也把**人类信号**接进了闭环：如果 Agent 维护 Skill 提出来的 PR 挨了人工修改评论或被拒合并，这些失败 PR 会直接沉淀为该 Skill 的新 Eval 考题。

## 六、总结与下一步

Skill 把自然语言真正转化成了可执行的行动与结果。随着调用迈向百万级、基础模型持续变强，我们的重心正从「多写 Skill」转向「Skill 质量与科学评测」：

- **Skill A/B 测试**：支持对核心 Skill 的改动做灰度金丝雀对比评测；
- **按模型家族分别编译**：不同模型家族偏好的措辞与长度已经开始分化，未来将从同一份 Spec 面向不同模型编译出专属 `SKILL.md`；
- **全量运行轨迹索引**：按 Eval 维度索引每次运行的意图、摩擦点与成败，自动发掘最佳实践与隐患；
- **智能推荐与任务路由器（Task Router）**：用户只需在一个入口说出想干什么，系统自动路由到最合适的 Agent、Skill 与上下文。
