import { type Metadata } from "next";
import { allBlogs } from "content-collections";
import Link from "next/link";
import count from "word-count";
import { config } from "@/lib/config";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: `文章 | ${config.site.title}`,
  description: `Blogs of ${config.site.title}`,
  keywords: `${config.site.title}, blogs, ${config.site.title} blogs`,
};

/**
 * 全部文章归档列表页：与首页统一的暖纸卡片设计
 */
export default function BlogPage() {
  // 按博客收录/更新时间（updated 优先，回退 date）倒序排列，与首页保持一致
  const blogs = [...allBlogs].sort((a: any, b: any) => {
    const diff =
      new Date(b.updated || b.date).getTime() -
      new Date(a.updated || a.date).getTime();
    return diff !== 0
      ? diff
      : new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  return (
    <main className="mx-auto max-w-[52rem] px-4 py-12 md:px-6 md:py-16">
      <header className="mb-10 border-b border-border pb-6">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-foreground">
          全部文章
        </h1>
        <p className="text-sm text-muted-foreground">
          共收录 {blogs.length} 篇原创与精选译文
        </p>
      </header>

      <div className="space-y-4">
        {blogs.map((blog: any) => (
          <article key={blog.slug}>
            <Link
              href={`/blog/${blog.slug}`}
              className="group block rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/60 hover:shadow-md"
            >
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
                  {formatDate(blog.updated || blog.date)} · {count(blog.content)} 字
                </span>
              </div>

              <h2 className="mb-2 text-[19px] font-bold leading-snug text-foreground transition-colors group-hover:text-[var(--brand)]">
                {blog.title}
              </h2>

              {blog.summary && (
                <p className="line-clamp-2 text-[14.5px] leading-[1.75] text-[var(--ink-body)]">
                  {blog.summary}
                </p>
              )}
            </Link>
          </article>
        ))}
      </div>
    </main>
  );
}
