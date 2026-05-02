export const dynamic = "force-dynamic";

import { Post } from "@/types/wordpress";
import { wpUrl } from "@/lib/wp";

type WPTermLike = { id: number };

const EDGE_FETCH_OPTIONS = {
  cache: "no-store" as const,
  next: { revalidate: 0 },
};

function toTimestamp(value?: string): number {
  if (!value) return 0;
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? 0 : ts;
}

function getWpApiBase(): string | null {
  return wpUrl("/wp-json/wp/v2");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const wpBase = getWpApiBase();

  if (q.length < 2 || !wpBase) {
    return Response.json({ posts: [] });
  }

  try {
    const encodedQ = encodeURIComponent(q);
    const [postsByTextRes, categoriesRes, tagsRes] = await Promise.all([
      fetch(`${wpBase}/posts?_embed&per_page=8&search=${encodedQ}&orderby=date&order=desc`, EDGE_FETCH_OPTIONS),
      fetch(`${wpBase}/categories?per_page=20&search=${encodedQ}`, EDGE_FETCH_OPTIONS),
      fetch(`${wpBase}/tags?per_page=20&search=${encodedQ}`, EDGE_FETCH_OPTIONS),
    ]);

    const postsByText = postsByTextRes.ok ? (((await postsByTextRes.json()) as Post[]) ?? []) : [];
    const categories = categoriesRes.ok ? (((await categoriesRes.json()) as WPTermLike[]) ?? []) : [];
    const tags = tagsRes.ok ? (((await tagsRes.json()) as WPTermLike[]) ?? []) : [];

    const categoryIds = categories.map((category) => category.id).filter(Boolean);
    const tagIds = tags.map((tag) => tag.id).filter(Boolean);

    const extraFetches: Array<Promise<Response>> = [];
    if (categoryIds.length) {
      extraFetches.push(
        fetch(
          `${wpBase}/posts?_embed&per_page=8&categories=${categoryIds.join(",")}&orderby=date&order=desc`,
          EDGE_FETCH_OPTIONS
        )
      );
    }
    if (tagIds.length) {
      extraFetches.push(
        fetch(`${wpBase}/posts?_embed&per_page=8&tags=${tagIds.join(",")}&orderby=date&order=desc`, EDGE_FETCH_OPTIONS)
      );
    }

    const extraResponses = await Promise.all(extraFetches);
    const extraPosts = (
      await Promise.all(
        extraResponses.map(async (response) => (response.ok ? (((await response.json()) as Post[]) ?? []) : []))
      )
    ).flat();

    const merged = [...postsByText, ...extraPosts];
    const uniqueById = new Map<number, Post>();
    merged.forEach((post) => uniqueById.set(post.id, post));
    const posts = Array.from(uniqueById.values())
      .sort((a, b) => {
        const aDate = toTimestamp(a.date) || toTimestamp(a.modified);
        const bDate = toTimestamp(b.date) || toTimestamp(b.modified);
        return bDate - aDate;
      })
      .slice(0, 12);

    return Response.json({ posts });
  } catch {
    return Response.json({ posts: [] }, { status: 200 });
  }
}
