---
title: 用代码执行驾驭 MCP：打造更高效的 AI Agent
subtitle: "Code execution with MCP: Building more efficient agents"
badge: 工程实践 · MCP 与 Agent 架构
author: Adam Jones、Conor Kelly（Anthropic）
sourceUrl: https://www.anthropic.com/research/code-execution-with-mcp
date: 2025-11-04T12:00:00+08:00
updated: 2027-01-01T17:50:00+08:00
tags: ["MCP", "AI Agent"]
keywords: ["MCP", "Anthropic", "AI Agent", "Code Mode", "Token 优化", "译文收藏"]
featured: true
summary: "当 Agent 接上几十个 MCP Server、上千个工具时，直接 Tool Calling 会被 Schema 与中间结果彻底撑爆。Anthropic 工程团队拆解「Code Execution with MCP（Code Mode）」架构：用沙箱代码按需调用工具，将典型工作流从 150,000 Token 压降到 2,000 Token（直省 98.7%）。"
---

<SummaryGrid title="🧭 三分钟核心导读" tag="直省 98.7% Token 的 MCP 生产级范式">
  <SummaryCard step="两大死穴（一）" title="工具 Schema 撑爆窗口 + 中间数据反复过 Token">
    连接上千个工具时，光工具定义就能吃掉十几万 Token；把会议纪要从 Google Drive 转存 Salesforce，几万字全文要白白穿过模型上下文两次。
  </SummaryCard>
  <SummaryCard step="破局架构（二）" title="把 MCP Server 映射成沙箱里的代码模块">
    模型不再逐个直接调工具，而是像工程师一样浏览 `./servers/` 目录树、按需 import 工具模块、在沙箱里写脚本完成过滤与流转。
  </SummaryCard>
  <SummaryCard step="五大红利（三）" title="按需发现 + 局部过滤 + 隐私脱敏 + 沉淀 Skills">
    1 万行表格先在代码里筛剩 5 行再给模型；敏感 PII 仅在客户端内脱敏流转永不进模型上下文；跑通的脚本还能保存为可复用的 `skills/` 函数库。
  </SummaryCard>
</SummaryGrid>

