import { Post, WPCategory, Tour } from "@/types/wordpress";
import { wpUrl } from "@/lib/wp";

export function getWpBase(): string {
  return wpUrl("/wp-json/wp/v2");
}

export const CATEGORY_SLUGS = [
  "music",
  "cinema",
  "tv",
  "theater",
  "nightlife",
  "food",
  "games",
  "podcasts",
] as const;

function toTimestamp(value?: string): number {
  if (!value) return 0;
  const ts = Date.parse(value);
  return Number.isNaN(ts) ? 0 : ts;
}

function sortPostsByDateDesc(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => {
    const aDate = toTimestamp(a.date) || toTimestamp(a.modified);
    const bDate = toTimestamp(b.date) || toTimestamp(b.modified);
    return bDate - aDate;
  });
}

function mapWpPost(post: any): Post {
  if (!post) return post;
  
  const mappedPost = { ...post };

  const rawAvailableDates = post.meta?.eventAvailableDates;
  const availableDates = rawAvailableDates
    ? rawAvailableDates.split(",").map((d: string) => d.trim()).filter(Boolean)
    : undefined;

  mappedPost.event = {
    startDate: post.meta?.eventStartDate || post.meta?.event_start_date || "",
    endDate: post.meta?.eventEndDate || post.meta?.event_end_date || "",
    location: post.meta?.eventLocation || post.meta?.event_location || "",
    status: post.meta?.eventStatus || post.meta?.event_status || "",
    availableDates,
    heroVideoDesktop: post.meta?.eventHeroVideoDesktop || "",
    heroVideoMobile: post.meta?.eventHeroVideoMobile || "",
    heroImageDesktop: post.meta?.eventHeroImageDesktop || "",
    heroImageMobile: post.meta?.eventHeroImageMobile || "",
    thumbnailImage: post.meta?.eventThumbnailImage || "",
  };

  mappedPost.tickets = {
    url: post.meta?.ticketUrl || post.meta?.ticketPurchaseUrl || post.meta?.ticket_purchase_url || "",
    label: post.meta?.ticketLabel || post.meta?.ticketButtonLabel || post.meta?.ticket_button_label || "",
    active: post.meta?.ticketActive !== undefined ? post.meta?.ticketActive : post.meta?.ticket_active !== undefined ? post.meta?.ticket_active : undefined,
  };

  return mappedPost as Post;
}

export async function getPosts(): Promise<Post[]> {
  const url = wpUrl("/wp-json/wp/v2/posts?_embed&per_page=100&orderby=date&order=desc");
  const res = await fetch(url, {
    cache: "no-store",
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch posts (${res.status})`);
  }

  const posts = (await res.json()) as any[];
  return sortPostsByDateDesc(posts.map(mapWpPost));
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const url = wpUrl(`/wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_embed`);
  const res = await fetch(url, {
    cache: "no-store",
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch post (${res.status})`);
  }

  const posts = (await res.json()) as any[];
  return posts[0] ? mapWpPost(posts[0]) : null;
}

export async function getCategories(): Promise<WPCategory[]> {
  const url = wpUrl("/wp-json/wp/v2/categories?per_page=100");
  const res = await fetch(url, {
    cache: "no-store",
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch categories (${res.status})`);
  }

  const categories = (await res.json()) as WPCategory[];
  return categories.filter((category) =>
    CATEGORY_SLUGS.includes(category.slug as (typeof CATEGORY_SLUGS)[number])
  );
}

export async function getCategoryBySlug(slug: string): Promise<WPCategory | null> {
  const url = wpUrl(`/wp-json/wp/v2/categories?slug=${encodeURIComponent(slug)}`);
  const res = await fetch(url, {
    cache: "no-store",
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch category (${res.status})`);
  }

  const categories = (await res.json()) as WPCategory[];
  return categories[0] ?? null;
}

export async function getPostsByCategoryId(categoryId: number): Promise<Post[]> {
  const url = wpUrl(`/wp-json/wp/v2/posts?categories=${categoryId}&_embed&per_page=100&orderby=date&order=desc`);
  const res = await fetch(url, {
    cache: "no-store",
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch category posts (${res.status})`);
  }

  const posts = (await res.json()) as any[];
  return sortPostsByDateDesc(posts.map(mapWpPost));
}

/* ══════════ TOURS (CPT) ══════════ */

export async function getTours(): Promise<Tour[]> {
  const url = wpUrl("/wp-json/wp/v2/tour?_embed&per_page=100&orderby=date&order=desc");
  const res = await fetch(url, { cache: "no-store", next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Failed to fetch tours (${res.status})`);
  return (await res.json()) as Tour[];
}

export async function getTourBySlug(slug: string): Promise<Tour | null> {
  const url = wpUrl(`/wp-json/wp/v2/tour?slug=${encodeURIComponent(slug)}&_embed`);
  const res = await fetch(url, { cache: "no-store", next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Failed to fetch tour (${res.status})`);
  const tours = (await res.json()) as Tour[];
  return tours[0] ?? null;
}
