import { NextResponse } from "next/server";
import {
  fetchAllPosts,
  extractInternalLinks,
  getWordPressUrl,
} from "@/lib/wordpress";

export async function GET() {
  try {
    const baseUrl = getWordPressUrl();
    const posts = await fetchAllPosts(baseUrl);

    const slugToId = new Map<string, number>();
    const pathToId = new Map<string, number>();

    for (const post of posts) {
      slugToId.set(post.slug, post.id);
      try {
        const pathname = new URL(post.link).pathname;
        pathToId.set(pathname, post.id);
      } catch {
        // ignore
      }
    }

    const nodes = posts.map((p) => ({
      id: p.id,
      title: p.title.rendered,
      slug: p.slug,
      link: p.link,
    }));

    const edgeSet = new Set<string>();
    const edges: { source: number; target: number }[] = [];

    for (const post of posts) {
      const linkedPaths = extractInternalLinks(post.content.rendered, baseUrl);
      for (const path of linkedPaths) {
        const targetId = pathToId.get(path);
        if (targetId && targetId !== post.id) {
          const key = `${post.id}-${targetId}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push({ source: post.id, target: targetId });
          }
        }
      }
    }

    return NextResponse.json({ nodes, edges });
  } catch (err) {
    const message = err instanceof Error ? err.message : "不明なエラー";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
