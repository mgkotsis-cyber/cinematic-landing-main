export const dynamic = "force-dynamic";

import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/wordpress";
import { getFeaturedImage, getPostYear, toPlainText } from "@/lib/post-utils";

interface PostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return {
      title: "Το άρθρο δεν βρέθηκε",
    };
  }

  const plainTitle = toPlainText(post.title.rendered);
  const plainExcerpt = toPlainText(post.excerpt?.rendered ?? "");
  const featuredImage = getFeaturedImage(post);
  const year = getPostYear(post);
  const fullTitle = year ? `${plainTitle} (${year})` : plainTitle;

  const ogImages = featuredImage ? [featuredImage] : [];

  return {
    title: fullTitle,
    description: plainExcerpt || undefined,
    openGraph: {
      type: "article",
      title: fullTitle,
      description: plainExcerpt || undefined,
      url: `/posts/${slug}`,
      images: ogImages,
    },
    twitter: {
      card: featuredImage ? "summary_large_image" : "summary",
      title: fullTitle,
      description: plainExcerpt || undefined,
      images: featuredImage ? [featuredImage] : [],
    },
  };
}

export default async function PostPage({ params }: PostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  // Use dynamic imports or just simple fetch
  // Wait, I need getPosts and getCategories from lib
  const { getCategories, getPosts } = await import("@/lib/wordpress");
  const categories = await getCategories();
  const availablePosts = await getPosts();

  const PostPageClient = (await import("@/components/PostPageClient")).default;

  return (
    <main>
      <PostPageClient
        post={post}
        categories={categories}
        availablePosts={availablePosts}
      />
    </main>
  );
}