> 首发于 [Anthropic 官方工程博客](https://www.anthropic.com/research/code-execution-with-mcp)（2025 年 11 月 4 日），获 GitHub 开源仓库引用逾 4,600 次。它直接回应并融合了 2026 年工程界「MCP vs CLI」之争——兼得 MCP 的类型安全契约与代码执行的高组合性、低 Token 成本。

**模型上下文协议（MCP）** 是把 AI Agent 连接到外部系统的开放标准。过去每接一个外部工具或数据源都要为每对组合单独写定制适配，碎片化严重且重复造轮子；MCP 提供了一套通用协议——开发者只需在 Agent 里实现一次 MCP，就能直接接入整个生态。

自 2024 年 11 月发布以来，MCP 迅速普及：社区建起了成千上万个 MCP Server，主流编程语言都有完整 SDK，业界也将其确立为 Agent 连接工具与数据的事实标准。

如今开发者动辄给 Agent 接上几十个 MCP Server、成百上千个工具。可一旦工具规模膨胀，**把全部工具定义提前塞进上下文**、并**让所有中间结果反复穿过上下文窗口**的传统做法，会瞬间拖慢响应速度并让成本失控。

这篇文章展示如何借由**代码执行（Code Execution）**让 Agent 更高效地与 MCP Server 交互——驾驭更多工具，却消耗少得多的 Token。

## 一、工具消耗过多 Token 会拖垮 Agent 效率

随着 MCP 使用规模扩大，两种常见模式会显著推高延迟与成本：

1. **工具定义撑爆上下文窗口**；
2. **中间工具结果重复消耗额外 Token**。

### 1. 工具定义撑爆上下文窗口

绝大多数 MCP 客户端会在对话开始前把**全部工具定义**一次性塞进上下文，以直接工具调用语法暴露给模型：

```text
gdrive.getDocument
  Description: Retrieves a document from Google Drive
  Parameters:
    documentId (required, string): The ID of the document to retrieve
    fields (optional, string): Specific fields to return
  Returns: Document object with title, body content, metadata, permissions, etc.

salesforce.updateRecord
  Description: Updates a record in Salesforce
  Parameters:
    objectType (required, string): Type of Salesforce object (Lead, Contact, Account, etc.)
    recordId (required, string): The ID of the record to update
    data (required, object): Fields to update with their new values
  Returns: Updated record object with confirmation
```

工具描述占据的上下文空间越多，响应时间越慢、调用成本越高。当 Agent 接入上千个工具时，模型在**还没读到用户真正的问题之前**，就得先吞下几十万 Token 的工具说明书。

### 2. 中间工具结果重复消耗额外 Token

传统模式下模型直接调用 MCP 工具。比如你让 Agent：「把我的会议纪要从 Google Drive 下载下来，附到 Salesforce 的销售线索里。」

模型会发出类似调用：

```text
TOOL CALL: gdrive.getDocument(documentId: "abc123")
  → 返回 "Discussed Q4 goals...\n[整份会议纪要全文]"
     （完整载入模型上下文）

TOOL CALL: salesforce.updateRecord(
  objectType: "SalesMeeting",
  recordId: "00Q5f000001abcXYZ",
  data: { "Notes": "Discussed Q4 goals...\n[模型把整份纪要原封不动再吐一遍]" }
)
```

每一份中间结果都必须穿过模型。在这段简单任务里，整份会议纪要白白穿过了模型**两次**——一场两小时的销售会议，额外就得多烧 **50,000 Token**；再大一点的文档会直接撑爆窗口导致崩溃。而且面对大文档或复杂数据结构，让模型在工具调用间「肉身抄写搬运数据」极易抄错。

## 二、用代码执行调用 MCP，立省 98.7% Token

随着代码执行沙箱成为 Agent 标配，一个极优雅的解法浮出水面：**不再把 MCP Server 暴露为直接工具调用，而是封装成代码 API**，让 Agent 写代码去调用 MCP Server。

这样一举消灭两个痛点：Agent 只按需加载当前用到的工具，并在代码运行环境里直接处理数据，只把精炼结果回传给模型。

一种直接落地的做法是把所有已连接 MCP Server 的工具生成一棵 TypeScript 文件树：

```text
servers/
├── google-drive/
│   ├── getDocument.ts
│   ├── ... (其他工具)
│   └── index.ts
├── salesforce/
│   ├── updateRecord.ts
│   ├── ... (其他工具)
│   └── index.ts
└── ... (其他 Server)
```

每个工具对应一个清晰的强类型函数文件：

```typescript
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

于是刚才那件「把 Google Drive 会议纪要写入 Salesforce」的任务，就变成了短短几行代码：

```typescript
// 从 Google Docs 读取纪要并直接写入 Salesforce 线索
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

Agent 靠浏览文件系统来发现工具：先列 `./servers/` 找到 `google-drive` 和 `salesforce`，再只读它真正需要的 `getDocument.ts` 与 `updateRecord.ts`。

<Callout>
实测效果：这一改变把该场景的 Token 消耗从 150,000 Token 压降到 2,000 Token——时间与成本直省 98.7%。
</Callout>

Cloudflare 也发布了高度一致的实践，把这种模式称为 **「Code Mode」**。底层洞察完全相通：**大模型天生极擅长写代码，开发者应当顺着这项强项，让 Agent 通过写代码来高效编排 MCP Server。**

## 三、代码执行模式带来的五大工程红利

### 1. 渐进式披露（Progressive Disclosure）

模型极其擅长逛文件系统。把工具做成磁盘上的代码文件，就能实现按需懒加载，而不必开局全量灌入。

另一种等价做法是在 Server 侧提供一个 `search_tools` 工具，支持按关键词（如 `"salesforce"`）检索，并附带详细级别参数（仅名称 / 名称+简介 / 完整 Schema），让 Agent 精准按需加载定义。

### 2. 上下文极省的工具结果过滤与高效控制流

处理大数据集时，Agent 可以先在代码环境里做筛选、聚合、多源 Join 或只抽取指定字段，再把精炼结果返回给模型——全程不让上下文窗口膨胀。比如面对一张 **10,000 行**的电子表格：

```typescript
// 无代码执行：10,000 行全量涌入上下文，由模型肉眼过滤
// TOOL CALL: gdrive.getSheet(sheetId: 'abc123')
//   → returns 10,000 rows in context to filter manually

// 有代码执行：在执行环境内直接过滤
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row =>
  row["Status"] === 'pending'
);
console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // 只给模型打印前 5 条供确认
```

模型看到的不再是 10,000 行，而是区区 5 行。

同时，循环、条件分支与错误处理全都能用熟悉的编程控制流一次写清，彻底告别在 Agent 主循环里一轮轮串行调用单个工具。例如，**如果你需要在 Slack 频道里等待一条部署完成通知**，Agent 可以直接写一段轮询代码：

```typescript
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

比起在 Agent 主循环里交替执行 MCP 工具调用与 `sleep` 命令，这种做法高效得多。更进一步，把一整棵条件分支树写进代码直接执行，还能省下可观的**「首字延迟（Time to First Token）」**——Agent 不必每遇到一个 `if` 判断都干等大模型推理一轮，直接交给代码执行环境瞬间裁决。

### 3. 隐私保护操作（PII 零暴露）

代码执行模式下，中间结果默认留在运行沙箱内，只有显式 `console.log` 或返回的内容才会进入模型上下文。

对更高敏的业务场景，Agent 框架甚至可以在 MCP 客户端层对个人隐私信息（PII）自动做**令牌化脱敏（Tokenization）**。比如把表格里的客户联系方式批量导入 Salesforce：

```typescript
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: { Email: row.email, Phone: row.phone, Name: row.name }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

即便 Agent 尝试打印 `sheet.rows`，MCP 客户端拦截后给模型看到的也只是脱敏占位符：

```javascript
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' }
]
```

而当数据发往下一个 MCP 工具（Salesforce）时，MCP 客户端查表自动还原真实值——**真实的邮箱、手机号和姓名直接从 Google Sheets 流进了 Salesforce，全程从未触碰过模型上下文**。借此你还能在客户端层建立确定性安全规则，严控敏感数据的流向。

### 4. 状态持久化与自我沉淀为 Skills

带文件系统的代码执行让 Agent 天然具备跨步骤落盘续跑的能力：

```typescript
const leads = await salesforce.query({ query: 'SELECT Id, Email FROM Lead LIMIT 1000' });
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// 后续步骤直接读盘续跑
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

更进一步，Agent 一旦针对某类任务写出跑通的脚本，就能把这段实现持久化成可复用函数，供后续所有执行直接调用：

```typescript
// 保存在 ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';
export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}

