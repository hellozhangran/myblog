import { allBlogs, allBlogEns } from "content-collections";
import type { Metadata } from "next";
import { absoluteUrl, formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import { getTableOfContents } from "@/lib/toc";
import { ReadingProgress } from "@/components/reading-progress";
import {
  BilingualArticle,
  type ArticleVariantData,
} from "@/components/bilingual-article";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import count from "word-count";
import { components } from "@/components/mdx-components";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import "highlight.js/styles/github-dark.min.css";
import "katex/dist/katex.min.css";
import { config } from "@/lib/config";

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
  const blog = allBlogs.find((item: any) => item.slug === slug);
  return blog || null;
}

/**
 * 格式化英文版日期显示（如 Nov 30, 2026）
 */
function formatEnDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/**
 * 构造文章详情页 Hero 头部的时间标签：
 * 收录/译文文章（带 sourceUrl 且收录日与原文发布日不同）同时展示收录时间与原作者发布时间
 */
function buildArticleDateLabel(
  publishedDate: string,
  collectedDate: string | undefined,
  isCollectedPost: boolean,
  lang: "zh" | "en"
): string {
  const pubFormatted =
    lang === "zh" ? formatDate(publishedDate) : formatEnDate(publishedDate);
  if (!isCollectedPost || !collectedDate) return pubFormatted;

  const colFormatted =
    lang === "zh" ? formatDate(collectedDate) : formatEnDate(collectedDate);
  if (colFormatted === pubFormatted) return pubFormatted;

  return lang === "zh"
    ? `收录于 ${colFormatted} · 原文 ${pubFormatted}`
    : `Collected ${colFormatted} · Original ${pubFormatted}`;
}

export async function generateMetadata({
  params,
}: BlogsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const blog = await getBlogsFromParams(slug);

  if (!blog) {
    return {};
  }

  const canonicalUrl = absoluteUrl(`/blog/${blog.slug}`);
  const description = blog.summary || blog.title;

  return {
    title: blog.title,
    description,
    keywords: blog.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: blog.title,
      description,
      type: "article",
      locale: config.seo.openGraph.locale,
      url: canonicalUrl,
      publishedTime: blog.date,
      modifiedTime: blog.updated || blog.date,
      authors: [blog.author || config.author.name],
      images: [
        {
          url: config.site.image,
          width: 1200,
          height: 630,
          alt: blog.title,
        },
      ],
    },
    twitter: {
      card: config.seo.twitter.card,
      title: blog.title,
      description,
      images: [config.site.image],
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
 * 文章详情页：SSG 预渲染中英双份内容、目录与 BlogPosting 结构化数据（JSON-LD）
 */
export default async function BlogPage(props: BlogsPageProps) {
  const { slug } = await props.params;
  const blog = await getBlogsFromParams(slug);

  if (!blog) {
    notFound();
  }

  const enBlog = allBlogEns.find((item: any) => item.slug === blog.slug);

  const zhToc = await getTableOfContents(blog.content);
  const zhWords = count(blog.content);
  const zhData: ArticleVariantData = {
    title: blog.title,
    subtitle: blog.subtitle,
    badge: blog.badge,
    author: blog.author,
    sourceUrl: blog.sourceUrl,
    tags: blog.tags,
    dateLabel: buildArticleDateLabel(
      blog.date,
      blog.updated,
      Boolean(blog.sourceUrl),
      "zh"
    ),
    wordCountLabel: `${zhWords} 字`,
    readTimeLabel: `约 ${Math.max(1, Math.round(zhWords / 450))} 分钟`,
    toc: zhToc,
    content: (
      <MDXRemote source={blog.content} components={components} options={options} />
    ),
  };

  let enData: ArticleVariantData | null = null;
  if (enBlog) {
    const enToc = await getTableOfContents(enBlog.content);
    const enWords = enBlog.content.trim().split(/\s+/).filter(Boolean).length;
    enData = {
      title: enBlog.title,
      subtitle: enBlog.subtitle,
      badge: enBlog.badge,
      author: enBlog.author,
      sourceUrl: enBlog.sourceUrl || blog.sourceUrl,
      tags: blog.tags,
      dateLabel: buildArticleDateLabel(
        enBlog.date,
        enBlog.updated || blog.updated,
        Boolean(enBlog.sourceUrl || blog.sourceUrl),
        "en"
      ),
      wordCountLabel: `${enWords.toLocaleString("en-US")} words`,
      readTimeLabel: `${Math.max(1, Math.round(enWords / 240))} min read`,
      toc: enToc,
      content: (
        <MDXRemote
          source={enBlog.content}
          components={components}
          options={options}
        />
      ),
    };
  }

  const canonicalUrl = absoluteUrl(`/blog/${blog.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: blog.title,
    alternativeHeadline: blog.subtitle,
    description: blog.summary || blog.title,
    datePublished: blog.date,
    dateModified: blog.updated || blog.date,
    inLanguage: "zh-CN",
    url: canonicalUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    image: config.site.image,
    keywords: blog.keywords?.join(", "),
    author: {
      "@type": "Person",
      name: blog.author || config.author.name,
    },
    publisher: {
      "@type": "Person",
      name: config.author.name,
      url: config.site.url,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ReadingProgress />
      <BilingualArticle zh={zhData} en={enData} />
    </>
  );
}
