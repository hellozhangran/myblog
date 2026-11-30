"use client";

import * as React from "react";
import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ChecklistItem {
  id: string;
  label?: string;
  text: string;
}

interface InteractiveChecklistProps {
  storageKey: string;
  items: ChecklistItem[];
  showProgressBar?: boolean;
}

/**
 * 可交互文章打卡清单组件：点击整行即可勾选完成，状态自动持久化到 localStorage
 */
export function InteractiveChecklist({
  storageKey,
  items,
  showProgressBar = true,
}: InteractiveChecklistProps) {
  const [checkedMap, setCheckedMap] = React.useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setCheckedMap(JSON.parse(raw));
      }
    } catch {
      // 忽略存储读取异常
    }
  }, [storageKey]);

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // 忽略写入异常
      }
      return next;
    });
  };

  const resetAll = () => {
    setCheckedMap({});
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // 忽略清除异常
    }
  };

  const doneCount = hydrated
    ? items.filter((item) => Boolean(checkedMap[item.id])).length
    : 0;

  return (
    <div className="my-4 space-y-2.5">
      {showProgressBar && (
        <div className="flex items-center justify-between rounded-lg bg-[var(--paper-subtle)] px-3.5 py-2 text-xs text-muted-foreground">
          <span>
            点击条目直接打勾（自动保存进度）· 已完成{" "}
            <strong className="text-foreground">{doneCount}</strong> /{" "}
            <strong className="text-foreground">{items.length}</strong>
          </span>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              重置
            </button>
          )}
        </div>
      )}

      <ul className="m-0 grid list-none gap-2.5 p-0">
        {items.map((item) => {
          const checked = hydrated && Boolean(checkedMap[item.id]);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border border-border bg-background px-4 py-3 text-left transition-colors hover:border-[var(--brand)] cursor-pointer",
                  checked && "opacity-65"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                    checked
                      ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                      : "border-input bg-card"
                  )}
                >
                  {checked && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span
                  className={cn(
                    "text-[15px] leading-[1.75] text-[var(--ink-body)]",
                    checked && "line-through"
                  )}
                >
                  {item.label && (
                    <span className="mr-1.5 text-xs font-bold text-[var(--brand)]">
                      {item.label}
                    </span>
                  )}
                  {item.text}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
