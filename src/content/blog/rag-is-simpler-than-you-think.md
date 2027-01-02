---
title: RAG 比你想象的简单得多
subtitle: RAG Is Simpler Than You Think
badge: 工程实践 · 现代 RAG 与检索架构
author: Rafael（Lighthouse Newsletter）
sourceUrl: https://www.lighthousenewsletter.com/p/rag-is-simpler-than-you-think
date: 2026-06-10T21:53:00+08:00
updated: 2027-01-01T17:55:00+08:00
tags: ["RAG", "AI Agent"]
keywords: ["RAG", "BM25", "Agentic Search", "混合检索", "系统架构", "译文收藏"]
featured: true
summary: "为什么 60% 的团队都在过度设计 RAG？获 Hacker News 516 分热议的现代检索架构指南：按数据新鲜度、变动率与查询量，把检索式 AI 拆成 6 档渐进配方，附 GPT-4o-mini 查询改写、text-embedding-3-small 成本延迟算账、冷热分层代码与多意图拆解决策树。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="别拿 5% 顶配架构去解 60% 的常规问题">
  <SummaryCard step="极简起步（配方 1–2）" title="BM25 + GPT-4o-mini 查询改写搞定 60% 场景">
    大多数所谓「语义搜索难题」其实是查询表达问题。纯全文检索零分块、\< 10ms、零模型下线风险；加一层约 \$0.001/次 的 GPT-4o-mini 查询改写，立刻治好内部专有名词匹配难题。
  </SummaryCard>
  <SummaryCard step="进阶权衡（配方 3–6）" title="混合重排、现算现排、冷热分层到全量预嵌入">
    数据日变动超 10% 时别全量预嵌入（现算现排换模型只改一行代码，代价是 200–500ms）；有二八流量分布用冷热分层；只有超大流量稳定语料才上全量向量库。
  </SummaryCard>
  <SummaryCard step="复杂查询与选型（八～九）" title="多意图拆解并行路由（省 15 倍）+ 决策树">
    把复合问题拆成独立子查询并行路由，\$0.03 直降至 \$0.002、耗时取最大值 250ms（而非累加 285ms）；记住 60 / 25 / 10 / 5 黄金分布，先跑基线两周再升级。
  </SummaryCard>
</SummaryGrid>

