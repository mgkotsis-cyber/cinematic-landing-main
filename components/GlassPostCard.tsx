"use client";

import { Post, WPCategory } from "@/types/wordpress";
import { getThumbnailImage, getVideoUrl, toPlainText } from "@/lib/post-utils";
import styles from "./GlassPostCard.module.css";

interface GlassPostCardProps {
  post: Post;
  categories: WPCategory[];
  onPlay: () => void;
  compact?: boolean;
}

export default function GlassPostCard({
  post,
  categories,
  onPlay,
  compact = false,
}: GlassPostCardProps) {
  const image = getThumbnailImage(post);
  const videoUrl = getVideoUrl(post);
  const category = categories.find((item) => post.categories.includes(item.id));
  const categorySlug = category?.slug ?? "default";
  const title = toPlainText(post.title.rendered);

  return (
    <article
      className={styles.card}
      data-accent={categorySlug}
      data-compact={compact ? "true" : "false"}
      style={{ "--card-image": `url(${image})` } as React.CSSProperties}
      onClick={onPlay}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPlay();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Αναπαραγωγή ${title}`}
    >
      <div className={styles.imageWrap}>
        {videoUrl ? (
          <video
            className={styles.image}
            src={videoUrl}
            autoPlay
            muted
            loop
            playsInline
            disablePictureInPicture
            poster={image}
          />
        ) : image ? (
          <img className={styles.image} src={image} alt={title} />
        ) : (
          <div className={styles.placeholder} />
        )}
      </div>
    </article>
  );
}
