export const config = {
  site: {
    title: "Ryan's Blog",
    name: "Ryan's Blog",
    description: "Ryan's Blog",
    keywords: ["Ryan's Blog", "AI", "Full Stack Developer"],
    url: "https://blog.zhangran.win",
    baseUrl: "https://blog.zhangran.win",
    image: "https://blog.zhangran.win/og-image.png",
    favicon: {
      ico: "/favicon.ico",
      png: "/favicon.png",
      appleTouchIcon: "/favicon.png",
    },
    manifest: "/site.webmanifest",
    rss: {
      title: "Ryan's Blog",
      description: "Thoughts on Full-stack development, AI",
      feedLinks: {
        rss2: "/rss.xml",
        json: "/feed.json",
        atom: "/atom.xml",
      },
    },
  },
  author: {
    name: "Ryan Zhang",
    email: "hellozhangran@gmail.com",
    bio: "人生所有的机遇，都在你全力以赴的路上。",
  },
  social: {
    x: "https://x.com/hellozhangran",
    github: "https://github.com/hellozhangran",
    // xiaohongshu: "https://www.xiaohongshu.com/user/profile/hellozhangran",
  },
  giscus: {
    repo: "guangzhengli/hugo-ladder-exampleSite",
    repoId: "R_kgDOHyVOjg",
    categoryId: "DIC_kwDOHyVOjs4CQsH7",
  },
  navigation: {
    main: [
      { 
        title: "文章", 
        href: "/blog",
      },
      { 
        title: "关于", 
        href: "/about",
      },
    ],
  },
  seo: {
    metadataBase: new URL("https://blog.zhangran.win"),
    alternates: {
      canonical: './',
    },
    openGraph: {
      type: "website" as const,
      locale: "zh_CN",
    },
    twitter: {
      card: "summary_large_image" as const,
      creator: "@hellozhangran",
    },
  },
};
