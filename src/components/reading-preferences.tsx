"use client";

import * as React from "react";

export type ArticleLang = "zh" | "en";
export type FontSizeTier = "normal" | "large" | "xlarge";

const STORAGE_LANG = "myblog-lang";
const STORAGE_FONT = "myblog-font-size";
const FONT_ORDER: FontSizeTier[] = ["normal", "large", "xlarge"];

interface ReadingPreferencesContextValue {
  lang: ArticleLang;
  setLang: (next: ArticleLang) => void;
  toggleLang: () => void;
  hasEnVersion: boolean;
  setHasEnVersion: (available: boolean) => void;
  fontSize: FontSizeTier;
  cycleFontSize: () => void;
  registerBeforeLangChange: (fn: (() => void) | null) => void;
}

const ReadingPreferencesContext =
  React.createContext<ReadingPreferencesContextValue | null>(null);

/**
 * 全站阅读偏好 Provider：统一管理中/英切换、文章英文版可用状态以及三档字号
 */
export function ReadingPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = React.useState<ArticleLang>("zh");
  const [hasEnVersion, setHasEnVersion] = React.useState(false);
  const [fontSize, setFontSize] = React.useState<FontSizeTier>("normal");
  const beforeLangChangeRef = React.useRef<(() => void) | null>(null);

  // 初始化时恢复字号与语言偏好（URL 参数 ?lang=en 优先级高于本地缓存）
  React.useEffect(() => {
    try {
      const savedFont = localStorage.getItem(STORAGE_FONT) as FontSizeTier | null;
      if (savedFont && FONT_ORDER.includes(savedFont)) {
        setFontSize(savedFont);
        if (savedFont === "normal") {
          document.documentElement.removeAttribute("data-font-size");
        } else {
          document.documentElement.setAttribute("data-font-size", savedFont);
        }
      }

      const params = new URLSearchParams(window.location.search);
      const urlLang = params.get("lang");
      if (urlLang === "en" || urlLang === "zh") {
        setLangState(urlLang);
        localStorage.setItem(STORAGE_LANG, urlLang);
      } else {
        const savedLang = localStorage.getItem(STORAGE_LANG);
        if (savedLang === "en" || savedLang === "zh") {
          setLangState(savedLang);
        }
      }
    } catch {
      // 忽略无痕模式下存储限制
    }
  }, []);

  const setLang = React.useCallback((next: ArticleLang) => {
    // 切换前通知当前文章捕获滚动锚点，保证切语言后精准留在同一章节
    beforeLangChangeRef.current?.();
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_LANG, next);
      const url = new URL(window.location.href);
      if (next === "en") {
        url.searchParams.set("lang", "en");
      } else {
        url.searchParams.delete("lang");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // 忽略浏览器历史 API 限制
    }
  }, []);

  const toggleLang = React.useCallback(() => {
    setLang(lang === "zh" ? "en" : "zh");
  }, [lang, setLang]);

  const cycleFontSize = React.useCallback(() => {
    setFontSize((prev) => {
      const next = FONT_ORDER[(FONT_ORDER.indexOf(prev) + 1) % FONT_ORDER.length];
      if (next === "normal") {
        document.documentElement.removeAttribute("data-font-size");
      } else {
        document.documentElement.setAttribute("data-font-size", next);
      }
      try {
        localStorage.setItem(STORAGE_FONT, next);
      } catch {
        // 忽略存储限制
      }
      return next;
    });
  }, []);

  const registerBeforeLangChange = React.useCallback(
    (fn: (() => void) | null) => {
      beforeLangChangeRef.current = fn;
    },
    []
  );

  const value = React.useMemo(
    () => ({
      lang,
      setLang,
      toggleLang,
      hasEnVersion,
      setHasEnVersion,
      fontSize,
      cycleFontSize,
      registerBeforeLangChange,
    }),
    [lang, setLang, toggleLang, hasEnVersion, fontSize, cycleFontSize, registerBeforeLangChange]
  );

  return (
    <ReadingPreferencesContext.Provider value={value}>
      {children}
    </ReadingPreferencesContext.Provider>
  );
}

/**
 * 读取全站阅读偏好状态的 Hook
 */
export function useReadingPreferences() {
  const ctx = React.useContext(ReadingPreferencesContext);
  if (!ctx) {
    throw new Error("useReadingPreferences must be used within ReadingPreferencesProvider");
  }
  return ctx;
}
