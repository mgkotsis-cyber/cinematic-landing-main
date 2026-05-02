"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Post, WPTerm } from "@/types/wordpress";
import {
  formatGreekDate,
  getEmbeddedTerms,
  getPodcastDuration,
  getThumbnailImage,
  toPlainText,
} from "@/lib/post-utils";
import styles from "./PodcastArchiveClient.module.css";

interface PodcastArchiveClientProps {
  posts: Post[];
}

function getPrimaryCategory(terms: WPTerm[]): string {
  return terms.find((term) => term.taxonomy === "category" && term.slug !== "podcasts")?.name ?? "Podcast";
}

export default function PodcastArchiveClient({ posts }: PodcastArchiveClientProps) {
  const router = useRouter();
  const [pendingNavId, setPendingNavId] = useState<number | null>(null);

  const handleNavigate = (post: Post) => {
    setPendingNavId(post.id);
    router.push(`/posts/${post.slug}`);
  };

  const handleInlinePlay = (e: React.MouseEvent, post: Post) => {
    e.stopPropagation();
    handleNavigate(post);
  };

  return (
    <>
      <section className={styles.shell}>

        {posts.length ? (
          <div className={styles.grid}>
            {posts.map((post, index) => {
              const terms = getEmbeddedTerms(post);
              const duration = getPodcastDuration(post);
              const thumbnail = getThumbnailImage(post);
              const isActive = pendingNavId === post.id;

              return (
                <article
                  key={post.id}
                  className={`${styles.card} ${isActive ? styles.cardActive : ""}`}
                  style={{ animationDelay: `${index * 48}ms` }}
                  onClick={() => handleNavigate(post)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      handleNavigate(post);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Άνοιγμα podcast ${toPlainText(post.title.rendered)}`}
                >
                  <div className={styles.cardMedia}>
                    {thumbnail ? (
                      <img src={thumbnail} alt={toPlainText(post.title.rendered)} />
                    ) : (
                      <div className={styles.cardFallback}>
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M12 3v9.27a3.5 3.5 0 1 0 2 3.16V7h3V3h-5Z" fill="currentColor" opacity="0.4" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className={styles.cardBody}>
                    <span className={styles.cardCategory}>{getPrimaryCategory(terms)}</span>
                    <strong>{toPlainText(post.title.rendered)}</strong>
                    <div className={styles.metaRow}>
                      {post.date ? <span>{formatGreekDate(post.date)}</span> : null}
                      {duration ? (
                        <span className={styles.duration}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ marginRight: '0.2rem' }}>
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
                            <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                          {duration}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <strong>Δεν βρέθηκαν podcasts.</strong>
            <p>Δεν υπάρχουν διαθέσιμα podcasts αυτή τη στιγμή.</p>
          </div>
        )}
      </section>
    </>
  );
}
