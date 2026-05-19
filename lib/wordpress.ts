export interface WPPost {
  id: number;
  slug: string;
  link: string;
  title: { rendered: string };
  content: { rendered: string };
}

export function getWordPressUrl(): string {
  const url = process.env.WORDPRESS_URL;
  if (!url) throw new Error("WORDPRESS_URL が設定されていません");
  return url.replace(/\/$/, "");
}

export async function fetchAllPosts(baseUrl: string): Promise<WPPost[]> {
  const posts: WPPost[] = [];
  let page = 1;

  while (true) {
    const res = await fetch(
      `${baseUrl}/wp-json/wp/v2/posts?per_page=100&page=${page}&status=publish&_fields=id,slug,link,title,content`,
      { next: { revalidate: 3600 } }
    );

    if (!res.ok) break;

    const batch: WPPost[] = await res.json();
    if (batch.length === 0) break;

    posts.push(...batch);

    const totalPages = Number(res.headers.get("X-WP-TotalPages") ?? 1);
    if (page >= totalPages) break;
    page++;
  }

  return posts;
}

export function extractInternalLinks(
  html: string,
  baseUrl: string
): string[] {
  const pattern = new RegExp(
    `href=["'](${escapeRegex(baseUrl)}/[^"'\\s]*)["']`,
    "gi"
  );
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(html)) !== null) {
    try {
      const url = new URL(m[1]);
      matches.push(url.pathname);
    } catch {
      // ignore malformed URLs
    }
  }
  return [...new Set(matches)];
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
