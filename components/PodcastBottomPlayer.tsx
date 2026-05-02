"use client";

import { useEffect, useState } from "react";
import { getPodcastDuration, getPodcastSourceUrl, getThumbnailImage, toPlainText } from "@/lib/post-utils";
import { Post } from "@/types/wordpress";
import styles from "./PodcastBottomPlayer.module.css";

interface PodcastBottomPlayerProps {
  post: Post | null;
  posts: Post[];
  open: boolean;
  onSelectPost: (post: Post) => void;
  onClose: () => void;
}

export default function PodcastBottomPlayer({
  post,
  posts,
  open,
  onSelectPost,
  onClose,
}: PodcastBottomPlayerProps) {
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (!open || !post) return;
    setMinimized(false);
  }, [open, post?.id]);

  if (!open || !post) return null;

  const embedUrl = getPodcastSourceUrl(post);
  if (!embedUrl) return null;

  let framedEmbedUrl = embedUrl;
  try {
    const parsed = new URL(embedUrl);
    if (!parsed.searchParams.get("theme")) {
      parsed.searchParams.set("theme", "0");
    }
    framedEmbedUrl = parsed.toString();
  } catch {
    framedEmbedUrl = embedUrl.includes("?") ? `${embedUrl}&theme=0` : `${embedUrl}?theme=0`;
  }

  const thumbnail = getThumbnailImage(post);
  const relatedEpisodes = posts.filter((item) => item.id !== post.id);

  const playNext = () => {
    const currentIndex = posts.findIndex((p) => p.id === post.id);
    const nextIndex = (currentIndex + 1) % posts.length;
    if (posts[nextIndex]) onSelectPost(posts[nextIndex]);
  };

  const playPrev = () => {
    const currentIndex = posts.findIndex((p) => p.id === post.id);
    const prevIndex = currentIndex <= 0 ? posts.length - 1 : currentIndex - 1;
    if (posts[prevIndex]) onSelectPost(posts[prevIndex]);
  };

  return (
    <div className={styles.playerContainer}>
      <div
        className={`${styles.sheet} ${minimized ? styles.sheetMinimized : ""}`}
      >
        {/* ── Toolbar ── */}
        <div className={styles.toolbar}>
          <button
            type="button"
            className={styles.minimizeBtn}
            onClick={() => setMinimized((prev) => !prev)}
            aria-label={minimized ? "Expand player" : "Minimize player"}
          >
            {minimized ? (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 14L12 9L17 14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            )}
          </button>

          {/* Thumbnail + title (compact mode) */}
          <div className={styles.compactInfo}>
            {thumbnail && minimized ? (
              <img src={thumbnail} alt="" className={styles.compactThumb} />
            ) : null}
            <strong className={styles.compactTitle}>{toPlainText(post.title.rendered)}</strong>
          </div>

          {/* Skip controls (minimized only) */}
          {minimized ? (
            <div className={styles.miniControls}>
              <button type="button" className={styles.skipBtn} onClick={playPrev} aria-label="Previous">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M6 6h2v12H6V6Zm3.5 6 8.5 6V6l-8.5 6Z" />
                </svg>
              </button>
              <button type="button" className={styles.skipBtn} onClick={playNext} aria-label="Next">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M16 6h2v12h-2V6ZM6 18l8.5-6L6 6v12Z" />
                </svg>
              </button>
            </div>
          ) : null}

          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close player">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* ── Player embed ── */}
        <div className={minimized ? styles.hiddenAudio : styles.playerWrap}>
          <iframe
            src={framedEmbedUrl}
            className={styles.playerFrame}
            width="100%"
            height="152"
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            title={toPlainText(post.title.rendered)}
          />
        </div>

        {/* ── Skip controls (expanded) ── */}
        {!minimized ? (
          <div className={styles.controls}>
            <button type="button" className={styles.controlBtn} onClick={playPrev} aria-label="Previous episode">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M6 6h2v12H6V6Zm3.5 6 8.5 6V6l-8.5 6Z" />
              </svg>
              <span>Προηγούμενο</span>
            </button>
            <button type="button" className={styles.controlBtn} onClick={playNext} aria-label="Next episode">
              <span>Επόμενο</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M16 6h2v12h-2V6ZM6 18l8.5-6L6 6v12Z" />
              </svg>
            </button>
          </div>
        ) : null}

        {/* ── Episode list (expanded) ── */}
        {!minimized && relatedEpisodes.length > 0 ? (
          <div className={styles.episodeSection}>
            <h4 className={styles.episodeTitle}>Επόμενα επεισόδια</h4>
            <div className={styles.episodeList}>
              {relatedEpisodes.map((item) => {
                const itemThumb = getThumbnailImage(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={styles.episodeItem}
                    onClick={() => onSelectPost(item)}
                  >
                    {itemThumb ? (
                      <img src={itemThumb} alt="" className={styles.episodeThumb} />
                    ) : (
                      <div className={styles.episodeThumbPlaceholder} />
                    )}
                    <div className={styles.episodeInfo}>
                      <strong>{toPlainText(item.title.rendered)}</strong>
                      {getPodcastDuration(item) ? <span>{getPodcastDuration(item)}</span> : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
