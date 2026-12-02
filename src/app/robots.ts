import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

/**
 * 动态生成站点 robots.txt，指向正确的生产域名 sitemap
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = config.site.url.replace(/\/$/, "");
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
