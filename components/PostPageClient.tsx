"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Post, WPCategory, WPTerm } from "@/types/wordpress";
import {
  getEmbeddedTerms,
  getFeaturedImage,
  getSponsorBanner,
  getTicketCta,
  getVideoUrl,
  getYouTubeEmbed,
  getPodcastSourceUrl,
  getThumbnailImage,
  toPlainText,
} from "@/lib/post-utils";
import {
  buildFacebookShareLink,
  buildPostPermalink,
  buildXShareLink,
} from "@/lib/share";
import { copyTextToClipboard, shareToInstagram } from "@/lib/client-share";
import styles from "./PostPageClient.module.css";

interface PostPageClientProps {
  post: Post;
  categories: WPCategory[];
  availablePosts: Post[];
}

const RELATED_POSTS_LIMIT = 6;


export default function PostPageClient({
  post,
  categories,
  availablePosts,
}: PostPageClientProps) {
  const router = useRouter();
  const [instagramCopied, setInstagramCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [videoEnded, setVideoEnded] = useState(false);

  const categoryData = useMemo(() => {
    if (!post) return null;
    return categories.find((category) => post.categories.includes(category.id)) ?? null;
  }, [post, categories]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const activeCategoryId = categoryData?.id ?? post.categories[0];
    const isPodcast = Boolean(getPodcastSourceUrl(post));

    if (isPodcast) {
      const sameCatPosts = availablePosts.filter((item) => item.categories.includes(activeCategoryId));
      const idx = sameCatPosts.findIndex((p) => p.id === post.id);
      if (idx !== -1 && sameCatPosts.length > 1) {
        const nextEpisode = sameCatPosts[idx + 1] ?? sameCatPosts[idx - 1];
        if (nextEpisode) return [nextEpisode];
      }
      return [];
    }

    const sourceTags = new Set(post.tags ?? []);
    const bySharedTags = availablePosts.filter((item) => {
      if (item.id === post.id) return false;
      if (!sourceTags.size) return false;
      return (item.tags ?? []).some((tagId) => sourceTags.has(tagId));
    });
    if (bySharedTags.length) return bySharedTags.slice(0, RELATED_POSTS_LIMIT);

    if (!activeCategoryId) return [];
    return availablePosts
      .filter((item) => item.id !== post.id && item.categories.includes(activeCategoryId))
      .slice(0, RELATED_POSTS_LIMIT);
  }, [post, categoryData, availablePosts]);

  useEffect(() => {
    relatedPosts.slice(0, 3).forEach((item) => {
      router.prefetch(`/posts/${item.slug}`);
    });
  }, [relatedPosts, router]);

  if (!post) return null;

  const titleText = toPlainText(post.title.rendered);
  const videoUrl = getVideoUrl(post);
  const podcastUrl = getPodcastSourceUrl(post);
  const youtubeData = videoUrl ? getYouTubeEmbed(videoUrl) : { embedUrl: null, isShort: false };
  const youtubeEmbed = youtubeData.embedUrl;
  const isPortraitVideo = youtubeData.isShort;
  const featuredImage = getFeaturedImage(post);
  const thumbnailImage = getThumbnailImage(post) || featuredImage;

  let framedEmbedUrl = podcastUrl;
  if (podcastUrl) {
    try {
      const parsed = new URL(podcastUrl);
      if (!parsed.searchParams.get("theme")) {
        parsed.searchParams.set("theme", "0");
      }
      framedEmbedUrl = parsed.toString();
    } catch {
      framedEmbedUrl = podcastUrl.includes("?") ? `${podcastUrl}&theme=0` : `${podcastUrl}?theme=0`;
    }
  }

  const categoryLabel = categoryData?.name ?? "";
  const excerpt = toPlainText(post.excerpt.rendered ?? "");
  const content = toPlainText(post.content?.rendered ?? "");
  const fullContent = content && content !== excerpt ? content : "";
  const hasText = Boolean(excerpt || fullContent);
  const hasVideo = Boolean(youtubeEmbed || videoUrl);
  const terms = getEmbeddedTerms(post) as WPTerm[];
  const tagTerms = terms.filter((term) => term.taxonomy === "post_tag");
  const hasTags = tagTerms.length > 0;
  const hasTaxonomy = Boolean(categoryLabel || hasTags);
  const hasRelated = relatedPosts.length > 0;
  const sponsorBanner = getSponsorBanner(post);
  const ticketCta = getTicketCta(post);
  const isPodcastPage = Boolean(podcastUrl);

  const shareUrl = buildPostPermalink(
    post.slug,
    typeof window !== "undefined" ? window.location.origin : undefined
  );
  const facebookShareLink = buildFacebookShareLink(shareUrl);
  const xShareLink = buildXShareLink(shareUrl, titleText);

  const handleInstagramShare = async () => {
    const copied = await shareToInstagram(titleText, shareUrl);
    setInstagramCopied(copied);
    if (copied) window.setTimeout(() => setInstagramCopied(false), 2200);
  };

  const handleCopyLink = async () => {
    const copied = await copyTextToClipboard(shareUrl);
    setLinkCopied(copied);
    if (copied) window.setTimeout(() => setLinkCopied(false), 2200);
  };

  return (
    <div className={styles.pageContainer}>

      {/* Back button — floats over the hero */}
      <div className={styles.topBackBar}>
        <div className={styles.topBackInner}>
          <button type="button" className={styles.inlineBackBtn} onClick={() => router.back()} aria-label="Επιστροφή">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Hero — full-width video or image, NO text overlay */}
      <section className={`${styles.heroShell} ${hasVideo ? styles.heroShellVideo : styles.heroShellImage}`}>
        {hasVideo ? (
          <div className={`${styles.heroVideoPlayer} ${isPortraitVideo ? styles.heroVideoPortrait : ""}`}>
            {youtubeEmbed ? (
              <iframe
                src={`${youtubeEmbed}?autoplay=1&mute=0&rel=0&modestbranding=1&controls=0&playsinline=1`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                title={titleText}
                style={{ border: 'none', width: '100%', height: '100%', objectFit: 'contain' }}
              />
            ) : videoEnded && thumbnailImage ? (
              <img src={thumbnailImage} alt={titleText} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <video 
                src={videoUrl!} 
                autoPlay 
                playsInline 
                onEnded={() => setVideoEnded(true)}
                onContextMenu={(e) => e.preventDefault()}
                style={{ pointerEvents: 'none', width: '100%', height: '100%', objectFit: 'contain' }}
              />
            )}
          </div>
        ) : (
          <>
            <div className={styles.heroMedia}>
              {featuredImage ? (
                <img src={featuredImage} alt={titleText} className={styles.heroImgObj} />
              ) : (
                <div className={styles.heroFallback} />
              )}
            </div>
            <div className={styles.heroImageFade} />
          </>
        )}
      </section>

      {/* Content area */}
      <div className={styles.contentWrap}>
        <div className={styles.articleFlow}>

          {/* Title + meta — directly below the hero */}
          <section className={styles.postMetaSection}>
            {categoryLabel && <span className={styles.metaCategory}>{categoryLabel}</span>}
            <h1 className={styles.metaTitle}>{titleText}</h1>

            {(post.event?.startDate || post.event?.location) && (
              <div className={styles.heroEventDetails}>
                {post.event.startDate && (
                  <span className={styles.heroDateInfo}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    {new Date(post.event.startDate).toLocaleDateString("el-GR", { day: "numeric", month: "long" }).toUpperCase()}
                    {post.event.endDate && ` ΕΩΣ ${new Date(post.event.endDate).toLocaleDateString("el-GR", { day: "numeric", month: "long" }).toUpperCase()}`}
                  </span>
                )}
                {post.event.location && (
                  <span className={styles.heroLocationInfo}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
                    {post.event.location}
                  </span>
                )}
              </div>
            )}

            {ticketCta && (
              <a href={ticketCta.url} target="_blank" rel="noreferrer noopener" className={styles.ticketButton}>
                {ticketCta.label}
              </a>
            )}
          </section>

          {/* Audio player (podcast) */}
          {isPodcastPage && (
            <section className={styles.audioSection}>
              <iframe
                src={framedEmbedUrl ?? undefined}
                width="100%"
                height="152"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                title={titleText}
              />
            </section>
          )}

          {/* Text content */}
          {hasText && (
            <section className={styles.textSection}>
              <div className={styles.textContent}>
                {excerpt ? <p className={styles.excerpt}>{excerpt}</p> : null}
                {fullContent ? <div className={styles.fullContent} dangerouslySetInnerHTML={{ __html: fullContent }} /> : null}
              </div>

              <div className={styles.actionBar}>
                <div className={styles.sharePanelInline}>
                  <span className={styles.shareLabel}>ΚΟΙΝΟΠΟΙΗΣΗ</span>
                  <div className={styles.inlineShare}>
                    <a href={facebookShareLink} className={styles.iconBtn} target="_blank" rel="noreferrer noopener" aria-label="Share on Facebook" title="Facebook">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-6.9h2.3l.34-2.68H13.5V9.7c0-.78.22-1.31 1.33-1.31h1.41V6.05c-.25-.03-1.08-.11-2.05-.11-2.03 0-3.43 1.24-3.43 3.52v1.97H8.5v2.68h2.31V21h2.69Z" fill="currentColor" /></svg>
                    </a>
                    <button type="button" className={`${styles.iconBtn} ${instagramCopied ? styles.iconBtnCopied : ""}`} onClick={handleInstagramShare} aria-label="Share on Instagram" title={instagramCopied ? "Instagram (Link copied)" : "Instagram"}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="3.75" y="3.75" width="16.5" height="16.5" rx="5" ry="5" fill="none" stroke="currentColor" strokeWidth="2" />
                        <circle cx="12" cy="12" r="3.8" fill="none" stroke="currentColor" strokeWidth="2" />
                        <circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" />
                      </svg>
                    </button>
                    <a href={xShareLink} className={styles.iconBtn} target="_blank" rel="noreferrer noopener" aria-label="Share on X" title="X">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h3.55l4.02 5.48L17.08 4H19l-5.6 6.33L19.4 20h-3.6l-4.22-5.74L6.51 20H4.6l6.03-6.82L5 4Z" fill="currentColor" /></svg>
                    </a>
                    <button type="button" className={`${styles.iconBtn} ${linkCopied ? styles.iconBtnCopied : ""}`} onClick={handleCopyLink} aria-label="Copy page link" title={linkCopied ? "Link copied" : "Copy page link"}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.35 13.65a1 1 0 0 1 0-1.41l2.12-2.12a3.35 3.35 0 1 1 4.73 4.74l-1.34 1.34a3.35 3.35 0 0 1-4.73 0 1 1 0 1 1 1.41-1.41 1.35 1.35 0 0 0 1.91 0l1.34-1.34a1.35 1.35 0 1 0-1.9-1.91l-2.13 2.12a1 1 0 0 1-1.41 0Zm3.3-3.3a1 1 0 0 1 0 1.41l-2.12 2.12a3.35 3.35 0 0 1-4.74-4.73l1.34-1.34a3.35 3.35 0 0 1 4.74 0 1 1 0 1 1-1.42 1.41 1.35 1.35 0 0 0-1.9 0l-1.34 1.34a1.35 1.35 0 0 0 1.9 1.9l2.13-2.12a1 1 0 0 1 1.41 0Z" fill="currentColor" /></svg>
                    </button>
                  </div>
                </div>

                {hasTaxonomy && (
                  <div className={styles.pills}>
                    {categoryLabel && <span className={styles.pill}>{categoryLabel}</span>}
                    {tagTerms.slice(0, 8).map((tag) => (
                      <span key={tag.id} className={styles.pill}>#{tag.name}</span>
                    ))}
                  </div>
                )}
              </div>

              {sponsorBanner && (
                <div className={styles.sponsorWrap}>
                  {sponsorBanner.linkUrl ? (
                    <a href={sponsorBanner.linkUrl} target="_blank" rel="noreferrer noopener" className={styles.sponsorBanner}>
                      <img src={sponsorBanner.imageUrl} alt={sponsorBanner.alt} loading="lazy" />
                    </a>
                  ) : (
                    <div className={styles.sponsorBanner}>
                      <img src={sponsorBanner.imageUrl} alt={sponsorBanner.alt} loading="lazy" />
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {hasRelated && (
        <section className={styles.relatedBottomSection}>
          <div className={styles.relatedContainer}>
            <h3 className={styles.relatedBottomTitle}>
              {isPodcastPage ? "ΕΠΟΜΕΝΟ ΣΤΟ PLAYLIST" : "ΠΕΡΙΣΣΟΤΕΡΑ ΣΑΝ ΑΥΤΟ"}
            </h3>
            <div className={styles.relatedBottomGrid}>
              {relatedPosts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.relatedGridCard}
                  onMouseEnter={() => router.prefetch(`/posts/${item.slug}`)}
                  onFocus={() => router.prefetch(`/posts/${item.slug}`)}
                  onClick={() => router.push(`/posts/${item.slug}`)}
                >
                  <div className={styles.relatedGridVisual}>
                    {getFeaturedImage(item) ? (
                      <img src={getFeaturedImage(item)} alt={toPlainText(item.title.rendered)} />
                    ) : (
                      <div className={styles.relatedFallback} />
                    )}
                  </div>
                  <strong>{toPlainText(item.title.rendered)}</strong>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
