"use client";

import { useRouter } from "next/navigation";
import Hero from "@/components/Hero";
import { Post } from "@/types/wordpress";

interface PodcastHeroProps {
    post: Post;
}

export default function PodcastHero({ post }: PodcastHeroProps) {
    const router = useRouter();

    return (
        <Hero
            posts={[post]}
            onPlay={(p) => router.push(`/posts/${p.slug}`)}
            forcedCategoryLabel="Podcast"
            disableAutoplay
        />
    );
}
