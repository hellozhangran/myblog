// @ts-nocheck

"use client"

import * as React from "react"
import { ListTree, ChevronDown } from "lucide-react"

import { TableOfContents } from "@/lib/toc"
import { cn } from "@/lib/utils"
import { useReadingPreferences } from "@/components/reading-preferences"

interface TocProps {
  toc: TableOfContents
}

/**
 * 扁平化提取所有目录锚点 ID，供滚动监听计算当前激活章节
 */
function flattenTocIds(items): string[] {
  if (!items?.length) return []
  const ids: string[] = []
  for (const item of items) {
    if (item?.url?.startsWith("#")) {
      ids.push(item.url.slice(1))
    }
    if (item?.items?.length) {
      ids.push(...flattenTocIds(item.items))
    }
  }
  return ids
}

/**
 * 监听窗口滚动，计算阅读百分比与当前滚过的最后一个标题 ID
 */
function useReadingSpy(itemIds: string[]) {
  const [activeId, setActiveId] = React.useState<string | null>(itemIds[0] ?? null)
  const [progress, setProgress] = React.useState(0)

  React.useEffect(() => {
    let ticking = false

    const update = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )
      setProgress(Math.min(100, Math.max(0, Math.round((scrollTop / maxScroll) * 100))))

      // 兼容中文标题被 rehype-slug 编码或直接保留的情况
      const offset = 135
      let current = itemIds[0] ?? null
      for (const rawId of itemIds) {
        const el =
          document.getElementById(rawId) ||
          document.getElementById(decodeURIComponent(rawId))
        if (el && el.getBoundingClientRect().top <= offset) {
          current = rawId
        }
      }
      setActiveId(current)
      ticking = false
    }

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update)
        ticking = true
      }
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [itemIds])

  return { activeId, progress }
}

/**
 * 桌面端右侧固定目录卡片组件
 */
export function DashboardTableOfContents({ toc }: TocProps) {
  const { lang, hasEnVersion } = useReadingPreferences()
  const isEn = hasEnVersion && lang === "en"
  const itemIds = React.useMemo(() => flattenTocIds(toc?.items), [toc])
  const { activeId, progress } = useReadingSpy(itemIds)

  if (!toc?.items?.length) {
    return null
  }

  return (
    <div className="rounded-2xl border border-border bg-card/85 p-4 shadow-xs backdrop-blur-xs">
      <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[var(--brand)]">
          <ListTree className="h-3.5 w-3.5" />
          {isEn ? "On This Page" : "文章目录"}
        </span>
        <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
          {progress}%
        </span>
      </div>
      <div className="max-h-[calc(100vh-14rem)] overflow-y-auto pr-1">
        <Tree tree={toc} activeItem={activeId} />
      </div>
    </div>
  )
}

/**
 * 移动端 / 窄屏可折叠目录条（放在文章正文上方）
 */
export function MobileTableOfContents({ toc }: TocProps) {
  const [open, setOpen] = React.useState(false)
  const itemIds = React.useMemo(() => flattenTocIds(toc?.items), [toc])
  const { activeId } = useReadingSpy(itemIds)

  if (!toc?.items?.length) {
    return null
  }

  return (
    <div className="mb-6 rounded-xl border border-border bg-card xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-bold text-foreground cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 text-[var(--brand)]">
          <ListTree className="h-4 w-4" />
          文章目录导航
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>
      {open && (
        <div
          className="border-t border-border px-3 py-2.5"
          onClick={() => setOpen(false)}
        >
          <Tree tree={toc} activeItem={activeId} />
        </div>
      )}
    </div>
  )
}

interface TreeProps {
  tree: TableOfContents
  level?: number
  activeItem?: string | null
}

function Tree({ tree, level = 1, activeItem }: TreeProps) {
  return tree?.items?.length && level < 4 ? (
    <ul
      className={cn(
        "m-0 list-none space-y-0.5 p-0",
        level !== 1 && "mt-1 ml-3 border-l border-border pl-2.5"
      )}
    >
      {tree.items.map((item, index) => {
        const isActive =
          item.url === `#${activeItem}` ||
          decodeURIComponent(item.url || "") === `#${decodeURIComponent(activeItem || "")}`

        return (
          <li key={index} className="m-0">
            <a
              href={item.url}
              className={cn(
                "block rounded-lg px-2.5 py-1.5 text-[13px] leading-[1.45] no-underline transition-colors",
                level > 1 && "text-[12.5px] py-1",
                isActive
                  ? "bg-[var(--brand-soft)] font-semibold text-[var(--brand-ink)]"
                  : "text-muted-foreground hover:bg-[var(--paper-subtle)] hover:text-foreground"
              )}
            >
              {item.title}
            </a>
            {item.items?.length ? (
              <Tree tree={item} level={level + 1} activeItem={activeItem} />
            ) : null}
          </li>
        )
      })}
    </ul>
  ) : null
}
