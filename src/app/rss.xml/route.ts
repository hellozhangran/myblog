import { allBlogs } from "content-collections";
import { config } from "@/lib/config";

export const dynamic = "force-static";

/**
 * 转义 XML 特殊字符，避免文章标题或摘要破坏 RSS 结构
 */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * 构建期静态生成最新 RSS 2.0 订阅源，自动包含全部已发布文章
 */
export async function GET() {
  const baseUrl = config.site.url.replace(/\/$/, "");
  // 按博客收录/更新时间倒序排列，确保新收录的经典文章出现在订阅流最前
  const sorted = [...allBlogs].sort((a, b) => {
    const diff =
      new Date(b.updated || b.date).getTime() -
      new Date(a.updated || a.date).getTime();
    return diff !== 0
      ? diff
      : new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const itemsXml = sorted
    .map((blog) => {
      const link = `${baseUrl}/blog/${blog.slug}`;
      const pubDate = new Date(blog.updated || blog.date).toUTCString();
      const desc = escapeXml(blog.summary || blog.title);
      return `    <item>
      <title>${escapeXml(blog.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${desc}</description>
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(config.site.rss.title)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(config.site.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
