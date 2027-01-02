import { type Metadata } from "next";
import { allBlogs } from "content-collections";
import { config } from "@/lib/config";
import { getAllTags, sortBlogsByCollectedDate } from "@/lib/tags";
import { ArticleCard } from "@/components/article-card";
import { TagFilterBar } from "@/components/tag-filter-bar";

export const metadata: Metadata = {
  title: `文章 | ${config.site.title}`,
  description: `Blogs of ${config.site.title}`,
  keywords: `${config.site.title}, blogs, ${config.site.title} blogs`,
};

/**
 * 全部文章归档列表页：顶部标签筛选导航 + 暖纸卡片列表
 */
export default function BlogPage() {
  const blogs = sortBlogsByCollectedDate(allBlogs);
  const allTags = getAllTags(allBlogs);

  return (
    <main className="mx-auto max-w-[52rem] px-4 py-12 md:px-6 md:py-16">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-foreground">
          全部文章
        </h1>
        <p className="text-sm text-muted-foreground">
          共收录 {blogs.length} 篇原创与精选译文
        </p>
      </header>

      <TagFilterBar tags={allTags} totalCount={blogs.length} />

      <div className="space-y-4">
        {blogs.map((blog: any) => (
          <ArticleCard key={blog.slug} blog={blog} headingLevel="h2" />
        ))}
      </div>
    </main>
  );
}
