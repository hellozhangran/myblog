"use client";

import * as React from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  useReadingPreferences,
  type FontSizeTier,
} from "@/components/reading-preferences";
import { cn } from "@/lib/utils";

const FONT_LABELS: Record<FontSizeTier, string> = {
  normal: "标准字号",
  large: "偏大字号",
  xlarge: "超大字号",
};

const FONT_BADGE: Record<FontSizeTier, string> = {
  normal: "",
  large: "+",
  xlarge: "++",
};

/**
 * 顶栏右侧阅读工具三件套：中/EN 切换、Aa 字号三档调节、深浅色切换
 */
export function HeaderControls() {
  const { lang, toggleLang, hasEnVersion, fontSize, cycleFontSize } =
    useReadingPreferences();

  return (
    <div className="flex items-center gap-1.5">
      {/* 中 / EN 切换按钮（当前文章有英文原版时可点击瞬切，否则柔和置灰提示） */}
      <button
        type="button"
        onClick={toggleLang}
        disabled={!hasEnVersion}
        aria-label={
          hasEnVersion
            ? lang === "en"
              ? "切换到中文精译版"
              : "切换到英文原版"
            : "当前页面暂无英文版"
        }
        title={
          hasEnVersion
            ? lang === "en"
              ? "当前：英文原版（点击切回中文）"
              : "当前：中文精译（点击查看英文原版）"
            : "当前页面暂无英文版"
        }
        className={cn(
          "inline-flex h-8 min-w-[44px] items-center justify-center rounded-lg border px-2 text-xs font-bold tracking-tight transition-colors",
          hasEnVersion
            ? lang === "en"
              ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-ink)] cursor-pointer"
              : "border-border bg-card/80 text-muted-foreground hover:border-[var(--brand)] hover:text-[var(--brand)] cursor-pointer"
            : "border-border/60 bg-card/40 text-muted-foreground/45 cursor-not-allowed"
        )}
      >
        <span className={cn(lang === "zh" && hasEnVersion && "text-foreground")}>
          中
        </span>
        <span className="mx-0.5 opacity-45">/</span>
        <span className={cn(lang === "en" && hasEnVersion && "text-[var(--brand-ink)]")}>
          EN
        </span>
      </button>

      {/* 字体大小调节（标准 → 偏大 → 超大 循环） */}
      <button
        type="button"
        onClick={cycleFontSize}
        aria-label={`调整字体大小（当前：${FONT_LABELS[fontSize]}）`}
        title={`字体大小：${FONT_LABELS[fontSize]}（点击切换）`}
        className={cn(
          "inline-flex h-8 min-w-[36px] items-center justify-center rounded-lg border px-2 text-xs font-bold transition-colors cursor-pointer",
          fontSize !== "normal"
            ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-ink)]"
            : "border-border bg-card/80 text-muted-foreground hover:border-[var(--brand)] hover:text-[var(--brand)]"
        )}
      >
        <span>Aa</span>
        {FONT_BADGE[fontSize] && (
          <span className="ml-0.5 text-[10px] leading-none">
            {FONT_BADGE[fontSize]}
          </span>
        )}
      </button>

      {/* 深浅色模式切换 */}
      <ThemeToggle />
    </div>
  );
}
