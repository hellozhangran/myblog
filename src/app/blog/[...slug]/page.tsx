import { allBlogs } from "content-collections";
import type { Metadata } from "next";
import { absoluteUrl, formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import { getTableOfContents } from "@/lib/toc";
import {
  DashboardTableOfContents,
  MobileTableOfContents,
} from "@/components/toc";
import { ReadingProgress } from "@/components/reading-progress";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import count from "word-count";
import { components } from "@/components/mdx-components";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import "highlight.js/styles/github-dark.min.css";
import GiscusComments from "@/components/giscus-comments";
import { GoToTop } from "@/components/go-to-top";
import "katex/dist/katex.min.css";
import { config } from "@/lib/config";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";

type BlogsPageProps = {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const options = {
  mdxOptions: {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeKatex, rehypeHighlight, rehypeSlug],
  },
};

async function getBlogsFromParams(slugs: string[]) {
  const slug = slugs?.join("/") || "";
  const blog = allBlogs.find((blog: any) => blog.slug === slug);
  return blog || null;
}

export async function generateMetadata({
  params,
}: BlogsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogsFromParams(slug);

  if (!blog) {
    return {};
  }

  return {
    title: `${blog.title} | ${config.site.title}`,
    description: blog.summary || blog.title,
    keywords: blog.keywords,
    openGraph: {
      title: blog.title,
      description: blog.summary || blog.title,
      type: config.seo.openGraph.type,
      url: absoluteUrl("/" + blog.slug),
      images: [{ url: config.site.image }],
    },
    twitter: {
      card: config.seo.twitter.card,
      title: blog.title,
      description: blog.summary || blog.title,
      images: [{ url: config.site.image }],
      creator: config.seo.twitter.creator,
    },
  };
}

export async function generateStaticParams(): Promise<string[]> {
  // @ts-ignore
  return allBlogs.map((blog: any) => ({
    slug: blog.slug.split("/"),
  }));
}

/**
 * 文章详情页：暖纸米色杂志排版 + 顶部阅读进度条 + 右侧固定目录导航
 */
export default async function BlogPage(props: BlogsPageProps) {
  const { slug } = await props.params;
  const blog = await getBlogsFromParams(slug);

  if (!blog) {
    notFound();
  }

  const toc = await getTableOfContents(blog.content);
  const words = count(blog.content);
  const readMinutes = Math.max(1, Math.round(words / 450));

  return (
    <>
      <ReadingProgress />
      <main className="relative mx-auto max-w-[74rem] px-4 py-10 md:px-6 lg:py-12 xl:grid xl:grid-cols-[minmax(0,1fr)_276px] xl:gap-12">
        {/* 左侧主文章阅读区 */}
        <article className="mx-auto w-full max-w-[49rem] min-w-0">
          {/* 返回列表 */}
          <div className="mb-6">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-[var(--brand)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回全部文章
            </Link>
          </div>

          {/* 杂志风格 Hero 头部 */}
          <header className="mb-8 border-b border-border pb-8">
            {blog.badge && (
              <div className="mb-4 inline-flex items-center rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold tracking-wide text-[var(--brand-ink)]">
                {blog.badge}
              </div>
            )}

            <h1 className="mb-3 text-[28px] leading-[1.28] font-extrabold tracking-tight text-foreground sm:text-[36px]">
              {blog.title}
            </h1>

            {blog.subtitle && (
              <p className="mb-5 text-[15.5px] italic text-muted-foreground">
                {blog.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] text-muted-foreground">
              {blog.author && (
                <span>
                  作者：<strong className="font-semibold text-foreground">{blog.author}</strong>
                </span>
              )}
              <span>{formatDate(blog.date)}</span>
              <span>
                {words} 字 · 约 {readMinutes} 分钟
              </span>
              {blog.sourceUrl && (
                <a
                  href={blog.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] underline decoration-dashed underline-offset-4 hover:opacity-80"
                >
                  查看原文
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </header>

          {/* 窄屏折叠目录 */}
          <MobileTableOfContents toc={toc} />

          {/* 正文内容 */}
          <div className="article-content">
            <MDXRemote
              source={blog.content}
              components={components}
              options={options}
            />
          </div>

          <div className="mt-14 border-t border-border pt-8">
            <GiscusComments />
          </div>
        </article>

        {/* 右侧固定目录导航栏（桌面端显示） */}
        <aside className="hidden xl:block" aria-label="文章目录导航">
          <div className="sticky top-24 flex flex-col gap-4">
            <DashboardTableOfContents toc={toc} />
            <div className="flex justify-end">
              <GoToTop />
            </div>
          </div>
        </aside>
      </main>
    </>
  );
}
