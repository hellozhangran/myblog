"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { TableOfContents } from "@/lib/toc";
import { tagToSlug } from "@/lib/tags";
import {
  DashboardTableOfContents,
  MobileTableOfContents,
} from "@/components/toc";
import { GoToTop } from "@/components/go-to-top";
import { useReadingPreferences } from "@/components/reading-preferences";

export interface ArticleVariantData {
  title: string;
  subtitle?: string;
  badge?: string;
  author?: string;
  sourceUrl?: string;
  tags?: string[];
  dateLabel: string;
  wordCountLabel: string;
  readTimeLabel: string;
  toc: TableOfContents;
  content: React.ReactNode;
}

interface BilingualArticleProps {
  zh: ArticleVariantData;
  en?: ArticleVariantData | null;
}

interface ScrollAnchor {
  atTop: boolean;
  headingIndex: number;
  headingOffsetRatio: number;
  pageRatio: number;
}

/**
 * 双语文章容器：服务端预渲染中英双份内容，前端零刷新瞬切并按 h2 章节精准保持阅读位置
 */
export function BilingualArticle({ zh, en, children }: BilingualArticleProps & { children?: React.ReactNode }) {
  const { lang, setHasEnVersion, registerBeforeLangChange } =
    useReadingPreferences();

  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const pendingAnchorRef = React.useRef<ScrollAnchor | null>(null);

  const hasEn = Boolean(en);
  const activeLang = hasEn && lang === "en" ? "en" : "zh";
  const current = activeLang === "en" && en ? en : zh;

  // 告知顶栏按钮：当前文章是否存在英文原版
  React.useEffect(() => {
    setHasEnVersion(hasEn);
    return () => setHasEnVersion(false);
  }, [hasEn, setHasEnVersion]);

  // 注册语言切换前回调：记录当前所在第 k 个 h2 章节与全页滚动比例
  React.useEffect(() => {
    if (!hasEn) {
      registerBeforeLangChange(null);
      return;
    }

    const captureAnchor = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pageRatio = scrollY / maxScroll;

      if (scrollY < 180 || !contentRef.current) {
        pendingAnchorRef.current = {
          atTop: true,
          headingIndex: -1,
          headingOffsetRatio: 0,
          pageRatio,
        };
        return;
      }

      const headings = Array.from(contentRef.current.querySelectorAll("h2"));
      const triggerY = 140;
      let headingIndex = -1;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= triggerY) {
          headingIndex = i;
        }
      }

      // 计算当前在章节内的相对进度，换到目标语言后能更贴近原段落
      let headingOffsetRatio = 0;
      if (headingIndex >= 0) {
        const curTop = headings[headingIndex].getBoundingClientRect().top + scrollY;
        const nextTop =
          headingIndex + 1 < headings.length
            ? headings[headingIndex + 1].getBoundingClientRect().top + scrollY
            : document.documentElement.scrollHeight;
        const sectionSpan = Math.max(1, nextTop - curTop);
        headingOffsetRatio = Math.min(
          0.95,
          Math.max(0, (scrollY + triggerY - curTop) / sectionSpan)
        );
      }

      pendingAnchorRef.current = {
        atTop: false,
        headingIndex,
        headingOffsetRatio,
        pageRatio,
      };
    };

    registerBeforeLangChange(captureAnchor);
    return () => registerBeforeLangChange(null);
  }, [hasEn, registerBeforeLangChange]);

  // 切换语言后，下一帧立即把视口对齐到另一语言对应的章节位置
  React.useLayoutEffect(() => {
    const anchor = pendingAnchorRef.current;
    if (!anchor) return;
    pendingAnchorRef.current = null;

    if (anchor.atTop) {
      window.dispatchEvent(new Event("scroll"));
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      const container = contentRef.current;
      const headings = container ? Array.from(container.querySelectorAll("h2")) : [];
      const triggerY = 140;

      if (anchor.headingIndex >= 0 && anchor.headingIndex < headings.length) {
        const curScroll = window.scrollY || document.documentElement.scrollTop;
        const targetEl = headings[anchor.headingIndex];
        const targetTop = targetEl.getBoundingClientRect().top + curScroll;
        const nextTop =
          anchor.headingIndex + 1 < headings.length
            ? headings[anchor.headingIndex + 1].getBoundingClientRect().top + curScroll
            : document.documentElement.scrollHeight;
        const targetSpan = Math.max(1, nextTop - targetTop);
        const destY = Math.max(
          0,
          targetTop + targetSpan * anchor.headingOffsetRatio - triggerY
        );
        window.scrollTo({ top: destY, behavior: "instant" as ScrollBehavior });
      } else {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        window.scrollTo({
          top: Math.round(maxScroll * anchor.pageRatio),
          behavior: "instant" as ScrollBehavior,
        });
      }
      // 同步刷新顶部阅读进度条与右侧目录激活项
      window.dispatchEvent(new Event("scroll"));
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeLang]);

  return (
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
            {activeLang === "en" ? "Back to all posts" : "返回全部文章"}
          </Link>
        </div>

        {/* 杂志风格 Hero 头部 */}
        <header className="mb-8 border-b border-border pb-8">
          {current.badge && (
            <div className="mb-4 inline-flex items-center rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold tracking-wide text-[var(--brand-ink)]">
              {current.badge}
            </div>
          )}

          <h1 className="mb-3 text-[28px] leading-[1.28] font-extrabold tracking-tight text-foreground sm:text-[36px]">
            {current.title}
          </h1>

          {current.subtitle && (
            <p className="mb-5 text-[15.5px] italic text-muted-foreground">
              {current.subtitle}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13.5px] text-muted-foreground">
            {current.author && (
              <span>
                {activeLang === "en" ? "Author: " : "作者："}
                <strong className="font-semibold text-foreground">
                  {current.author}
                </strong>
              </span>
            )}
            <span>{current.dateLabel}</span>
            <span>
              {current.wordCountLabel} · {current.readTimeLabel}
            </span>
            {current.sourceUrl && (
              <a
                href={current.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] underline decoration-dashed underline-offset-4 hover:opacity-80"
              >
                {activeLang === "en" ? "Original Source" : "查看原文"}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {current.tags && current.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {current.tags.map((tag) => {
                const slug = tagToSlug(tag);
                return (
                  <Link
                    key={slug}
                    href={`/tags/${encodeURIComponent(slug)}`}
                    className="inline-flex items-center rounded-md border border-border/80 bg-[var(--paper-subtle)]/70 px-2.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:border-[var(--brand)]/60 hover:bg-[var(--brand-soft)] hover:text-[var(--brand-ink)]"
                  >
                    #{tag}
                  </Link>
                );
              })}
            </div>
          )}
        </header>

        {/* 窄屏折叠目录 */}
        <MobileTableOfContents toc={current.toc} />

        {/* 正文内容（只挂载当前激活语言，避免双语标题 id 冲突且让 h2 滚动对齐 100% 精准） */}
        <div
          ref={contentRef}
          className="article-content"
          lang={activeLang === "en" ? "en" : "zh-CN"}
        >
          {current.content}
        </div>

        {/* 底部评论区 */}
        {children}
      </article>

      {/* 右侧固定目录导航栏（随中/英文版本自动切换对应目录） */}
      <aside className="hidden xl:block" aria-label="文章目录导航">
        <div className="sticky top-24 flex flex-col gap-4">
          <DashboardTableOfContents toc={current.toc} />
          <div className="flex justify-end">
            <GoToTop />
          </div>
        </div>
      </aside>
    </main>
  );
}
