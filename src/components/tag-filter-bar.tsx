import Link from "next/link";
import { type TagSummary } from "@/lib/tags";

interface TagFilterBarProps {
  tags: TagSummary[];
  totalCount: number;
  activeTagSlug?: string;
}

/**
 * 顶部标签筛选导航条：复用于 /blog 与 /tags/[tag]，支持一键在「全部」和各核心主题间切换
 */
export function TagFilterBar({
  tags,
  totalCount,
  activeTagSlug,
}: TagFilterBarProps) {
  if (tags.length === 0) return null;

  const isAll = !activeTagSlug;

  return (
    <nav aria-label="按标签筛选文章" className="mb-8 flex flex-wrap items-center gap-2">
      <Link
        href="/blog"
        className={
          isAll
            ? "inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)] bg-[var(--brand)] px-3 py-1 text-xs font-bold text-white shadow-xs transition-colors"
            : "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-[var(--brand)]/60 hover:text-[var(--brand)]"
        }
      >
        <span>全部</span>
        <span className={isAll ? "text-white/80 tabular-nums" : "text-muted-foreground/70 tabular-nums"}>
          {totalCount}
        </span>
      </Link>

      {tags.map((tag) => {
        const isActive = activeTagSlug === tag.slug;
        return (
          <Link
            key={tag.slug}
            href={`/tags/${encodeURIComponent(tag.slug)}`}
            className={
              isActive
                ? "inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)] bg-[var(--brand)] px-3 py-1 text-xs font-bold text-white shadow-xs transition-colors"
                : "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-[var(--ink-body)] transition-colors hover:border-[var(--brand)]/60 hover:bg-[var(--brand-soft)] hover:text-[var(--brand-ink)]"
            }
          >
            <span>#{tag.name}</span>
            <span className={isActive ? "text-white/80 tabular-nums" : "text-muted-foreground/70 tabular-nums"}>
              {tag.count}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
