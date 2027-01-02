import { defineCollection, defineConfig } from "@content-collections/core";

const blogSchema = (z: any) => ({
  title: z.string(),
  subtitle: z.string().optional(),
  badge: z.string().optional(),
  author: z.string().optional(),
  sourceUrl: z.string().optional(),
  date: z.string(),
  updated: z.string().optional(),
  featured: z.boolean().optional().default(false),
  summary: z.string().optional(),
  tags: z.array(z.string()).optional(),
  keywords: z.array(z.string()).optional(),
});

// 主文章集合（中文主版本），排除伴生英文文件 *.en.md，避免污染列表页
const blogs = defineCollection({
  name: "blogs",
  directory: "src/content/blog",
  include: "**/*.md",
  exclude: "**/*.en.md",
  schema: blogSchema,
  transform: async (document) => ({
    ...document,
    slug: `${document._meta.path}`,
  }),
});

// 英文原版伴生集合（<slug>.en.md），去掉末尾 .en 后与主文章 slug 一一对应
const blogEns = defineCollection({
  name: "blogEns",
  directory: "src/content/blog",
  include: "**/*.en.md",
  schema: blogSchema,
  transform: async (document) => ({
    ...document,
    slug: `${document._meta.path}`.replace(/\.en$/, ""),
  }),
});

const abouts = defineCollection({
  name: "abouts",
  directory: "src/content/about",
  include: "**/*.md",
  schema: (z) => ({
    title: z.string(),
    date: z.string(),
    updated: z.string().optional(),
    featured: z.boolean().optional().default(false),
    summary: z.string().optional(),
    keywords: z.array(z.string()).optional(),
  }),
  transform: async (document) => ({
    ...document,
    slug: `${document._meta.path}`,
  }),
});

export default defineConfig({
  collections: [blogs, blogEns, abouts],
});
