import { allBlogs } from "content-collections";
import Link from "next/link";
import { config } from "@/lib/config";
import { sortBlogsByCollectedDate } from "@/lib/tags";
import { ArticleCard } from "@/components/article-card";
import { ArrowRight } from "lucide-react";

/**
 * 博客首页：暖纸米色背景 + 个人简介 + 精选文章卡片列表
 */
export default function Home() {
  // 按博客收录/更新时间（updated 优先，回退 date）倒序展示，让新收录的经典好文排在最前
  const blogs = sortBlogsByCollectedDate(
    allBlogs.filter((blog: any) => blog.featured === true)
  );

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
            <ArticleCard key={blog.slug} blog={blog} headingLevel="h3" />
          ))}
        </div>
      </section>
    </main>
  );
}
