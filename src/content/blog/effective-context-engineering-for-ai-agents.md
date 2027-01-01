---
title: AI Agent 高效上下文工程指南
subtitle: Effective context engineering for AI agents
badge: 工程实践 · AI Agent 上下文工程
author: Prithvi Rajasekaran、Ethan Dixon、Carly Ryan、Jeremy Hadfield（Anthropic）
sourceUrl: https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
date: 2025-09-29T12:00:00+08:00
updated: 2027-01-01T17:45:00+08:00
keywords: ["Context Engineering", "Anthropic", "AI Agent", "Agentic Search", "Compaction", "译文收藏"]
featured: true
summary: "为什么大模型研发正在从「提示词工程」全面转向「上下文工程」？Anthropic 应用 AI 团队系统拆解注意力预算与上下文腐烂（Context Rot），并给出系统提示词黄金海拔、Just-in-Time 懒检索以及长周期任务三大核心手段。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="GitHub 近两万次引用的官方正统指南">
  <SummaryCard step="核心原则（一～三）" title="注意力是有限预算，追求最小高信噪比 Token">
    由于 Transformer 的 n² 注意力开销，上下文越长召回越差（Context Rot）。系统提示词要卡在「黄金海拔」，工具集追求最小无重叠，示例贵精不贵全。
  </SummaryCard>
  <SummaryCard step="检索范式切换（四）" title="从全量预检索转向 Just-in-Time Agentic Search">
    与其提前把全部资料切块灌进窗口，不如只保留路径/链接等轻量索引，让 Agent 用 `glob`/`grep` 渐进式按需探索（类似 Claude Code 的混合模式）。
  </SummaryCard>
  <SummaryCard step="长周期三板斧（五）" title="压缩（Compaction）+ 结构化笔记 + 子代理隔离">
    多轮对话靠压缩与清理旧工具输出续命，跨会话里程碑靠外置 `NOTES.md`，宽面调研靠 Subagent 独立窗口消化后再回传 1–2K 精炼摘要。
  </SummaryCard>
</SummaryGrid>

> 首发于 [Anthropic 官方工程博客](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)（2025 年 9 月 29 日），被 GitHub 开源仓库引用逾 19,000 次。2026–2027 年工程演进提示：文末提到的 Compaction 策略在生产中应**尽量晚做、少做**，优先采用不破坏 KV-Cache 的工具结果清理（Tool Result Clearing）与外置文件交接。

在应用 AI 圈盯了几年「提示词工程（Prompt Engineering）」之后，一个新词站上了舞台中央：**上下文工程（Context Engineering）**。用大模型造产品，正越来越少地纠结于「怎么挑词造句写 Prompt」，而越来越多地在回答一个更宏大的问题：**「究竟怎样的上下文配置，最有可能稳定激发出我们期望的模型行为？」**

所谓**上下文（Context）**，指的是从大语言模型采样时塞进去的全部 Token 集合；而**工程问题**在于：面对 LLM 与生俱来的底层限制，如何榨干每一个 Token 的效用，稳定拿到想要的结果。真正驯服 LLM，要求我们学会**「以全局上下文思考（Thinking in context）」**——随时审视模型此刻眼前完整摊开的状态，并预判这个状态会催生出怎样的行为。

这篇文章梳理了这门正在成形的手艺，给出一套更清晰的思维模型，帮你造出更可控、更高效的 Agent。

## 一、上下文工程 vs 提示词工程

在 Anthropic，我们把上下文工程视为提示词工程的自然演进。

<CompareGrid>
  <CompareCard badge="旧范式" title="提示词工程（Prompt Engineering）">
    聚焦于「怎么写好、组织好一段静态指令（尤其是 System Prompt）」，适合早期单轮分类或一次性文本生成任务。
  </CompareCard>
  <CompareCard badge="新范式" title="上下文工程（Context Engineering）" primary>
    面向多轮自主循环、长周期运转的 Agent，研究如何在每一轮推理前动态策展并维护「最优 Token 集合」——涵盖系统指令、工具定义、MCP、外部数据、消息历史与外置记忆。
  </CompareCard>
</CompareGrid>

一个在循环里自主运行的 Agent，每走一步都会产生越来越多「下一轮也许用得上」的新数据，必须不断周期性提纯。上下文工程，正是从这片持续膨胀的信息宇宙中，精准挑选放进有限上下文窗口的艺术与科学。

## 二、为什么上下文工程决定 Agent 上限

尽管 LLM 跑得飞快、窗口越做越大，我们依然观察到：和人类一样，信息超过某个阈值后，模型也会分心和犯糊涂。各种「大海捞针（Needle-in-a-haystack）」基准测试早已揭示了**上下文腐烂（Context Rot）**现象——**随着上下文窗口里的 Token 越来越多，模型从中精准召回信息的能力持续下降。**

