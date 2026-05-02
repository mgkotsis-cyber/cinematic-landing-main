"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Post } from "@/types/wordpress";
import {
  getFeaturedImage,
  getSponsorBanner,
  getTicketCta,
  getVideoUrl,
  toPlainText,
} from "@/lib/post-utils";
import styles from "./SearchSpotlightModal.module.css";

type WPTerm = {
  id: number;
  name: string;
  slug?: string;
  taxonomy?: string;
};

interface SearchSpotlightModalProps {
  open: boolean;
  post: Post | null;
  relatedPosts: Post[];
  onClose: () => void;
  onSelectRelated: (post: Post) => void;
}

function getYouTubeEmbed(videoUrl: string): string | null {
  try {
    const parsed = new URL(videoUrl);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const shortsIndex = parts.indexOf("shorts");
      if (shortsIndex >= 0 && parts[shortsIndex + 1]) {
        return `https://www.youtube.com/embed/${parts[shortsIndex + 1]}`;
      }
      const embedIndex = parts.indexOf("embed");
      if (embedIndex >= 0 && parts[embedIndex + 1]) {
        return `https://www.youtube.com/embed/${parts[embedIndex + 1]}`;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function getEmbeddedTerms(post: Post): WPTerm[] {
  const terms = (post as Post & { _embedded?: { "wp:term"?: WPTerm[][] } })._embedded?.["wp:term"] ?? [];
  return terms.flat();
}

export default function SearchSpotlightModal({
  open,
  post,
  relatedPosts,
  onClose,
  onSelectRelated,
}: SearchSpotlightModalProps) {
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    relatedPosts.slice(0, 3).forEach((item) => {
      router.prefetch(`/posts/${item.slug}`);
    });
  }, [open, relatedPosts, router]);

  if (!open || !post) return null;

  const videoUrl = getVideoUrl(post);
  const youtubeEmbed = videoUrl ? getYouTubeEmbed(videoUrl) : null;
  const featuredImage = getFeaturedImage(post);
  const terms = getEmbeddedTerms(post);
  const categories = terms.filter((term) => term.taxonomy === "category");
  const tags = terms.filter((term) => term.taxonomy === "post_tag");
  const excerpt = toPlainText(post.excerpt.rendered ?? "");
  const content = toPlainText(post.content?.rendered ?? "");
  const hasVideo = Boolean(youtubeEmbed || videoUrl || featuredImage);
  const hasText = Boolean(excerpt || content);
  const hasCategories = categories.length > 0;
  const hasTags = tags.length > 0;
  const hasRelated = relatedPosts.length > 0;
  const fullContent = content && content !== excerpt ? content : "";
  const sponsorBanner = getSponsorBanner(post);
  const ticketCta = getTicketCta(post);
  const gridClassName = `${styles.grid} ${styles.gridMainOnly}`;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(event) => event.stopPropagation()}>
        <header className={styles.header}>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Κλείσιμο">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <div className={styles.titleRow}>
          <h2 className={styles.title}>{toPlainText(post.title.rendered)}</h2>
          {ticketCta ? (
            <a
              href={ticketCta.url}
              target="_blank"
              rel="noreferrer noopener"
              className={styles.titleTicketButton}
            >
              {ticketCta.label}
            </a>
          ) : null}
        </div>

        <div className={gridClassName}>
          <div className={styles.mainColumn}>
            {hasVideo ? (
              <section className={styles.videoSection}>
                <h3>Βίντεο</h3>
                <div className={styles.player}>
                  {youtubeEmbed ? (
                    <iframe
                      src={`${youtubeEmbed}?autoplay=1&rel=0&modestbranding=1`}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                      title={toPlainText(post.title.rendered)}
                    />
                  ) : videoUrl ? (
                    <video src={videoUrl} controls autoPlay playsInline />
                  ) : (
                    <img src={featuredImage} alt={toPlainText(post.title.rendered)} />
                  )}
                </div>
              </section>
            ) : null}

            {hasText ? (
              <section className={styles.textSection}>
                <h3>Λεπτομέρειες</h3>
                {excerpt ? <p>{excerpt}</p> : null}
                {fullContent ? <p>{fullContent}</p> : null}
                {hasCategories || hasTags ? (
                  <div className={styles.detailsMeta}>
                    <div className={styles.pills}>
                      {categories.slice(0, 6).map((category) => (
                        <span key={category.id} className={styles.pill}>
                          {category.name}
                        </span>
                      ))}
                      {tags.slice(0, 8).map((tag) => (
                        <span key={tag.id} className={styles.pill}>
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {sponsorBanner ? (
                  sponsorBanner.linkUrl ? (
                    <a
                      href={sponsorBanner.linkUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={styles.sponsorBanner}
                    >
                      <img src={sponsorBanner.imageUrl} alt={sponsorBanner.alt} loading="lazy" />
                    </a>
                  ) : (
                    <div className={styles.sponsorBanner}>
                      <img src={sponsorBanner.imageUrl} alt={sponsorBanner.alt} loading="lazy" />
                    </div>
                  )
                ) : null}
              </section>
            ) : null}
          </div>

          {hasRelated ? (
            <section className={styles.relatedSection}>
              <h3>Σχετικό περιεχόμενο</h3>
              <div className={styles.relatedGrid}>
                {relatedPosts.slice(0, 6).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.relatedCard}
                    onMouseEnter={() => router.prefetch(`/posts/${item.slug}`)}
                    onFocus={() => router.prefetch(`/posts/${item.slug}`)}
                    onClick={() => onSelectRelated(item)}
                  >
                    {getFeaturedImage(item) ? (
                      <img src={getFeaturedImage(item)} alt={toPlainText(item.title.rendered)} />
                    ) : (
                      <div className={styles.relatedFallback} />
                    )}
                    <strong>{toPlainText(item.title.rendered)}</strong>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}


