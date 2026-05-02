"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Post, WPCategory, WPTerm } from "@/types/wordpress";
import {
  getFeaturedImage,
  getThumbnailImage,
  getVideoUrl,
  getYouTubeEmbed,
  getTicketCta,
  toPlainText,
  getEmbeddedTerms,
} from "@/lib/post-utils";
import styles from "./PostModal.module.css";

interface PostModalProps {
  post: Post;
  categories: WPCategory[];
  onClose: () => void;
}

export default function PostModal({ post, categories, onClose }: PostModalProps) {
  const router = useRouter();
  const [inWatchlist, setInWatchlist] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);
  const touchStartY = useRef<number>(0);

  useEffect(() => { setMounted(true); }, []);

  // Escape / ArrowUp to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "ArrowUp") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const titleText = toPlainText(post.title.rendered);
  const categoryData = categories.find((c) => post.categories.includes(c.id));
  const categoryLabel = categoryData?.name ?? "";
  const featuredImage = getFeaturedImage(post);
  const thumbnailImage = getThumbnailImage(post) || featuredImage;
  const videoUrl = getVideoUrl(post);
  const youtubeData = videoUrl ? getYouTubeEmbed(videoUrl) : { embedUrl: null };
  const youtubeEmbed = youtubeData.embedUrl;
  const excerpt = toPlainText(post.excerpt?.rendered ?? "");
  const ticketCta = getTicketCta(post);
  const terms = getEmbeddedTerms(post) as WPTerm[];
  const tagTerms = terms.filter((t) => t.taxonomy === "post_tag");
  const postYear = post.date ? new Date(post.date).getFullYear() : null;

  const handlePlay = () => {
    onClose();
    router.push(`/posts/${post.slug}`);
  };

  // Mobile: swipe up to close
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const delta = touchStartY.current - e.changedTouches[0].clientY;
    if (delta > 60) onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <div className={styles.backdrop} onClick={onClose}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Background: video (if available) or image */}
        <div className={styles.bg}>
          {youtubeEmbed && !videoEnded ? (
            <iframe
              className={styles.bgVideo}
              src={`${youtubeEmbed}?autoplay=1&mute=0&controls=0&modestbranding=1&rel=0&playsinline=1`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              title={titleText}
              style={{ border: 'none' }}
            />
          ) : videoUrl && !videoEnded ? (
            <video
              className={styles.bgVideo}
              src={videoUrl}
              autoPlay
              playsInline
              disablePictureInPicture
              onEnded={() => setVideoEnded(true)}
              onContextMenu={(e) => e.preventDefault()}
            />
          ) : thumbnailImage ? (
            <img src={thumbnailImage} alt={titleText} className={styles.bgImg} />
          ) : (
            <div className={styles.bgFallback} />
          )}
          <div className={styles.bgGradient} />
        </div>

        {/* Top bar: close + optional ticket */}
        <div className={styles.topBar}>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Κλείσιμο">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="18" height="18" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
          {ticketCta && (
            <a
              href={ticketCta.url}
              target="_blank"
              rel="noreferrer noopener"
              className={styles.ticketBtn}
              onClick={(e) => e.stopPropagation()}
            >
              {ticketCta.label}
            </a>
          )}
        </div>

        {/* Clickable image area closes modal */}
        <div className={styles.imageClickZone} onClick={onClose} />

        {/* Bottom content: two columns */}
        <div className={styles.content}>
          {/* Left: main info + actions */}
          <div className={styles.left}>
            {categoryLabel && <span className={styles.badge}>{categoryLabel}</span>}
            <h2 className={styles.title}>{titleText}</h2>

            {(post.event?.startDate || post.event?.location) && (
              <div className={styles.eventRow}>
                {post.event.startDate && (
                  <span>
                    {new Date(post.event.startDate).toLocaleDateString("el-GR", {
                      day: "numeric",
                      month: "long",
                    })}
                    {post.event.endDate &&
                      ` – ${new Date(post.event.endDate).toLocaleDateString("el-GR", { day: "numeric", month: "long" })}`}
                  </span>
                )}
                {post.event.location && <span>{post.event.location}</span>}
              </div>
            )}

            {excerpt && <p className={styles.excerpt}>{excerpt}</p>}

            <div className={styles.actions}>
              <button className={styles.playBtn} onClick={handlePlay}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Αναπαραγωγή
              </button>
              <button
                className={`${styles.watchBtn} ${inWatchlist ? styles.watchActive : ""}`}
                onClick={() => setInWatchlist((v) => !v)}
                aria-label={inWatchlist ? "Αφαίρεση από λίστα" : "Προσθήκη στη λίστα"}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16" aria-hidden="true">
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Right: tags only */}
          <div className={styles.right}>
            {tagTerms.length > 0 && (
              <div className={styles.metaBlock}>
                <span className={styles.metaLabel}>Ετικέτες</span>
                <div className={styles.tags}>
                  {tagTerms.slice(0, 6).map((tag) => (
                    <span key={tag.id} className={styles.tag}>
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