// 后续在任意一次 Agent 执行中直接复用：
import { saveSheetAsCsv } from './skills/save-sheet-as-csv';
const csvPath = await saveSheetAsCsv('abc123');
```

这与 **Skills（技能）** 的理念严丝合缝——也就是由可复用指令、脚本与资源构成的文件夹，用来帮助模型提升专项任务表现。给这些沉淀下来的函数配上 `SKILL.md` 文件，就成了一个结构化技能，模型随时可以查阅并调用。随着时间推移，你的 Agent 会逐步积累起属于自己的高阶工具箱，持续演化出最适合自身高效工作的脚手架。

### 5. 权衡代价：安全沙箱复杂度

当然，代码执行并非没有代价。运行 Agent 现场生成的代码，需要一套具备严格隔离、资源限额与监控能力的**安全沙箱基础设施**——这是直接 Tool Calling 所不需要的运维开销。工程落地时，需要结合你的工具规模与数据量级，权衡 Token/延迟收益与沙箱建设成本。

## 总结

MCP 为 Agent 连接万千系统打下了通用协议地基；但当接入服务器成百上千时，直接工具调用带来的定义膨胀与中间结果往返会迅速拖垮效率。

上下文管理、工具编排、状态持久化——这些看似崭新的 Agent 难题，其实在传统软件工程里早有成熟答案。**代码执行模式把软件工程的成熟范式引入了 MCP**，让模型用自己最拿手的编程语言去高效驾驭工具生态。如果你在生产中落地了这套方案，我们非常鼓励你把实践心得分享给 MCP 社区。

## 致谢

本文由 Adam Jones 与 Conor Kelly 撰写，感谢 Jeremy Fox、Jerome Swannack、Stuart Ritchie、Molly Vorwerck、Matt Samuels 与 Maggie Vo 在成稿过程中提供的宝贵反馈。