不同模型的退化斜率有缓有急，但所有模型都逃不掉。因此，上下文绝不是免费垃圾桶，而是**边际收益递减的稀缺资源**。就像人类工作记忆容量有限，LLM 同样有一笔固定的**「注意力预算（Attention budget）」**——每多塞进一个新 Token，都会透支掉一部分预算。

这种注意力稀缺根植于 Transformer 的底层架构：每个 Token 都要与上下文里的其他所有 Token 彼此关注，对 $n$ 个 Token 产生 $n^2$ 组两两关系。上下文越拉长，捕捉这些关系的注意力就被摊得越薄；再加上训练语料里短序列天然远多于长序列，模型处理超长距离依赖的专门参数本就偏少。位置编码插值（Position encoding interpolation）虽能让模型外推到更长窗口，但对位置的理解精度依然会打折。这些因素叠加出一个平滑的**性能坡度**而非断崖——长上下文里模型依然很强，但精准检索与长程推理就是不如短上下文锐利。

因此，精心的上下文工程是造出顶级 Agent 的刚需。

## 三、高信噪比上下文的解剖结构

既然注意力预算有限，好的上下文工程可以浓缩成一句话：

<Callout>
寻找「尽可能小的、高信噪比的 Token 集合」，让模型做出期望行为的概率最大化。
</Callout>

落到上下文的每一个组成部件上，这条原则意味着什么？

- **系统提示词（System Prompts）要卡在「黄金海拔（Right altitude）」**：避开两个常见极端——一端是把脆弱、写死的复杂 if-else 逻辑硬编码进 Prompt，维护成本爆炸且一碰边界就碎；另一端是只给空泛的高层口号，漏掉关键信号、错误地假设模型天然懂你的隐含背景。最佳海拔在于**足够具体以有效引导行为，又足够灵活以交给模型强启发式原则**。建议用 XML 标签（如 `<background_information>`、`<instructions>`）或 Markdown 标题（`## Tool guidance`、`## Output description`）分块组织。先拿最强模型跑一版极简 Prompt，再根据实测暴露的失败模式逐步补充明确规则与示例。
- **工具（Tools）定义必须克制且无歧义**：工具是 Agent 与外部信息/动作空间的契约，必须既省 Token 又引导高效行为。每个工具应当功能单一、自包含、抗报错、参数命名直白。最常见的灾难是塞进一堆功能重叠的臃肿工具集——**如果连人类工程师都说不清当前场景该用 A 工具还是 B 工具，就别指望 Agent 做得比人好。** 维护一套最小可行工具集，也能极大减轻长对话中的上下文维护负担。
- **示例（Few-shot Examples）贵精不贵多**：不要试图把几十条犄角旮旯的边界规则全堆成清单塞进 Prompt；精选一组多样化、极具代表性的典范示例——对 LLM 来说，**一个好例子胜过千言万语**。

## 四、上下文检索与 Agentic Search

在《Building effective AI agents》里我们区分过工作流与 Agent；如今我们越来越倾向于一个极简定义：**Agent 就是自主在循环中使用工具的 LLM。**

伴随模型越来越聪明，工程师为 Agent 获取外部上下文的范式也在剧烈转移。过去许多 AI 应用依赖推理前的向量 Embedding 检索把资料提前塞给模型；如今越来越多团队转向或叠加**「即时（Just-in-time）」上下文策略**。

具体做法是：不再把全部资料提前预处理灌入窗口，而是只让 Agent 握着轻量标识符（文件路径、保存的查询、网页链接），运行时再自主调工具把需要的内容拉进上下文。Anthropic 自家的 **Claude Code** 就是这么干的：面对庞大的代码库或数据库，它可以现写查询、暂存结果，用 `head` / `tail` 等 Bash 原语按需分析海量数据，全程无需把整坨原始对象塞进窗口。这完美贴合人类认知——人脑从不背诵整个文档库，而是靠文件夹、收件箱和书签按需索引。

更妙的是，这些轻量引用的**元数据本身就是高密度信号**：同样叫 `test_utils.py`，躺在一个 `tests/` 目录和躺在 `src/core_logic/` 目录意味着截然不同的用途；目录层级、命名规范、修改时间戳和文件大小，都在无声地帮 Agent 判断复杂度与相关性。

