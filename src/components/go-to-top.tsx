'use client'

import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * 回到顶部按钮：滚动超过 500px 后显示，适配暖纸浅色与深色模式
 */
export function GoToTop() {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 500)
    }

    toggleVisibility()
    window.addEventListener('scroll', toggleVisibility, { passive: true })
    return () => {
      window.removeEventListener('scroll', toggleVisibility)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  return (
    <button
      type="button"
      aria-label="回到顶部"
      onClick={scrollToTop}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/90 px-3.5 py-2 text-xs font-semibold text-muted-foreground shadow-xs backdrop-blur-xs transition-all duration-200 hover:border-[var(--brand)] hover:text-[var(--brand)] cursor-pointer',
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
      )}
    >
      <ArrowUp className="h-3.5 w-3.5" />
      回到顶部
    </button>
  )
}
