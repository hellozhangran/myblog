import * as React from "react"
import Image from "next/image"
import Link from "next/link"

import { cn } from "@/lib/utils"
import {
  Callout,
  Epigraph,
  SummaryGrid,
  SummaryCard,
  CompareGrid,
  CompareCard,
  CycleList,
  CycleItem,
  CycleBreak,
  StageList,
  StageItem,
  LoopStrip,
  PillList,
  PhaseGrid,
  PhaseCard,
  ProtocolBlock,
  ProtocolSubhead,
  AlarmList,
  GameGrid,
  GameCard,
  InteractiveChecklist,
} from "@/components/article-blocks"

const components = {
  h1: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      className={cn(
        "mt-10 mb-6 scroll-m-24 text-[2rem] leading-[1.3] font-extrabold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className={cn(
        "mt-12 mb-5 scroll-m-24 border-b border-border pb-3 text-[1.5rem] leading-[1.38] font-extrabold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className={cn(
        "mt-7 mb-3.5 scroll-m-24 text-[1.2rem] leading-[1.45] font-bold tracking-tight text-foreground",
        className
      )}
      {...props}
    />
  ),
  h4: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4
      className={cn(
        "mt-6 mb-3 scroll-m-24 text-[1.08rem] leading-[1.5] font-bold text-foreground",
        className
      )}
      {...props}
    />
  ),
  h5: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h5
      className={cn(
        "mt-5 mb-2 scroll-m-24 text-[1rem] leading-[1.6] font-semibold text-foreground",
        className
      )}
      {...props}
    />
  ),
  h6: ({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h6
      className={cn(
        "mt-4 mb-2 scroll-m-24 text-[0.9rem] leading-[1.6] font-semibold text-muted-foreground",
        className
      )}
      {...props}
    />
  ),
  a: ({ className, ...props }: React.HTMLAttributes<HTMLAnchorElement>) => (
    <a
      className={cn(
        "font-medium text-[var(--brand)] underline decoration-[var(--brand)]/50 underline-offset-4 transition-colors hover:decoration-[var(--brand)]",
        className
      )}
      {...props}
    />
  ),
  p: ({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p
      className={cn(
        "my-4.5 text-[length:var(--article-font-size)] leading-[var(--article-line-height)] text-[var(--ink-body)] transition-[font-size] duration-150",
        className
      )}
      {...props}
    />
  ),
  strong: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <strong className={cn("font-bold text-foreground", className)} {...props} />
  ),
  ul: ({ className, ...props }: React.HTMLAttributes<HTMLUListElement>) => (
    <ul
      className={cn(
        "my-5 ml-5 list-disc space-y-2 text-[length:var(--article-font-size)] leading-[var(--article-line-height)] text-[var(--ink-body)] marker:text-[var(--brand)]",
        className
      )}
      {...props}
    />
  ),
  ol: ({ className, ...props }: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className={cn(
        "my-5 ml-5 list-decimal space-y-2 text-[length:var(--article-font-size)] leading-[var(--article-line-height)] text-[var(--ink-body)] marker:font-semibold marker:text-[var(--brand)]",
        className
      )}
      {...props}
    />
  ),
  li: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <li className={cn("pl-1", className)} {...props} />
  ),
  blockquote: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <blockquote
      className={cn(
        "my-6 rounded-r-xl border border-border border-l-4 border-l-[var(--amber)] bg-card px-5 py-4 text-[length:var(--article-font-size)] leading-[var(--article-line-height)] text-foreground shadow-xs [&>p]:my-1.5 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0",
        className
      )}
      {...props}
    />
  ),
  img: ({
    className,
    alt,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={cn("my-6 max-w-full rounded-xl border border-border shadow-xs", className)}
      alt={alt}
      {...props}
    />
  ),
  hr: ({ ...props }: React.HTMLAttributes<HTMLHRElement>) => (
    <hr className="my-9 border-border" {...props} />
  ),
  table: ({ className, ...props }: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 w-full overflow-x-auto rounded-xl border border-border bg-card">
      <table
        className={cn(
          "w-full border-collapse text-left text-[15px]",
          className
        )}
        {...props}
      />
    </div>
  ),
  tr: ({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
    <tr className={cn("border-b border-border last:border-b-0", className)} {...props} />
  ),
  th: ({ className, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <th
      className={cn(
        "bg-[var(--paper-subtle)] px-4 py-3 text-left font-bold text-foreground",
        className
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }: React.HTMLAttributes<HTMLTableCellElement>) => (
    <td
      className={cn(
        "px-4 py-3 text-left leading-[1.65] text-[var(--ink-body)]",
        className
      )}
      {...props}
    />
  ),
  pre: ({ className, ...props }: React.HTMLAttributes<HTMLPreElement>) => (
    <pre
      className={cn(
        "my-6 overflow-x-auto rounded-xl border border-border bg-[#16181c] p-4 text-[13.5px] leading-[1.7] text-[#e6e4de]",
        className
      )}
      {...props}
    />
  ),
  code: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <code
      className={cn(
        "rounded-md bg-[var(--paper-subtle)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--brand-ink)] [pre_&]:bg-transparent [pre_&]:p-0 [pre_&]:text-inherit",
        className
      )}
      {...props}
    />
  ),
  small: ({ className, ...props }: React.HTMLAttributes<HTMLElement>) => (
    <small className={cn("text-[80%] text-muted-foreground", className)} {...props} />
  ),
  Image,
  Link: ({ className, ...props }: React.ComponentProps<typeof Link>) => (
    <Link
      className={cn(
        "font-medium text-[var(--brand)] underline underline-offset-4 transition-colors hover:opacity-80",
        className
      )}
      {...props}
    />
  ),
  LinkedCard: ({ className, ...props }: React.ComponentProps<typeof Link>) => (
    <Link
      className={cn(
        "flex w-full flex-col items-center rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xs transition-colors hover:border-[var(--brand)] sm:p-10",
        className
      )}
      {...props}
    />
  ),
  // 杂志风可复用 MDX 视觉组件
  Callout,
  Epigraph,
  SummaryGrid,
  SummaryCard,
  CompareGrid,
  CompareCard,
  CycleList,
  CycleItem,
  CycleBreak,
  StageList,
  StageItem,
  LoopStrip,
  PillList,
  PhaseGrid,
  PhaseCard,
  ProtocolBlock,
  ProtocolSubhead,
  AlarmList,
  GameGrid,
  GameCard,
  InteractiveChecklist,
}

export { components }
