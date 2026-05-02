"use client";

import { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Post, WPCategory } from "@/types/wordpress";
import GlassPostCard from "./GlassPostCard";
import Hero from "./Hero";
import ScrollReveal from "./ScrollReveal";
import styles from "./CategoryPageClient.module.css";

interface CategoryPageClientProps {
  category: WPCategory;
  posts: Post[];
  categories: WPCategory[];
}

export default function CategoryPageClient({
  category,
  posts,
  categories,
}: CategoryPageClientProps) {
  const router = useRouter();

  const navigateToPost = (post: Post) => {
    router.push(`/posts/${post.slug}`);
  };

  if (!posts.length) {
    return (
      <>
        <div className={styles.empty}>
          <p>Δεν βρέθηκαν ακόμα άρθρα για αυτή την κατηγορία.</p>
        </div>
      </>
    );
  }

  const heroPosts = posts.slice(0, 1);
  const gridPosts = posts.slice(1);
  const accentStyle =
    category.slug === "food"
      ? ({
        "--brand-accent": "#ff8a00",
        "--brand-accent-rgb": "255, 138, 0",
      } as CSSProperties)
      : undefined;

  return (
    <div style={accentStyle}>
      <Hero
        posts={heroPosts}
        onPlay={navigateToPost}
        categories={categories}
        forcedCategoryLabel={category.name}
        disableAutoplay
      />

      <section className={styles.grid}>
        {gridPosts.map((post, index) => (
          <ScrollReveal key={post.id} delay={index * 60}>
            <GlassPostCard
              post={post}
              categories={categories}
              onPlay={() => navigateToPost(post)}
              compact
            />
          </ScrollReveal>
        ))}
      </section>

    </div>
  );
}
