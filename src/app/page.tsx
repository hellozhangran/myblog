import { allBlogs } from "content-collections";
import Link from "next/link";
import count from "word-count";
import { config } from "@/lib/config";
import { formatDate } from "@/lib/utils";
import { ArrowRight } from "lucide-react";

/**
 * 博客首页：暖纸米色背景 + 个人简介 + 精选文章卡片列表
 */
export default function Home() {
  // 按博客收录/更新时间（updated 优先，回退 date）倒序展示，让新收录的经典好文排在最前
  const blogs = allBlogs
    .filter((blog: any) => blog.featured === true)
    .sort((a: any, b: any) => {
      const diff =
        new Date(b.updated || b.date).getTime() -
        new Date(a.updated || a.date).getTime();
      return diff !== 0
        ? diff
        : new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  return (
    <main className="mx-auto max-w-[52rem] px-4 py-12 md:px-6 md:py-16">
      {/* 个人介绍部分 */}
      <section className="mb-14 border-b border-border pb-10">
        <div className="mb-3 inline-flex items-center rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold tracking-wide text-[var(--brand-ink)]">
          个人写作 · 深度收藏 · 长期主义
        </div>
        <h1 className="mb-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          {config.site.title}
        </h1>
        <p className="max-w-2xl text-[16.5px] leading-[1.85] text-[var(--ink-body)]">
          {config.author.bio}
        </p>
      </section>

      {/* 推荐阅读列表 */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold tracking-tight text-foreground">
            推荐阅读
          </h2>
          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] transition-opacity hover:opacity-80"
          >
            全部文章
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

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

                <h3 className="mb-2 text-[19px] font-bold leading-snug text-foreground transition-colors group-hover:text-[var(--brand)]">
                  {blog.title}
                </h3>

                {blog.summary && (
                  <p className="line-clamp-2 text-[14.5px] leading-[1.75] text-[var(--ink-body)]">
                    {blog.summary}
                  </p>
                )}
              </Link>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
