# myblog · 个人博客写作与排版规范

本仓库是 Ryan 的个人长期博客（Next.js 15 + Content Collections + MDX + Tailwind CSS v4），部署在 Vercel，线上地址：`https://blog.zhangran.win`。

## 1. 风格定位与基础规范

- **视觉语言**：全站统一暖纸米色浅色主题（底色 `#f8f7f3`、纯白卡片 `#ffffff`、森林青 `#0f766e` 与暖琥珀 `#b45309` 点缀），同时支持护眼深色模式（由 `src/app/globals.css` 统一管理）。
- **页面骨架**：文章详情页（`src/app/blog/[...slug]/page.tsx`）自带顶部阅读进度条、Hero 头部与**右侧固定目录导航**，不要为单篇文章手写独立 HTML 或破坏全局 `<Header />`。
- **风格参考样板**：新写深度长文或整理精选译文时，优先参照 `src/content/blog/how-to-fix-your-entire-life-in-1-day.md` 的结构密度与组件用法。

## 2. 新增文章规范

- **文章存放与双语伴生约定**：
  - 中文主版本放 `src/content/blog/<slug>.md`；
  - 英文原版放同目录伴生文件 `src/content/blog/<slug>.en.md`（`content-collections.ts` 会自动归入 `blogEns` 集合、不污染首页与 `/blog` 列表，详情页顶栏自动激活 `中 / EN` 丝滑切换并按 `h2` 章节对齐滚动位置）。
  - 写 `.en.md` 时注意避免裸露的 `<`、`{`、`}` 字符触发 MDX JSX 解析报错，必要时用反引号或转义处理。

文章统一存放在 `src/content/blog/<slug>.md`（英文短横线 slug），frontmatter 定义见 `content-collections.ts`：

```yaml
---
title: 文章主标题（必填）
subtitle: 英文原题或副标题（可选，斜体显示在主标题下）
badge: 分类胶囊标签（可选，如「深度译文 · 行为心理学」「原创思考」「工程复盘」）
author: 原作者（可选，转载/译文必填，如「DAN KOE（@thedankoe）」）
sourceUrl: 原文链接（可选，转载/译文必填，Hero 区显示「查看原文 ↗」）
date: 2026-11-30T15:00:00+08:00
updated: 2026-11-30T15:00:00+08:00
tags: ["Harness", "AI Agent"]   # 前台展示与 /tags/[tag] 聚合用的核心主题标签（每篇克制在 1–3 个）
keywords: ["标签1", "标签2"]     # 仅用于 SEO meta 与 JSON-LD，不直接渲染到前台标签栏
featured: true   # 设为 true 才会展示在首页「推荐阅读」
summary: "一两句话摘要，展示在首页和 /blog 列表卡片中"
---
```

- **Tag 词表约定**：`tags` 优先复用已有核心主题词（`Harness`、`Context Engineering`、`MCP`、`RAG`、`Claude Code`、`Evals`、`AI Agent`、`AI 研发`、`思考与成长`、`理财投资`、`内容创作`），避免把作者名、泛词（如「译文收藏」）或细碎术语塞进 `tags` 导致标签栏碎片化。

## 3. 杂志风 MDX 视觉组件速查

所有文章均通过 `MDXRemote` 渲染，以下组件已注册在 `src/components/mdx-components.tsx`（实现见 `src/components/article-blocks.tsx` 与 `src/components/article-checklist.tsx`），可直接在 `.md` 正文中调用：

