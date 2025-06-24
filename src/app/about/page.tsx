import { allAbouts } from "content-collections";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote-client/rsc";
import { components } from "@/components/mdx-components";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import "katex/dist/katex.min.css";
import "highlight.js/styles/github-dark.min.css";

const options = {
  mdxOptions: {
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [rehypeKatex, rehypeHighlight, rehypeSlug],
  },
};

export default async function AboutPage() {
  // 只取 about 下的第一个 md 文件
  const about = allAbouts?.[0];
  if (!about) notFound();

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold mb-4">{about.title}</h1>
      <MDXRemote source={about.content} components={components} options={options} />
    </main>
  );
}
