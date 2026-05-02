"use client";

import { getPodcastDuration, getPodcastSourceUrl, getThumbnailImage, toPlainText } from "@/lib/post-utils";
import { Post } from "@/types/wordpress";
import styles from "./PodcastRow.module.css";

interface PodcastRowProps {
  posts: Post[];
  onPlayPodcast: (post: Post) => void;
}

export default function PodcastRow({ posts, onPlayPodcast }: PodcastRowProps) {
  const podcastPosts = posts.filter((post) => Boolean(getPodcastSourceUrl(post)));

  if (!podcastPosts.length) {
    return null;
  }

  return (
    <section className={styles.rowSection}>
      <div className={styles.header}>
        <h2>Podcasts</h2>
      </div>

      <div className={styles.rowScroller}>
        {podcastPosts.map((post) => {
          const image = getThumbnailImage(post);
          const duration = getPodcastDuration(post);
          const title = toPlainText(post.title.rendered);

          return (
            <button
              key={post.id}
              type="button"
              className={styles.card}
              style={{ "--card-image": `url(${image})` } as React.CSSProperties}
              onClick={() => onPlayPodcast(post)}
              aria-label={`Αναπαραγωγή podcast ${title}`}
            >
              <div className={styles.imageWrap}>
                {image ? <img src={image} alt={title} className={styles.image} /> : null}
              </div>
              <div className={styles.meta}>
                <strong>{title}</strong>
                {duration ? <span>{duration}</span> : null}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