> 首发于 [Lighthouse Newsletter](https://www.lighthousenewsletter.com/p/rag-is-simpler-than-you-think)（2026 年 6 月 10 日），在 Hacker News 上获 **516 分 / 218 条讨论**。它代表了 2026–2027 年工程界对 RAG 祛魅后的务实共识：既不盲目一上来就搭重型向量库，也不盲目喊「RAG 已死」，而是按真实约束渐进升级。

如今大多数团队都在严重过度设计自己的 **RAG（检索增强生成）** 技术栈。项目还没上线，大家就一头扎进 Embedding 模型、向量数据库和重排流水线里——殊不知，他们的用户眼下只想找到那篇写着「如何重置我的密码」的文档。

工程世界里永远是「什么问题配什么工具」，AI 检索系统没有任何例外。

## 一、五大架构选型因子

在翻开具体配方之前，先确立什么时候该用哪种方案。核心决策因子有五个：

1. **数据新鲜度要求（Data Freshness Requirements）**：实时更新内容（新闻、社交媒体）适合易重建索引的方案；按天或按周更新适合混合方案；稳定语料（按月或按季度更新）才让全量预嵌入变得合理。
2. **语料变动特征（Corpus Characteristics）**：高变动率（**每日变动超 10%**）意味着应避开全量预嵌入；稳定文档用预嵌入没问题；长尾分布（**90% 的文档从未被访问过**）则是「现算现排（on-the-fly）」完胜。
3. **查询模式（Query Patterns）**：关键词密集型查询应从全文检索起步；语义或口语对话式查询受益于 Embedding；混合模式需要混合检索。
4. **规模与性能（Scale & Performance）**：日查询量 **\< 1,000 次**时，极简方案绰绰有余；**1K 到 10K 次/天**需要针对性优化；**超过 10K 次/天**才值得上全链路重度优化。
5. **团队能力（Team Capabilities）**：没有专职 ML 背景，稳稳停留在「全文检索 + 查询改写」；有一定 ML 经验可以把混合检索管好；配备专门的 ML 团队才适合落地高阶重型方案。

现在，打开这本「检索架构配方手册」。

## 二、配方 1（MVP）：纯全文检索

- **是什么**：久经考验的老朋友——**BM25**、**Elasticsearch**、**PostgreSQL 全文检索**。早在「Embedding」变成动词之前它们就稳如磐石。
- **适用场景**：刚刚冷启动；用户习惯输入关键词式查询（如 `"pandas merge dataframe"`）；精确匹配至关重要（如 `"invoice #12345"`）；希望零 ML 运维复杂度；语料库充斥大量**内部专有名词**（后文细说）。
- **优点**：**零 API 费用**；速度极快（**\< 10ms**）；极易调试（你可以清清楚楚看到一篇文档究竟因为什么词命中）；出乎意料地管用（能扛住大量真实场景）；**无需分块策略（No chunking strategy needed）**——直接对整篇文档建索引；**无需复杂评测（No evaluation complexity）**——极易测试验证；**零模型下线风险**（BM25 永远不会过时或下线）。
- **缺点**：会漏掉同义词（`"car"` vs `"automobile"`）；搞不定纯语义口语查询（`"How do I...?"`）；无法理解关键词字面之外的深层意图。

以我的经验，纯全文检索能扛住相当大比例的业务需求。**千万别跳过这一步**，它能带你走多远往往会让你大吃一惊。

一旦你直接跳进向量 Embedding，瞬间就会被一连串问题糊脸：分块多大合适（**512 Token 还是 1024 Token**）？相邻分块重叠留多少（**50 Token 还是 100 Token**）？按语义切分还是固定长度切分？怎么评测我的切片策略到底好不好？

用纯全文检索，上面这些破事全部跳过。你的文档就是你的文档，搜就完了。

## 三、配方 2：Agentic 查询改写

- **是什么**：用一个 LLM 把用户杂乱的口语提问，改写成干净精准的关键词检索式。
- **核心洞察**：**绝大多数所谓「语义搜索难题」，本质上其实是「查询词构造（query formulation）问题」。**
- **适用场景**：用户喜欢用口语对话方式提问；存在词汇错位（用户搜 `"fix bugs"`，文档写的是 `"debugging"`）；存在内部黑话/专有名词（比如你们自研框架叫 `"Atlas"`）；希望能极速迭代检索策略。
- **成本**：约 **\$0.001 / 次**（原文实测采用 **`GPT-4o-mini`** 执行查询改写）。

### 它的魔力在哪

一个轻量 LLM 能在一瞬间干完这些事：

- **剔除停用词**：把 `"how do I"` 直接删成空；
- **补充同义词**：把 `"car"` 扩展成 `"car automobile vehicle"`；
- **翻译领域术语**：把 `"speed up code"` 翻译成 `"optimize performance"`；
- **拆解复合查询**：把 `"read CSV and plot"` 拆成 `["read CSV", "plot data"]`；
- **直接吃透术语表**：通过 System Prompt 立刻学会你们公司的内部词典。

### 为什么它比向量嵌入灵活十倍

用向量嵌入时，只要搜出来的效果不理想，你得调整分块策略 → **全量重新计算整个语料库的 Embedding** → 在评测集上重跑回归测试 → 祈祷指标真的涨了。

用查询改写时，效果不理想？**改两行 System Prompt，立刻测试验证，完事。**

### 多轮 Agentic 改写循环

更进一步，你还可以把它包成一个最多跑 3 轮的自反馈循环：

```python
def agentic_search(query, max_iterations=3):
    for i in range(max_iterations):
        # 改写查询词
        optimized = query_rewriter.rewrite(query, iteration=i)
        
        # 执行 BM25 检索
        results = bm25_search(optimized)
        
        # 评估召回质量
        quality = evaluate_results(results, query)
        
        if quality > threshold:
            return results
        
        # Agent 根据上一轮结果与质量反馈继续修正查询
        query = refine_based_on_feedback(query, results, quality)
    
    return results
```

Agent 可以自己迭代、学习并调整检索词——全程**不需要重新算任何 Embedding**。

### 实战案例：内部专有名词难题

假设你们公司有个内部自研 Python 数据处理框架叫 **「Atlas」**。如果你直接上通用 Embedding 模型：

```text
General embedding model (trained on internet):
"Atlas" = [vectors pointing toward: Greek mythology, maps, geography]
Your actual Atlas docs = [vectors about data processing]
Similarity score: 0.15 (terrible!)
```

通用模型根本不知道你们公司有个叫 `"Atlas"` 的框架，只能退回到互联网语料里学到的「希腊神话、地图册、地理」去算向量——余弦相似度惨跌到 **0.15**。

换成查询改写，只要在 System Prompt 里写死内部术语表：

```python
system_prompt = """
  Domain-specific terms (NEVER modify these, use as exact keywords):
    - Atlas: our internal data processing framework
    - Mercury: our messaging system
    - Zeus: our auth service

    Preserve these terms exactly and optimize the rest of the query.
"""

# User: "How do I use Atlas for batch jobs?"
# Agent: "Atlas batch jobs data processing pipeline"
# BM25: Perfect match on "Atlas" ✓
```

**面对内部专有名词，精确关键词匹配完胜通用语义理解。**

## 四、配方 3：混合检索（稀疏初筛 + 稠密重排）

- **是什么**：先用 BM25 捞出候选集（**Top 50–100**），再用 Embedding 语义重排选出最终 **Top 10**。
- **为什么有效**：BM25 速度极快且擅长精确关键词匹配，Embedding 擅长捕捉语义相关性；两者互补，正好盖住彼此的短板。
- **适用场景**：用户大量提出纯语义类问题（如 `"find alternatives to X"`）；你有真实数据证明单靠「BM25 + 查询改写」确实不够用；业务能接受 **100–500ms** 的查询延迟；语料库相对稳定（不会每分钟都在剧烈变动）。

### 精确算账（以 OpenAI `text-embedding-3-small` 为例）

按当前公开定价：**OpenAI `text-embedding-3-small` 价格为 \$0.02 / 百万 Token**（即每千 Token \$0.00002）：

- 每次查询对 50 篇候选文档（平均每篇 500 Token）实时算嵌入：`50 docs × 500 tokens = 25,000 tokens`；
- 单次查询成本：`25,000 × $0.00002 / 1,000 = ~$0.0005 / 次`（原文简化写作 `25,000 × $0.00002` ≈ **\$0.0005 / 次**）；
- 按日均 **1,000 次查询 × 30 天** 计：每月仅约 **\$15**。

钱其实非常便宜，但真正的坑在于**延迟（Latency）**：每次查询现算 50 篇文档的 Embedding 会额外吃掉 **200–500ms**。对面向终端用户的实时搜索来说，这个延迟肉眼可感——**真正的工程权衡不在花多少钱，而在响应速度。**

### 重要提醒：分块难题卷土重来

只要引入 Embedding，你就又得重新面对全套分块拷问：怎么切文档（固定长度？语义切分？按章节切？）？块大小和重叠区设多少？怎么处理刚好横跨两个分块的关键上下文？——这些正是纯全文检索帮你彻底躲开的复杂度。

## 五、配方 4：现算现排（On-The-Fly Embedding）

- **核心洞察**：如果你的文档天天都在改，为什么要花大钱把全库提前算完存进向量库？直接 BM25 初筛出小批量候选，查询时在线算 Embedding 重排即可。
- **适用场景**：**高文档变动率**（每日更新超 **10%**）；**实时内容**（新闻、社交媒体、实时动态）；正在**实验对比不同 Embedding 模型**（无需重建索引）；**数据新鲜度高于一切**；重排候选数 K 较小（**20–50 篇文档**）。

### 账本一览

```text
On-the-fly / online (1000 queries/day, 50 docs/query):
- Embedding cost: ~$15/month (ongoing)
- Storage: $0 (just store text)
- Latency: 200-500ms per query
- Freshness: Perfect (always current)
- Model switching: Easy (just change the API call)
```

### 隐形杀手：Embedding 模型会下线（Model Deprecation）

**Embedding 模型是会过时并被官方下线的。**

比如 OpenAI 淘汰了 `text-embedding-ada-002`，转向 `text-embedding-3` 系列。如果你用旧模型预先嵌入了 **1,000 万篇文档**，现在你必须扛起一整套苦差事：

1. 用新模型把全部 **1,000 万篇文档**重新算一遍 Embedding；
2. 全量刷新向量数据库；
3. 在评测集上重跑全套回归测试；
4. 验证召回质量没有在新模型上退化；
5. 扛过新旧索引的平滑切换期（cutover period）；
6. 适配可能存在的 API 变更。

**而如果用的是「现算现排（On-the-fly）」？你真的只需要改一行模型名代码，完事。**

### 代价

**延迟。** 因为每次查询都要现算文档向量，这套方案只在满足三个前提时成立：你能接受 **200–500ms** 延迟；重排候选 K 足够小（**20–50 篇**，绝不是 500 篇）；业务场景里「新鲜度」比「毫秒级速度」更重要。

## 六、配方 5：冷热分层预嵌入（Hot/Cold Tiers）

- **是什么**：对高频访问的热门文档做预嵌入（**Hot Tier**），对极少访问的冷门文档走现算现排（**Cold Tier**）。
- **核心洞察**：文档访问天然服从帕累托二八定律——**20% 的文档吃掉 80% 的查询流量**。

```python
# Track access patterns
access_counts = Counter()

def adaptive_search(query):
    # BM25 to get candidates
    candidates = bm25_search(query, top_k=100)
    
    # Separate hot and cold
    hot = [d for d in candidates if d.id in hot_tier]
    cold = [d for d in candidates if d.id not in hot_tier]
    
    # Hot docs: use pre-computed embeddings (fast)
    hot_scores = vector_db.similarity_search(query_emb, hot)
    
    # Cold docs: embed on-the-fly (slower, but rare)
    cold_scores = embed_and_score(cold, query_emb)
    
    return merge_and_rank(hot_scores, cold_scores)

# Periodically promote frequently accessed docs to hot tier
def update_tiers_weekly():
    frequently_accessed = [doc_id for doc_id, count 
                          in access_counts.items() 
                          if count > threshold]
    
    # Only re-embed the new hot docs
    newly_hot = set(frequently_accessed) - set(hot_tier)
    embed_and_index(newly_hot)
```

- **适用场景**：访问冷热分化明显（少数文档被高频反复查）；中大型语料（**> 10 万篇文档**）；稳定内容与动态内容并存；要求高频查询延迟足够低；希望模型升级时把重算成本压到最低。
- **核心收益**：**80% 的查询直接命中预计算缓存、极速返回**；冷门文档永保实时新鲜；切换 Embedding 模型时**只需重算热层（全库 20%）**；能随访问热点变化自动演化——在延迟、成本与灵活性之间拿到最佳平衡点。

### 模型升级成本实测对比（以 100 万篇文档为例）

```text
Full pre-embedding: Re-embed 1M docs × $0.01 = $10,000 + downtime
Hot/cold tiers:     Re-embed 200K docs × $0.01 = $2,000 + minimal downtime
On-the-fly:         Change one line of code = $0 + zero downtime
```

## 七、配方 6：全量预嵌入（超大规模玩法）

- **是什么**：提前把所有文档全部切片算完 Embedding，全量存入向量数据库，查询时走 **ANN（近似最近邻）** 检索。
- **适用场景**：极高查询量（**> 10,000 次/天**）；硬性要求 **\< 50ms** 极速延迟；**语料极度稳定（月变动率 \< 5%）**；访问分布宽广（没有明显长尾）；拥有专门的 ML 团队维护向量基础设施。

### 精确成本拆解（以 100 万篇文档为例）

```text
Pre-embedding (1M docs):
- One-time embedding: 1M docs × 500 tokens × $0.00002 = $10
- Storage: 1M × 1536 dims × 4 bytes = 6GB (~$10-30/month)
- Search latency: under 50ms (blazing fast!)
- Freshness: Only as fresh as last re-index
```

### 什么时候绝对不要用（When NOT to use）

- 文档变动频繁（**每周变动 > 10%**）；
- 还在测试对比不同 Embedding 模型；
- 查询量偏低（**\< 1,000 次/天**）；
- **连前面更简单的配方都没试过就直接上这一档**。

### 模型下线噩梦（The Model Deprecation Nightmare）

这是全量预嵌入最痛的地方。一旦需要更换模型，你必须同时吞下五重代价：

1. **停机/降级窗口（Downtime）**：全量重算期间搜索服务质量受损；
2. **算力费用（Compute cost）**：重新嵌入数百万篇文档的直接花销；
3. **测试负担（Testing burden）**：在新向量上跑完一整套回归评测；
4. **分块重评（Chunking reevaluation）**：换了新模型，最佳分块尺寸可能也跟着变了；
5. **领域退化风险（Risk）**：万一新模型在你们的垂直领域反而比旧模型更差怎么办？

> 对绝大多数系统来说，这一档都属于严重过度设计。我见过太多团队花几个月折腾向量数据库调优，殊不知加一层查询改写原本就能解决 90% 的问题。

当然，如果你是 **Pinterest**、**Shopify**，或者正扛着超大规模流量与极其稳定的语料库，那这里就是你最终会走到的终点。

## 八、多意图复杂查询难题（Perplexity 拆解法）

前面讨论的都是单意图查询：`"How do I merge dataframes?"`

但真实用户一开口往往是这种复合问题：**「怎么读取 CSV 文件、清洗缺失值，并把结果画成图？」**

这里面塞着**三个独立意图**。把它们混成一条查询直接去搜，就像试图找一家同时卖披萨、寿司和塔可的神店——祝你好运。

现代 Agentic RAG 系统（例如 **Perplexity**、**ChatGPT Search**）用优雅的三步流水线解开这个难题：

<LoopStrip items={["1. 意图理解 Agent 拆出子查询", "2. 各子查询并行自适应路由", "3. 合成连贯完整的结构化回答"]} />

### 第一步：意图理解 Agent（Query Understanding Agent）

先将复杂提问拆解为带依赖关系的子查询 JSON：

```json
// Input: "read CSV, clean data, plot results"
// Agent output:
{
  "query_type": "complex",
  "sub_queries": [
    "pandas read csv file",
    "pandas clean missing data",
    "matplotlib plot dataframe"
  ],
  "dependencies": ["read > clean > plot"]
}
```

### 第二步：并行自适应处理（Parallel Adaptive Processing）

为每个子查询按难度动态分配最便宜、最快的检索路径，并**并发执行**：

```text
Sub-query 1 (simple):
  "pandas read csv"
  Stopwords + lemma, then BM25
  Cost: $0, Latency: 15ms

Sub-query 2 (moderate):
  "pandas clean missing data"
  Synonym expansion, then BM25
  Cost: $0, Latency: 20ms

Sub-query 3 (complex):
  "matplotlib plot dataframe"
  LLM rewrite, then Multi-search
  Cost: $0.001, Latency: 250ms

Total (parallel): $0.002, 250ms (not 285ms!)
```

### 第三步：结果合成（Synthesize）

把三路召回结果按依赖顺序拼装成连贯、可直接照抄的工作流回答：

```text
Here's a complete workflow:

1. Reading CSV Files
   [relevant docs from sub-query 1]

2. Cleaning Missing Data
   [relevant docs from sub-query 2]

3. Plotting Results
   [relevant docs from sub-query 3]

[Code example combining all three steps]
```

**为什么这套打法这么猛？** 每个子查询高度聚焦、召回更准；并行执行让总延迟等于**最慢那路（250ms）而非累加之和（285ms）**；自适应路由确保只有真正复杂的子查询才花钱调 LLM；结构化输出让用户体验直接升维。

### 逐项成本对比：直省 15 倍

<CompareGrid>
  <CompareCard badge="不拆解（Without decomposition）" title="单次总成本：$0.03">
    - LLM 改写整条复杂查询：**\$0.005**
    - 实时 Embedding 重排 50 篇文档：**\$0.025**
    - **合计：\$0.03**
  </CompareCard>
  <CompareCard badge="拆解 + 自适应路由（With decomposition）" title="单次总成本：$0.002（便宜 15 倍）" primary>
    - 意图拆解：**\$0.001**
    - 子查询 1（简单，BM25）：**\$0**
    - 子查询 2（简单/中等，BM25）：**\$0**
    - 子查询 3（复杂，LLM + 检索）：**\$0.001**
    - **合计：\$0.002**（质量更高，便宜 15 倍）
  </CompareCard>
</CompareGrid>

这正是 Agentic 检索真正闪光的地方：由 Agent 智能判断哪条子查询配得上昂贵的语义处理（Embedding），哪条用零成本的简单预处理 + BM25 就能秒杀。

## 九、架构决策树：什么时候该用哪一档

读到这里，你最想问的一定是：**「我到底该建哪一套？」** 按下面这棵决策树一步步往下走：

1. **起点：你现在有搜索功能了吗？** 如果还没有——**现在立刻停下别读了，先把 BM25 搭起来上线**。如果已经有了，继续往下走。
2. **先量基线（Measure your baseline）**：把现有搜索真刀真枪跑上 **2～4 周**，收集真实用户反馈。用户满意吗？如果满意，**到此为止，收工去发别的业务功能**；如果不满意，继续往下走。
3. **用户的核心抱怨究竟是什么？**
   - **「明明存在的文档就是搜不到」**：优先试**配方 2（查询改写）**——仅 **\$0.001/次**、零重建索引，值得立刻验证。跑 **2 周 A/B 测试**，改善明显就保留并收工；还不够再往下走。
   - **「结果凑合能看，但不够惊艳」**：拿**配方 3（混合检索：稀疏 + Embedding 重排）**跑 A/B 测试。先问一句：**增加的延迟值不值？**
     - 如果值 → 看数据特征选实现：变动频繁用**现算现排（配方 4）**；热点集中用**冷热分层（配方 5）**；稳定语料 + 超大规模用**全量预嵌入（配方 6）**。
     - 如果不值 → 回头继续深度优化查询改写。
   - **「需要更强的语义理解」**：直接上混合检索，并按约束落位：日变动 > 10% 选**现算现排**；中等规模且冷热明显选**冷热分层**；超大流量 + 稳定数据选**全量预嵌入**。

### 核心维度横向对比

| 架构方案 | 数据新鲜度 | 搭建复杂度 | 查询延迟 | 切换模型难度 | 是否需要分块 | 最佳定位 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **全文检索 + 查询改写** | 极佳（实时） | 低 | \< 50ms | 极易 | 不需要 | 绝大多数场景 |
| **现算现排（On-The-Fly）** | 极佳（实时） | 低 | 200–500ms | 极易（改一行） | 需要 | 高变动率鲜活语料 |
| **冷热分层（Hot/Cold）** | 混合（热缓存/冷实时） | 中 | 50–100ms | 容易（重算 20%） | 需要 | 综合均衡型中大型语料 |
| **全量预嵌入（Full Pre-Embed）** | 滞后至上次重建 | 高 | \< 50ms | 痛苦且昂贵 | 需要 | 超大规模稳定语料 |

<Callout>
80/20 经验法则：60% 的系统停在「全文检索 + 查询改写」就完全足够；25% 需要混合检索（现算现排或冷热分层）；10% 才需要全量预嵌入；只有 5% 需要深度定制方案。底线只有一条：千万别成为那个拿 5% 顶配方案去解 60% 常规问题的人。
</Callout>

—— Rafael（Lighthouse Newsletter）
