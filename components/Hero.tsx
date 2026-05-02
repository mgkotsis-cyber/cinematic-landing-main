"use client";

import { useEffect, useMemo, useState } from "react";
import { Post, WPCategory } from "@/types/wordpress";
import { getFeaturedImage, toPlainText, getTicketCta } from "@/lib/post-utils";
import styles from "./Hero.module.css";
import Link from "next/link";

const AUTOPLAY_MS = 8000;

interface HeroProps {
  posts: Post[];
  onPlay?: (post: Post) => void;
  categories?: WPCategory[];
  forcedCategoryLabel?: string;
  disableAutoplay?: boolean;
  variant?: "home" | "tickets";
}

export default function Hero({
  posts,
  onPlay,
  categories = [],
  forcedCategoryLabel,
  disableAutoplay = false,
  variant = "home",
}: HeroProps) {
  const items = useMemo(() => disableAutoplay ? posts.slice(0, 1) : posts.slice(0, 4), [posts, disableAutoplay]);
  const [index, setIndex] = useState(0);
  const [inWatchlist, setInWatchlist] = useState(false);

  useEffect(() => {
    if (index > items.length - 1) setIndex(0);
  }, [items.length, index]);

  useEffect(() => {
    if (items.length < 2 || disableAutoplay) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [items.length, disableAutoplay]);

  const post = items[index] ?? items[0];
  if (!post) return null;
  const prioritizeImage = index === 0;

  const strictFeatured =
    post._embedded?.["wp:featuredmedia"]?.[0]?.source_url ??
    post._embedded?.["wp:featuredmedia"]?.[0]?.media_details?.sizes?.full?.source_url ??
    "";
  const featuredMedia = post._embedded?.["wp:featuredmedia"]?.[0] as
    | { id?: number; date?: string }
    | undefined;
  const image = strictFeatured || getFeaturedImage(post);
  const imageVersion = encodeURIComponent(
    [post.modified || post.date || String(post.id), featuredMedia?.id ?? "", featuredMedia?.date ?? ""].join("-")
  );
  const heroImage = image
    ? `${image}${image.includes("?") ? "&" : "?"}v=${imageVersion}`
    : "";
  const categoryData = categories.find((category) => post.categories.includes(category.id));
  const categoryLabelRaw = forcedCategoryLabel || categoryData?.name || "Προτεινόμενο";
  const categoryLabel = categoryLabelRaw.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const categorySlug = categoryData?.slug || "default";

  return (
    <div className={styles.heroWrapper} data-accent={categorySlug}>
      <section className={styles.hero}>
        <div key={post.id} className={styles.background}>
          {image ? (
            <img
              className={styles.backgroundImage}
              src={heroImage}
              alt={toPlainText(post.title.rendered)}
              fetchPriority={prioritizeImage ? "high" : "auto"}
              loading={prioritizeImage ? "eager" : "lazy"}
              decoding="async"
              sizes="100vw"
            />
          ) : null}
        </div>
        <div className={styles.contentWrap}>
          <div key={post.id} className={styles.content}>
            <span className={styles.yearBadge}>{categoryLabel}</span>
            <h1 className={styles.title}>{toPlainText(post.title.rendered)}</h1>
            
            {variant === "tickets" && post.event?.startDate ? (
              <div className={styles.infoRow} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'rgba(255,255,255,0.9)', fontSize: '1.1rem', fontWeight: 800, marginTop: '0.2rem', marginBottom: '0.6rem' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                {new Intl.DateTimeFormat("el-GR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(post.event.startDate)).replace(/\./g, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()}
              </div>
            ) : null}

            <p className={styles.excerpt}>{toPlainText(post.excerpt.rendered)}</p>
            
            <div className={styles.actions}>
              {variant === "tickets" ? (
                <>
                  {getTicketCta(post) && (
                    <a href={getTicketCta(post)!.url} target="_blank" rel="noopener noreferrer" className={`${styles.ticketHeroBtn} ${styles.greenBtn}`}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                        <path d="M13 5v2" />
                        <path d="M13 17v2" />
                        <path d="M13 11v2" />
                      </svg>
                      {getTicketCta(post)!.label || "Εισιτήρια"}
                    </a>
                  )}
                  <Link href={`/posts/${post.slug}`} className={styles.textLinkBtn}>
                    Λεπτομέρειες
                  </Link>
                </>
              ) : (
                <>
                  <button className={styles.playButton} onClick={() => onPlay?.(post)}>
                    <svg className={styles.playIcon} viewBox="0 0 24 24" fill="currentColor" width="14" height="14" aria-hidden="true">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    Αναπαραγωγή
                  </button>
                  <button
                    className={`${styles.watchlistBtn} ${inWatchlist ? styles.watchlistActive : ""}`}
                    onClick={() => setInWatchlist((v) => !v)}
                    aria-label={inWatchlist ? "Αφαίρεση από λίστα" : "Προσθήκη στη λίστα"}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16" aria-hidden="true">
                      <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {!disableAutoplay && items.length > 1 && (
        <div className={styles.heroControls}>
          {items.map((_, i) => (
            <button
              key={i}
              className={`${styles.dotIndicator} ${i === index ? styles.activeDot : ""}`}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
