import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { ReadingPreferencesProvider } from "@/components/reading-preferences";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: {
    default: config.site.title,
    template: `%s | ${config.site.title}`,
  },
  description: config.site.description,
  keywords: config.site.keywords,
  metadataBase: config.seo.metadataBase,
  alternates: {
    canonical: "./",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  icons: [
    { rel: "icon", url: config.site.favicon.ico, type: "image/x-icon" },
    { rel: "icon", url: config.site.favicon.png, sizes: "48x48", type: "image/png" },
    { rel: "apple-touch-icon", url: config.site.favicon.appleTouchIcon, sizes: "180x180" },
  ],
  openGraph: {
    url: config.site.url,
    siteName: config.site.name,
    locale: config.seo.openGraph.locale,
    type: config.seo.openGraph.type,
    title: config.site.title,
    description: config.site.description,
    images: [
      {
        url: config.site.image,
        width: 1200,
        height: 630,
        alt: config.site.title,
      },
    ],
  },
  twitter: {
    site: config.seo.twitter.creator,
    creator: config.seo.twitter.creator,
    card: config.seo.twitter.card,
    title: config.site.title,
    description: config.site.description,
    images: [config.site.image],
  },
  manifest: config.site.manifest,
  appleWebApp: {
    title: config.site.title,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-w-md overflow-x-hidden">
        <ReadingPreferencesProvider>
          <Header />
          {children}
        </ReadingPreferencesProvider>
      </body>
    </html>
  );
}
