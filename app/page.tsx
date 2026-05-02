export const dynamic = "force-dynamic";

import HomePageClient from "@/components/HomePageClient";
import { hasDisplayContent } from "@/lib/post-utils";
import { CATEGORY_SLUGS, getCategories, getPostsByCategoryId, getTours } from "@/lib/wordpress";

import { Metadata } from "next";

export const metadata: Metadata = {
  openGraph: {
    url: "/",
  },
};

export default async function HomePage() {
  const [categories, tours] = await Promise.all([
    getCategories(),
    getTours()
  ]);
  const categoriesBySlug = new Map(categories.map((category) => [category.slug, category]));

  const orderedCategories = CATEGORY_SLUGS.map(
    (slug) => categoriesBySlug.get(slug)
  ).filter((category): category is { id: number; slug: string; name: string } => Boolean(category));
  const categoryPostLists = await Promise.all(
    orderedCategories.map(async (category) => {
      const posts = await getPostsByCategoryId(category.id);
      return {
        category,
        posts: posts.filter((post) => hasDisplayContent(post, category.slug)),
      };
    })
  );

  const rows = categoryPostLists.filter((row) => row.posts.length > 0);
  const posts = Array.from(
    new Map(rows.flatMap((row) => row.posts).map((post) => [post.id, post])).values()
  ).sort((a, b) => Date.parse(b.date || b.modified || "") - Date.parse(a.date || a.modified || ""));

  if (!rows.length || !posts.length) {
    return (
      <main className="container">
        <div className="emptyState">
          <h1>Δεν βρέθηκαν άρθρα</h1>
          <p>Το WordPress επέστρεψε κενή λίστα άρθρων.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="container">
      <HomePageClient posts={posts} rows={rows} tours={tours} />
    </main>
  );
}
