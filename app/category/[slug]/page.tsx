import { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryPageClient from "@/components/CategoryPageClient";
import { getFeaturedImage, hasDisplayContent } from "@/lib/post-utils";
import { getCategories, getCategoryBySlug, getPostsByCategoryId } from "@/lib/wordpress";

export const dynamic = "force-dynamic";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) return { title: "Κατηγορία" };

  const rawPosts = await getPostsByCategoryId(category.id);
  const posts = rawPosts.filter((post) => hasDisplayContent(post, category.slug));
  const heroImage = posts[0] ? getFeaturedImage(posts[0]) : null;
  const ogImages = heroImage ? [heroImage] : [];

  return {
    title: `${category.name} | Entertainer`,
    description: `Ανακαλύψτε τα καλύτερα ${category.name} άρθρα και περιεχόμενο στο Entertainer.`,
    openGraph: {
      type: "website",
      title: `${category.name} | Entertainer`,
      description: `Ανακαλύψτε τα καλύτερα ${category.name} άρθρα και περιεχόμενο στο Entertainer.`,
      url: `/category/${slug}`,
      images: ogImages,
    },
    twitter: {
      card: heroImage ? "summary_large_image" : "summary",
      title: `${category.name} | Entertainer`,
      images: heroImage ? [heroImage] : [],
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const [rawPosts, categories] = await Promise.all([
    getPostsByCategoryId(category.id),
    getCategories(),
  ]);
  const posts = rawPosts.filter((post) => hasDisplayContent(post, category.slug));

  return (
    <main className="container">
      <CategoryPageClient category={category} posts={posts} categories={categories} />
    </main>
  );
}
