import * as React from "react";
import { cn } from "@/lib/utils";
import { InteractiveChecklist } from "./article-checklist";

/**
 * 青色左竖线金句高亮条
 */
export function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 rounded-r-xl border-l-4 border-[var(--brand)] bg-[var(--brand-soft)] px-5 py-4 text-[15.5px] font-semibold leading-[1.8] text-foreground [&>p]:m-0 [&>p]:text-foreground">
      {children}
    </div>
  );
}

/**
 * 名言警句卡片（带暖琥珀竖线与右对齐出处）
 */
export function Epigraph({
  cite,
  children,
}: {
  cite?: string;
  children: React.ReactNode;
}) {
  return (
    <blockquote className="my-6 rounded-xl border border-border border-l-4 border-l-[var(--amber)] bg-card px-6 py-5 shadow-xs">
      <div className="text-[16px] leading-[1.85] text-foreground [&>p]:m-0 [&>p]:text-foreground">
        {children}
      </div>
      {cite && (
        <cite className="mt-2.5 block text-right text-[13px] font-semibold not-italic text-muted-foreground">
          —— {cite}
        </cite>
      )}
    </blockquote>
  );
}

/**
 * 顶部三栏导读摘要卡片容器
 */
export function SummaryGrid({
  title = "🧭 三分钟核心导读",
  tag = "全篇逻辑总览",
  children,
}: {
  title?: string;
  tag?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="my-7 rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[15.5px] font-bold text-foreground">{title}</div>
        {tag && <span className="text-xs text-muted-foreground">{tag}</span>}
      </div>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">{children}</div>
    </div>
  );
}

/**
 * 导读摘要单卡片
 */
export function SummaryCard({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="mb-1.5 text-[11px] font-bold tracking-wider uppercase text-[var(--brand)]">
        {step}
      </div>
      <div className="mb-1.5 text-[14.5px] font-bold leading-snug text-foreground">
        {title}
      </div>
      <div className="text-[13px] leading-[1.7] text-[var(--ink-body)] [&>p]:m-0 [&>p]:text-[13px] [&>p]:leading-[1.7]">
        {children}
      </div>
    </div>
  );
}

/**
 * 双栏对比容器（如二阶改变 vs 一阶改变）
 */
export function CompareGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">{children}</div>
  );
}

/**
 * 双栏对比单卡片
 */
export function CompareCard({
  badge,
  title,
  primary = false,
  children,
}: {
  badge: string;
  title: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-5",
        primary
          ? "border-[var(--brand)] bg-[var(--brand-soft)]"
          : "border-border bg-card"
      )}
    >
      <span
        className={cn(
          "mb-2.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold",
          primary
            ? "bg-[var(--brand)] text-white"
            : "bg-[var(--paper-subtle)] text-muted-foreground"
        )}
      >
        {badge}
      </span>
      <div className="mb-1.5 text-[15.5px] font-bold text-foreground">{title}</div>
      <div className="text-[14px] leading-[1.7] text-[var(--ink-body)] [&>p]:m-0 [&>p]:text-[14px]">
        {children}
      </div>
    </div>
  );
}

/**
 * 编号流程步骤容器
 */
export function CycleList({ children }: { children: React.ReactNode }) {
  return <div className="my-6 grid gap-2.5">{children}</div>;
}

/**
 * 编号流程单步卡片
 */
export function CycleItem({
  num,
  children,
}: {
  num: string | number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5 rounded-xl border border-border bg-card px-4 py-3 text-[15px] leading-[1.7] text-[var(--ink-body)]">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--paper-subtle)] text-[13px] font-bold text-foreground">
        {num}
      </span>
      <div className="[&>p]:m-0">{children}</div>
    </div>
  );
}

/**
 * 流程关键打断提示条
 */
export function CycleBreak({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-[var(--rose-soft)] px-4 py-2.5 text-[13.5px] font-bold text-[var(--rose)]">
      {children}
    </div>
  );
}

/**
 * 阶梯发展阶段容器
 */
export function StageList({ children }: { children: React.ReactNode }) {
  return <div className="my-6 grid gap-2.5">{children}</div>;
}

/**
 * 阶梯发展阶段单卡
 */
export function StageItem({
  num,
  title,
  en,
  highlight = false,
  children,
}: {
  num: string;
  title: string;
  en?: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-[40px_1fr] items-start gap-3.5 rounded-xl border border-border bg-card px-4 py-3.5",
        highlight && "border-l-[3.5px] border-l-[var(--brand)]"
      )}
    >
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg text-[13.5px] font-extrabold tabular-nums",
          highlight
            ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
            : "bg-[var(--paper-subtle)] text-foreground"
        )}
      >
        {num}
      </div>
      <div>
        <div className="mb-1 text-[15px] font-bold text-foreground">
          {title}
          {en && (
            <span className="ml-1.5 text-xs font-medium text-muted-foreground">
              {en}
            </span>
          )}
        </div>
        <div className="text-[14px] leading-[1.7] text-[var(--ink-body)] [&>p]:m-0 [&>p]:text-[14px]">
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * 横向闭环流程条（如控制论 5 步）
 */
