export interface TagSummary {
  name: string;
  slug: string;
  count: number;
}

/**
 * 中文核心标签到干净 ASCII URL slug 的映射，避免分享链接出现冗长百分号编码
 */
const TAG_SLUG_MAP: Record<string, string> = {
  "AI 研发": "ai-engineering",
  "思考与成长": "growth",
  "理财投资": "investing",
  "内容创作": "content",
};

/**
 * 将标签名称转换为稳定、干净的 URL slug（优先查 ASCII 映射表，其余转小写短横线）
 */
export function tagToSlug(tag: string): string {
  const trimmed = tag.trim();
  if (TAG_SLUG_MAP[trimmed]) {
    return TAG_SLUG_MAP[trimmed];
  }
  return trimmed.toLowerCase().replace(/\s+/g, "-");
}

/**
 * 统一按博客收录/更新时间（updated 优先，回退 date）倒序排列文章
 */
export function sortBlogsByCollectedDate<T extends { date?: string; updated?: string }>(
  blogs: T[]
): T[] {
  return [...blogs].sort((a, b) => {
    const bRef = b.updated || b.date || "";
    const aRef = a.updated || a.date || "";
    const diff = new Date(bRef).getTime() - new Date(aRef).getTime();
    return diff !== 0
      ? diff
      : new Date(b.date || "").getTime() - new Date(a.date || "").getTime();
  });
}

/**
 * 统计全部文章的规范标签及文章计数，按文章数降序、名称升序排列
 */
export function getAllTags<T extends { tags?: string[] }>(blogs: T[]): TagSummary[] {
  const map = new Map<string, TagSummary>();

  for (const blog of blogs) {
    if (!blog.tags?.length) continue;
    // 单篇文章内按 slug 去重，避免重复计数
    const seen = new Set<string>();
    for (const rawTag of blog.tags) {
      const name = rawTag.trim();
      if (!name) continue;
      const slug = tagToSlug(name);
      if (seen.has(slug)) continue;
      seen.add(slug);

      const existing = map.get(slug);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(slug, { name, slug, count: 1 });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name, "zh-CN");
  });
}

/**
 * 根据路由参数中的 tag slug 查找对应的标签信息及归属文章列表（已按收录日倒序）
 */
export function getBlogsByTagSlug<
  T extends { date?: string; updated?: string; tags?: string[] }
>(blogs: T[], rawParam: string): { tag: TagSummary; blogs: T[] } | null {
  let decoded = rawParam;
  try {
    decoded = decodeURIComponent(rawParam);
  } catch {
    decoded = rawParam;
  }
  const targetSlug = tagToSlug(decoded);
  const allTags = getAllTags(blogs);
  const matchedTag = allTags.find((item) => item.slug === targetSlug);
  if (!matchedTag) return null;

  const filtered = blogs.filter((blog) =>
    (blog.tags || []).some((t) => tagToSlug(t) === targetSlug)
  );

  return {
    tag: matchedTag,
    blogs: sortBlogsByCollectedDate(filtered),
  };
}
