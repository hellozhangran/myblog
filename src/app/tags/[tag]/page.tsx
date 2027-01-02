import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allBlogs } from "content-collections";
import { ArrowLeft } from "lucide-react";
import { config } from "@/lib/config";
import { absoluteUrl } from "@/lib/utils";
import { getAllTags, getBlogsByTagSlug } from "@/lib/tags";
import { ArticleCard } from "@/components/article-card";
import { TagFilterBar } from "@/components/tag-filter-bar";

type TagPageProps = {
  params: Promise<{ tag: string }>;
};

/**
 * 静态预渲染所有标签页，兼容英文与中文标签路径
 */
export async function generateStaticParams() {
  const tags = getAllTags(allBlogs);
  return tags.map((item) => ({
    tag: item.slug,
  }));
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { tag: rawTag } = await params;
  const matched = getBlogsByTagSlug(allBlogs, rawTag);
  if (!matched) return {};

  const canonicalUrl = absoluteUrl(`/tags/${encodeURIComponent(matched.tag.slug)}`);
  const title = `#${matched.tag.name} · 标签 | ${config.site.title}`;
  const description = `关于「${matched.tag.name}」的全部 ${matched.blogs.length} 篇文章归档`;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
    },
  };
}

/**
 * 标签合集页：聚合展示同一核心主题下的所有文章（按博客收录时间倒序）
 */
export default async function TagPage({ params }: TagPageProps) {
  const { tag: rawTag } = await params;
  const matched = getBlogsByTagSlug(allBlogs, rawTag);

  if (!matched) {
    notFound();
  }

  const allTags = getAllTags(allBlogs);

  return (
    <main className="mx-auto max-w-[52rem] px-4 py-12 md:px-6 md:py-16">
      <div className="mb-6">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-[var(--brand)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回全部文章
        </Link>
      </div>

      <header className="mb-8 border-b border-border pb-6">
        <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-foreground">
          #{matched.tag.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          共 {matched.blogs.length} 篇相关文章
        </p>
      </header>

      <TagFilterBar
        tags={allTags}
        totalCount={allBlogs.length}
        activeTagSlug={matched.tag.slug}
      />

      <div className="space-y-4">
        {matched.blogs.map((blog: any) => (
          <ArticleCard
            key={blog.slug}
            blog={blog}
            headingLevel="h2"
            activeTagSlug={matched.tag.slug}
          />
        ))}
      </div>
    </main>
  );
}
