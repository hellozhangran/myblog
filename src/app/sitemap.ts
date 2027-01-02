import type { MetadataRoute } from "next";
import { allBlogs } from "content-collections";
import { config } from "@/lib/config";
import { getAllTags } from "@/lib/tags";

/**
 * 基于 content-collections 动态生成完整绝对 URL 的 sitemap.xml，新增文章自动收录
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = config.site.url.replace(/\/$/, "");

  const latestPostDate = allBlogs.reduce((latest, blog) => {
    const d = new Date(blog.updated || blog.date);
    return d > latest ? d : latest;
  }, new Date("2025-04-05T00:00:00Z"));

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/blog`,
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date("2025-06-25T00:00:00Z"),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const postRoutes: MetadataRoute.Sitemap = allBlogs.map((blog) => ({
    url: `${baseUrl}/blog/${blog.slug}`,
    lastModified: new Date(blog.updated || blog.date),
    changeFrequency: "monthly",
    priority: blog.featured ? 0.85 : 0.75,
  }));

  const tagRoutes: MetadataRoute.Sitemap = getAllTags(allBlogs).map((tag) => ({
    url: `${baseUrl}/tags/${encodeURIComponent(tag.slug)}`,
    lastModified: latestPostDate,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...postRoutes, ...tagRoutes];
}