export function LoopStrip({ items }: { items: string[] }) {
  return (
    <div className="my-6 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-5 py-4">
      {items.map((label, idx) => (
        <React.Fragment key={label}>
          <span className="rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[13.5px] font-bold text-[var(--brand-ink)]">
            {label}
          </span>
          {idx < items.length - 1 && (
            <span className="text-sm font-bold text-muted-foreground">→</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

/**
 * 双列要点胶囊卡片
 */
export function PillList({ items }: { items: string[] }) {
  return (
    <ul className="my-6 grid list-none grid-cols-1 gap-x-5 gap-y-2.5 rounded-xl border border-border bg-card px-5 py-4 sm:grid-cols-2">
      {items.map((text) => (
        <li
          key={text}
          className="relative pl-4 text-[15px] font-medium leading-[1.7] text-foreground"
        >
          <span className="absolute left-0 top-[10px] h-[7px] w-[7px] rounded-full bg-[var(--brand)]" />
          {text}
        </li>
      ))}
    </ul>
  );
}

/**
 * 三阶段卡片容器
 */
export function PhaseGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 grid grid-cols-1 gap-3.5 md:grid-cols-3">{children}</div>
  );
}

/**
 * 三阶段单卡
 */
export function PhaseCard({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-1 text-[11.5px] font-bold text-[var(--amber)]">{step}</div>
      <div className="mb-1.5 text-[15px] font-bold text-foreground">{title}</div>
      <div className="text-[13.8px] leading-[1.68] text-[var(--ink-body)] [&>p]:m-0 [&>p]:text-[13.8px]">
        {children}
      </div>
    </div>
  );
}

/**
 * 实战协议模块大面板（支持晨/昼/夜三种顶部色条）
 */
export function ProtocolBlock({
  theme = "morning",
  badge,
  children,
}: {
  theme?: "morning" | "day" | "evening";
  badge?: string;
  children: React.ReactNode;
}) {
  const borderTop =
    theme === "morning"
      ? "border-t-[var(--amber)]"
      : theme === "evening"
      ? "border-t-[var(--indigo)]"
      : "border-t-[var(--brand)]";

  return (
    <div
      className={cn(
        "my-7 rounded-2xl border border-border border-t-4 bg-card p-5 sm:p-7 shadow-xs",
        borderTop
      )}
    >
      {badge && (
        <div className="mb-2">
          <span className="inline-block rounded-full bg-[var(--paper-subtle)] px-3 py-0.5 text-xs font-bold text-muted-foreground">
            {badge}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}

/**
 * 协议内部分节小标题
 */
export function ProtocolSubhead({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-6 mb-3 flex items-center gap-2.5 text-[13.5px] font-bold tracking-wide text-[var(--brand-ink)]">
      <span>{children}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/**
 * 定时提醒时间轴列表
 */
export function AlarmList({
  items,
}: {
  items: { time: string; text: string }[];
}) {
  return (
    <div className="my-4 grid gap-2.5">
      {items.map((item) => (
        <div
          key={item.time}
          className="grid grid-cols-1 items-center gap-2 rounded-xl border border-border bg-background px-4 py-3 sm:grid-cols-[86px_1fr] sm:gap-3.5"
        >
          <span className="w-fit rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 font-mono text-[13px] font-bold text-[var(--brand-ink)] sm:w-full sm:text-center">
            {item.time}
          </span>
          <span className="text-[15px] font-medium leading-[1.65] text-foreground">
            {item.text}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * 游戏化 6 要素双列面板
 */
export function GameGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">{children}</div>
  );
}

/**
 * 游戏化要素单卡
 */
export function GameCard({
  name,
  role,
  variant = "default",
  sub,
  children,
}: {
  name: string;
  role: string;
  variant?: "default" | "danger" | "boss" | "rule";
  sub?: string;
  children: React.ReactNode;
}) {
  const pillClass =
    variant === "danger"
      ? "bg-[var(--rose-soft)] text-[var(--rose)]"
      : variant === "boss"
      ? "bg-[var(--amber-soft)] text-[var(--amber)]"
      : variant === "rule"
      ? "bg-[var(--indigo-soft)] text-[var(--indigo)]"
      : "bg-[var(--brand-soft)] text-[var(--brand-ink)]";

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-[15.5px] font-bold text-foreground">{name}</span>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold",
            pillClass
          )}
        >
          {role}
        </span>
      </div>
      <div className="text-[14px] leading-[1.68] text-[var(--ink-body)] [&>p]:m-0 [&>p]:text-[14px]">
        {children}
      </div>
      {sub && (
        <div className="mt-2.5 border-t border-dashed border-border pt-2.5 text-[13px] leading-[1.6] text-muted-foreground">
          {sub}
        </div>
      )}
    </div>
  );
}

export { InteractiveChecklist };
