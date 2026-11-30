"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";

const THEME_STORAGE_KEY = "myblog-theme";

/**
 * 全站浅色（暖纸米色）/ 深色（护眼炭黑）切换按钮，自动持久化到 localStorage
 */
export function ThemeToggle() {
  const [dark, setDark] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      const isDark = saved === "dark";
      setDark(isDark);
      document.documentElement.classList.toggle("dark", isDark);
    } catch {
      // 忽略无痕模式下 localStorage 限制
    }
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? "dark" : "light");
    } catch {
      // 忽略存储失败
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "切换到浅色米纸模式" : "切换到深色护眼模式"}
      title={dark ? "切换到浅色米纸模式" : "切换到深色护眼模式"}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card/80 text-muted-foreground transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)] cursor-pointer"
    >
      {mounted && dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
