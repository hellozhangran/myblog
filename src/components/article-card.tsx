import Link from "next/link";
import count from "word-count";
import { formatDate } from "@/lib/utils";
import { tagToSlug } from "@/lib/tags";

export interface ArticleCardBlog {
  slug: string;
  title: string;
  badge?: string;
  summary?: string;
  date?: string;
  updated?: string;
  content: string;
  tags?: string[];
}

interface ArticleCardProps {
  blog: ArticleCardBlog;
  headingLevel?: "h2" | "h3";
  activeTagSlug?: string;
}

/**
 * 暖纸风格文章卡片：使用 stretched-link 保持整卡可点，同时允许底部 #Tag 胶囊独立跳转（避免 <a> 嵌套）
 */
export function ArticleCard({
  blog,
  headingLevel = "h2",
  activeTagSlug,
}: ArticleCardProps) {
  const Heading = headingLevel;

  return (
    <article className="group relative rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/60 hover:shadow-md">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        {blog.badge ? (
          <span className="inline-flex items-center rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--brand-ink)]">
            {blog.badge}
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-[var(--paper-subtle)] px-2.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground">
            随笔
          </span>
        )}
        <span className="text-xs text-muted-foreground tabular-nums">
          {formatDate(blog.updated || blog.date || "")} · {count(blog.content)} 字
        </span>
      </div>

      <Heading className="mb-2 text-[19px] font-bold leading-snug text-foreground transition-colors group-hover:text-[var(--brand)]">
        <Link
          href={`/blog/${blog.slug}`}
          className="after:absolute after:inset-0 after:content-['']"
        >
          {blog.title}
        </Link>
      </Heading>

      {blog.summary && (
        <p className="line-clamp-2 text-[14.5px] leading-[1.75] text-[var(--ink-body)]">
          {blog.summary}
        </p>
      )}

      {blog.tags && blog.tags.length > 0 && (
        <div className="relative z-10 mt-3.5 flex flex-wrap items-center gap-1.5">
          {blog.tags.map((tag) => {
            const slug = tagToSlug(tag);
            const isActive = activeTagSlug === slug;
            return (
              <Link
                key={slug}
                href={`/tags/${encodeURIComponent(slug)}`}
                className={
                  isActive
                    ? "inline-flex items-center rounded-md border border-[var(--brand)] bg-[var(--brand-soft)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--brand-ink)] transition-colors"
                    : "inline-flex items-center rounded-md border border-border/80 bg-[var(--paper-subtle)]/70 px-2 py-0.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-[var(--brand)]/60 hover:bg-[var(--brand-soft)] hover:text-[var(--brand-ink)]"
                }
              >
                #{tag}
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
}