| 组件 | 用途与场景 | 最小用法示例 |
|---|---|---|
| `<SummaryGrid>` + `<SummaryCard>` | 长文开头「三分钟核心导读」（3 列卡片） | `<SummaryGrid title="🧭 三分钟核心导读" tag="逻辑总览"><SummaryCard step="Part 1" title="标题">摘要</SummaryCard></SummaryGrid>` |
| `<Callout>` | 核心结论 / 金句青色高亮条 | `<Callout>一句话核心结论</Callout>` |
| `<Epigraph cite="...">` | 名言警句卡片（暖琥珀竖线 + 右对齐出处） | `<Epigraph cite="作者">「引文内容」</Epigraph>` |
| `<CompareGrid>` + `<CompareCard>` | 正反/方案双列对比（`primary` 高亮推荐项） | `<CompareGrid><CompareCard badge="方案 A" title="...">...</CompareCard><CompareCard badge="推荐" title="..." primary>...</CompareCard></CompareGrid>` |
| `<CycleList>` + `<CycleItem>` + `<CycleBreak>` | 编号步骤流 + 关键打断/警示节点 | `<CycleList><CycleItem num="1">步骤一</CycleItem><CycleBreak>⚡ 关键节点</CycleBreak></CycleList>` |
| `<StageList>` + `<StageItem>` | 多阶段阶梯卡片（`highlight` 标重点区间） | `<StageList><StageItem num="01" title="阶段名" en="English" highlight>说明</StageItem></StageList>` |
| `<LoopStrip items={[...]} />` | 横向闭环流程条（自动用 `→` 连接） | `<LoopStrip items={["目标", "行动", "反馈", "迭代"]} />` |
| `<PillList items={[...]} />` | 双列圆点要点卡片 | `<PillList items={["要点一", "要点二"]} />` |
| `<PhaseGrid>` + `<PhaseCard>` | 三阶段横向卡片 | `<PhaseGrid><PhaseCard step="阶段 01" title="名称">说明</PhaseCard></PhaseGrid>` |
| `<ProtocolBlock>` + `<ProtocolSubhead>` | 实操步骤大面板（`theme="morning\|day\|evening"`） | `<ProtocolBlock theme="morning" badge="预计 15 分钟"><ProtocolSubhead>第一步</ProtocolSubhead>...</ProtocolBlock>` |
| `<AlarmList items={[...]} />` | 时间轴提醒卡片 | `<AlarmList items={[{ time: "11:00", text: "自检问题" }]} />` |
| `<InteractiveChecklist>` | 可勾选互动清单（`localStorage` 自动保存 + 重置） | `<InteractiveChecklist storageKey="唯一键" items={[{ id: "q1", label: "Q1.", text: "内容" }]} />` |
| `<GameGrid>` + `<GameCard>` | 2 列要素总结面板（`variant="default\|danger\|boss\|rule"`） | `<GameGrid><GameCard name="要素" role="角色" sub="补充说明">内容</GameCard></GameGrid>` |

> **使用克制原则**：普通随笔直接写纯 Markdown 就已经很耐看；深度长文或方法论译文再按需选用 2–5 种匹配内容结构的组件，避免为用组件而硬套。

## 4. 排版与目录避坑规则

- **标题必须放在纯 Markdown 顶层**：右侧目录（`src/lib/toc.ts`）通过 `mdast-util-toc` 解析 Markdown 标题生成。`##` / `###` 绝不能包在 `<ProtocolBlock>` 等 JSX 标签内部，否则右侧目录会漏抓；应把 `###` 写在组件标签正上方。
- **JSX 块内换行**：在 MDX 中，`<Component>` 标签和内部的 Markdown 段落之间留空行，保证粗体/斜体等 Markdown 语法正常解析。
- **清单 `storageKey` 唯一**：不同文章使用 `<InteractiveChecklist>` 时，务必使用带文章 slug 前缀的独立 `storageKey`，避免串数据。

## 5. 构建与发布红线

- **包管理与构建**：本仓库统一使用 **`npm`**（`package-lock.json`），**严禁生成或提交 `pnpm-lock.yaml`**；改动后推送前必须跑通 `npm run build`。
- **Git 账号隔离（强制）**：本仓库为个人项目（`hellozhangran/myblog`），提交前必须确认 `git config user.email` 为 `hellozhangran@gmail.com`，严禁使用公司邮箱提交。
- **自动部署**：推送到 `origin/main` 后由 Vercel 自动构建发布到 `https://blog.zhangran.win`；不要随意降级 `next` 版本（避免触发 Vercel 安全漏洞拦截）。
