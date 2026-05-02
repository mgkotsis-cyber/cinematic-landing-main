import { Metadata } from "next";
import { notFound } from "next/navigation";
import PodcastArchiveClient from "@/components/PodcastArchiveClient";
import PodcastHero from "@/components/PodcastHero";
import { getCategoryBySlug, getPostsByCategoryId } from "@/lib/wordpress";
import { getFeaturedImage, getPodcastSourceUrl } from "@/lib/post-utils";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const podcastCategory = await getCategoryBySlug("podcasts");
  if (!podcastCategory) return { title: "Podcasts | Entertainer" };

  const posts = await getPostsByCategoryId(podcastCategory.id);
  const podcastPosts = posts.filter((post) => Boolean(getPodcastSourceUrl(post)));
  const heroImage = podcastPosts[0] ? getFeaturedImage(podcastPosts[0]) : null;
  const ogImages = heroImage ? [heroImage] : [];

  return {
    title: "Podcasts | Entertainer",
    description: "Ακούστε τα καλύτερα podcasts από το Entertainer.",
    openGraph: {
      type: "website",
      title: "Podcasts | Entertainer",
      description: "Ακούστε τα καλύτερα podcasts από το Entertainer.",
      url: "/podcasts",
      images: ogImages,
    },
    twitter: {
      card: heroImage ? "summary_large_image" : "summary",
      title: "Podcasts | Entertainer",
      images: heroImage ? [heroImage] : [],
    },
  };
}

export default async function PodcastsPage() {
  const podcastCategory = await getCategoryBySlug("podcasts");
  if (!podcastCategory) notFound();

  const posts = await getPostsByCategoryId(podcastCategory.id);
  const podcastPosts = posts.filter((post) => Boolean(getPodcastSourceUrl(post)));

  // Latest post goes to the hero, all posts go to the grid
  const latestPost = podcastPosts[0] ?? null;

  return (
    <main>
      {latestPost && <PodcastHero post={latestPost} />}
      <div className="container">
        <PodcastArchiveClient posts={podcastPosts} />
      </div>
    </main>
  );
}