让 Agent 自主探索还带来了**渐进式披露（Progressive Disclosure）**：每一轮探索的结果都在指导下一步决策，模型逐层拼出全局理解，工作记忆里只留当前必需的子集。当然，代价也客观存在——运行时多步探索比预计算检索更慢，且需要精良的工具与启发式引导，否则模型容易在死胡同里白烧 Token。

因此在许多生产场景里，**混合策略（Hybrid Strategy）**效果最好：少量必读核心前置注入求快，其余留给 Agent 按需探索。**Claude Code 正是混合模式的典型**：把精炼的 `CLAUDE.md` 直接预加载进上下文，同时用 `glob` 和 `grep` 原语即时检索代码，一举绕开了向量索引过时与复杂语法树维护的泥潭。随着模型继续变强，工程趋势一定会越来越倾向于「少替聪明模型做微观管控」——**「做能跑通的最简单方案」**依然是我们给团队的最好建议。

## 五、长周期任务的上下文工程三大手段

面对动辄数十分钟甚至几小时的长周期任务（比如大型代码库迁移或深度课题调研），总 Token 量必然远超单次窗口上限。光靠「等窗口变得更大」并不可靠——在可预见的未来，无论窗口多大，只要追求巅峰性能，就逃不开上下文污染与相关性衰减。

针对长周期任务，我们沉淀了三种核心手段：

### 1. 上下文压缩（Compaction）

当对话逼近窗口上限时，将前文高保真提炼成摘要，用这份摘要开启一个全新上下文窗口。在 Claude Code 中，我们让模型保留架构决策、未解决的 Bug 和关键实现细节，同时丢弃冗长的旧工具输出与寒暄消息，再顺手带回最近访问过的 5 个文件。

压缩的艺术在于拿捏「留什么、扔什么」——压缩过猛会把十步之后才显出关键性的微妙细节扔掉。建议拿真实的复杂 Agent 轨迹反复调优压缩 Prompt：**先拉满召回率**确保绝不漏关键信息，**再逐步提纯精度**砍掉废话。

最安全、最轻量的压缩入门动作是**工具结果清理（Tool Result Clearing）**——几十轮之前调过一次工具返回的几万字原始 JSON，模型根本没必要一直背着它走。

### 2. 结构化笔记（Structured Note-Taking / Agentic Memory）

让 Agent 定期把关键状态写到上下文窗口之外的持久化文件里（例如 `NOTES.md` 或待办清单），需要时再读回来。

**Claude 玩《宝可梦》**是最直观的例子：Agent 在数千步游戏里精准记下进度（「过去 1,234 步我在 1 号道路练级，皮卡丘已升 8 级，目标 10 级」），自发绘制探索地图、记录解锁成就与对战克制笔记。每当上下文重置，它读一遍自己的笔记就能无缝接续数小时的迷宫探索与养成策略。为此我们也在 Claude 开发者平台推出了基于文件系统的原生 Memory 工具，让跨会话长期状态管理变得轻而易举。

### 3. 子代理架构（Sub-Agent Architectures）

不再让单个 Agent 苦苦扛起整个项目的全部上下文，而是由主 Agent 负责顶层规划与综合，把重度调研或单点攻坚任务派给**拥有干净独立窗口的 Subagent**。每个子代理可能狂翻几万 Token 资料，但最后只向主代理交回 **1,000～2,000 Token 的浓缩报告**——脏活噪音全隔绝在子窗口里，主窗口始终清爽。我们在《How we built our multi-agent research system》里验证过，这在复杂调研任务上相对单 Agent 带来巨大跃升。

**怎么选这三种手段？**
- 需要密集来回对话的任务 → 优先 **Compaction**；
- 有清晰里程碑的迭代开发任务 → 优先 **结构化笔记**；
- 适合并行深挖的复杂研究与分析 → 优先 **Sub-Agent 架构**。

## 结语

上下文工程标志着我们与 LLM 共事方式的根本转变：挑战不再是打磨一句完美的静态 Prompt，而是每一步都精心策展送进有限注意力预算的信息。无论你是做压缩、写精炼工具，还是放手让 Agent 即时探索，底层指针始终不变——**找到能让目标行为概率最大化的最小高信噪比 Token 集合**。

随着模型越来越强，我们确实需要越来越少的繁琐脚手架；但即便能力不断跃迁，把上下文当成珍贵的有限资源来对待，永远是造出可靠 Agent 的核心。

## 致谢

本文由 Anthropic 应用 AI 团队的 Prithvi Rajasekaran、Ethan Dixon、Carly Ryan 与 Jeremy Hadfield 共同撰写，Rafi Ayub、Hannah Moran、Cal Rueb、Connor Jennings 参与贡献，特别感谢 Molly Vorwerck、Stuart Ritchie 与 Maggie Vo 的支持。
