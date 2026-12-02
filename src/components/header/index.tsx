"use client";

import Link from "next/link";
import { NavDesktopMenu } from "./nav-desktop-menu";
import { NavMobileMenu } from "./nav-mobile-menu";
import GithubIcon from "@/components/icons/github";
import XiaohongshuIcon from "@/components/icons/xiaohongshu";
import XIcon from "@/components/icons/x";
import { HeaderControls } from "@/components/header-controls";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { config } from "@/lib/config";
import Image from "next/image";

/**
 * 全站顶部导航栏：使用纯 CSS 宽度过渡替代 framer-motion，加载压缩后的 96px logo 减小首屏开销
 */
export function Header() {
  const pathname = usePathname();
  const isBlogPage = pathname.includes("/blog/");

  const socialLinks = [
    { title: "X", key: "x", icon: <XIcon /> },
    { title: "Github", key: "github", icon: <GithubIcon /> },
    { title: "Xiaohongshu", key: "xiaohongshu", icon: <XiaohongshuIcon /> },
  ]
    .map(item => ({
      title: item.title,
      href: config.social && config.social[item.key as keyof typeof config.social],
      icon: item.icon
    }))
    .filter(link => !!link.href);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div
        className={cn(
          "container mx-auto flex h-16 items-center justify-between px-4 transition-[max-width] duration-300 ease-in-out md:px-6",
          isBlogPage ? "max-w-5xl xl:max-w-[74rem]" : "max-w-[52rem]"
        )}
      >
        {/* Mobile navigation */}
        <NavMobileMenu />

        {/* Logo */}
        <Link href="/" title="Home" className="flex items-center gap-3 md:order-first">
          <Image
            src="/logo.png"
            alt="Logo"
            width={36}
            height={36}
            priority
            className="h-9 w-9 rounded-lg"
          />
          <span className="hidden text-[15px] font-bold tracking-tight text-foreground sm:inline">
            {config.site.title}
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden md:block">
          <NavDesktopMenu />
        </div>

        {/* Right side buttons */}
        <div className="flex items-center space-x-3 md:space-x-4">
          {socialLinks.map((link) => (
            <Link
              key={link.title}
              href={link.href}
              title={link.title}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.icon}
            </Link>
          ))}
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          <HeaderControls />
        </div>
      </div>
    </header>
  );
}
