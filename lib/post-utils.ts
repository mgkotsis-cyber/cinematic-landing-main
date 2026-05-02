import { Post, WPTerm } from "@/types/wordpress";

export interface SponsorBanner {
  imageUrl: string;
  linkUrl?: string;
  alt: string;
}
export interface TicketCta {
  url: string;
  label: string;
}

function normalizeMediaUrl(url: string | undefined): string {
  if (!url) return "";

  const cleaned = url.trim().replace(/^http:\/\//i, "https://");

  try {
    const parsed = new URL(cleaned);
    return parsed.toString();
  } catch {
    return encodeURI(cleaned)
      .replace(/\(/g, "%28")
      .replace(/\)/g, "%29")
      .replace(/'/g, "%27");
  }
}

export function getFeaturedImage(post: Post): string {
  const embedded = post._embedded?.["wp:featuredmedia"]?.[0];
  const fromEmbedded = embedded?.source_url;
  const fromEmbeddedSizes = (
    embedded as { media_details?: { sizes?: { full?: { source_url?: string } } } }
  )?.media_details?.sizes?.full?.source_url;
  const fromTopLevel = (post as Post & { featuredImage?: string }).featuredImage;
  const fromJetpack = (post as Post & { jetpack_featured_media_url?: string }).jetpack_featured_media_url;
  const fromBetterRest = (post as Post & { better_featured_image?: { source_url?: string } })
    .better_featured_image?.source_url;

  return normalizeMediaUrl(
    fromEmbedded || fromEmbeddedSizes || fromTopLevel || fromJetpack || fromBetterRest || ""
  );
}

export function getThumbnailImage(post: Post): string {
  return normalizeMediaUrl(post.meta?.thumbnailImage) || getFeaturedImage(post);
}

export function getVideoUrl(post: Post): string | undefined {
  return normalizeMediaUrl(post.meta?.videoUrl) || undefined;
}

export function getPostYear(post: Post): string {
  return post.meta?.year ?? "";
}

/* ── Event hero media helpers ── */

export function getEventHeroVideos(post: Post): { desktop: string; mobile: string } {
  const meta = (post.meta ?? {}) as Record<string, unknown>;
  return {
    desktop: normalizeMediaUrl(
      post.event?.heroVideoDesktop ||
      readUnknownString(meta.eventHeroVideoDesktop)
    ),
    mobile: normalizeMediaUrl(
      post.event?.heroVideoMobile ||
      readUnknownString(meta.eventHeroVideoMobile)
    ),
  };
}

export function getEventHeroImages(post: Post): { desktop: string; mobile: string } {
  const meta = (post.meta ?? {}) as Record<string, unknown>;
  const featured = getFeaturedImage(post);
  return {
    desktop: normalizeMediaUrl(
      post.event?.heroImageDesktop ||
      readUnknownString(meta.eventHeroImageDesktop)
    ) || featured,
    mobile: normalizeMediaUrl(
      post.event?.heroImageMobile ||
      readUnknownString(meta.eventHeroImageMobile)
    ) || featured,
  };
}

export function getEventThumbnailImage(post: Post): string {
  const meta = (post.meta ?? {}) as Record<string, unknown>;
  return normalizeMediaUrl(
    post.event?.thumbnailImage ||
    readUnknownString(meta.eventThumbnailImage)
  ) || getThumbnailImage(post);
}

function readUnknownString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function decodeUnicode(str: string | undefined): string {
  if (!str) return "";
  // Handles both \uXXXX and uXXXX formats
  return str.replace(/\\?u([0-9a-fA-F]{4})/g, (match, grp) => {
    return String.fromCharCode(parseInt(grp, 16));
  });
}

function normalizeSpotifyUrl(rawUrl: string): string {
  const url = normalizeMediaUrl(rawUrl);
  if (!url) return "";

  if (url.startsWith("spotify:episode:")) {
    const id = url.split(":")[2];
    return id ? `https://open.spotify.com/embed/episode/${id}` : "";
  }

  if (url.startsWith("spotify:show:")) {
    const id = url.split(":")[2];
    return id ? `https://open.spotify.com/embed/show/${id}` : "";
  }

  const normalizedUrl = url
    .replace("https://open.spotify.com/embed-podcast/", "https://open.spotify.com/embed/")
    .replace("https://open.spotify.com/episode/", "https://open.spotify.com/embed/episode/")
    .replace("https://open.spotify.com/show/", "https://open.spotify.com/embed/show/")
    .replace("https://open.spotify.com/playlist/", "https://open.spotify.com/embed/playlist/");

  if (normalizedUrl.includes("open.spotify.com/embed/")) {
    return normalizedUrl;
  }

  return normalizedUrl;
}

function extractSpotifyUrlFromHtml(html: string): string {
  const value = html || "";
  if (!value) return "";

  const iframeSrcMatch = value.match(/<iframe[^>]*\ssrc=["']([^"']*open\.spotify\.com[^"']*)["']/i);
  if (iframeSrcMatch?.[1]) return iframeSrcMatch[1];

  const directLinkMatch = value.match(/https?:\/\/open\.spotify\.com\/[^\s"'<>]+/i);
  return directLinkMatch?.[0] ?? "";
}

export function getPodcastSourceUrl(post: Post): string {
  const meta = (post.meta ?? {}) as Record<string, unknown>;
  const acf = (post.acf ?? {}) as Record<string, unknown>;

  const candidates = [
    readUnknownString(meta.spotifyEmbedUrl),
    readUnknownString(meta.spotifyUrl),
    readUnknownString(meta.spotify_embed_url),
    readUnknownString(meta.spotify_url),
    readUnknownString(meta.podcastUrl),
    readUnknownString(meta.podcast_url),
    readUnknownString(meta.audioUrl),
    readUnknownString(meta.audio_url),
    readUnknownString(acf.spotifyEmbedUrl),
    readUnknownString(acf.spotifyUrl),
    readUnknownString(acf.spotify_embed_url),
    readUnknownString(acf.spotify_url),
    readUnknownString(acf.podcastUrl),
    readUnknownString(acf.podcast_url),
    readUnknownString(acf.audioUrl),
    readUnknownString(acf.audio_url),
    extractSpotifyUrlFromHtml(post.content?.rendered ?? ""),
    extractSpotifyUrlFromHtml(post.excerpt?.rendered ?? ""),
  ];

  for (const candidate of candidates) {
    const normalized = normalizeSpotifyUrl(candidate);
    if (normalized) return normalized;
  }

  return "";
}

export function getPodcastDuration(post: Post): string {
  return post.meta?.podcastDuration?.trim() || "";
}

export function hasDisplayContent(post: Post, categorySlug?: string): boolean {
  if (categorySlug === "podcasts") {
    return Boolean(getPodcastSourceUrl(post));
  }

  const hasMedia = Boolean(getVideoUrl(post) || getThumbnailImage(post) || getFeaturedImage(post));
  if (hasMedia) return true;

  return Boolean(toPlainText(post.excerpt?.rendered ?? "") || toPlainText(post.content?.rendered ?? ""));
}

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function getSponsorBanner(post: Post): SponsorBanner | null {
  const meta = readRecord(post.meta);
  const acf = readRecord((post as Post & { acf?: unknown }).acf);
  const top = readRecord(post as unknown);

  const bannerObj = readRecord(acf?.sponsorBanner ?? acf?.sponsor_banner ?? meta?.sponsorBanner ?? meta?.sponsor_banner);

  const imageUrl = normalizeMediaUrl(
    readString(meta?.sponsorImage) ||
      readString(acf?.sponsorImage) ||
      readString(acf?.sponsor_image) ||
    readString(meta?.sponsorBannerImage) ||
      readString(meta?.sponsor_banner_image) ||
      readString(acf?.sponsorBannerImage) ||
      readString(acf?.sponsor_banner_image) ||
      readString(bannerObj?.imageUrl) ||
      readString(bannerObj?.image) ||
      readString(top?.sponsorBannerImage) ||
      readString(top?.sponsor_banner_image)
  );

  if (!imageUrl) return null;

  const linkUrl = normalizeMediaUrl(
    readString(meta?.sponsorUrl) ||
      readString(acf?.sponsorUrl) ||
      readString(acf?.sponsor_url) ||
    readString(meta?.sponsorBannerUrl) ||
      readString(meta?.sponsor_banner_url) ||
      readString(acf?.sponsorBannerUrl) ||
      readString(acf?.sponsor_banner_url) ||
      readString(bannerObj?.linkUrl) ||
      readString(bannerObj?.link) ||
      readString(top?.sponsorBannerUrl) ||
      readString(top?.sponsor_banner_url)
  );

  const alt =
    readString(meta?.sponsorBannerAlt) ||
    readString(meta?.sponsor_banner_alt) ||
    readString(acf?.sponsorBannerAlt) ||
    readString(acf?.sponsor_banner_alt) ||
    readString(bannerObj?.alt) ||
    "Χορηγός";

  return { imageUrl, linkUrl: linkUrl || undefined, alt };
}

function toBooleanLike(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    return v === "1" || v === "true" || v === "yes" || v === "on";
  }
  return false;
}

export function getTicketCta(post: Post): TicketCta | null {
  const meta = readRecord(post.meta);
  const acf = readRecord((post as Post & { acf?: unknown }).acf);

  const url = normalizeMediaUrl(
    readString(meta?.ticketPurchaseUrl) ||
      readString(meta?.ticket_purchase_url) ||
      readString(meta?.ticketUrl) ||
      readString(acf?.ticketPurchaseUrl) ||
      readString(acf?.ticket_purchase_url) ||
      readString(acf?.ticketUrl) ||
      readString(acf?.ticket_url)
  );

  if (!url) return null;

  const explicitActive = [
    meta?.ticketActive,
    meta?.ticket_active,
    acf?.ticketActive,
    acf?.ticket_active,
  ].find((item) => item !== undefined && item !== null && String(item).trim() !== "");

  if (explicitActive !== undefined && !toBooleanLike(explicitActive)) {
    return null;
  }

  const label =
    readString(meta?.ticketButtonLabel) ||
    readString(meta?.ticket_button_label) ||
    readString(meta?.ticketLabel) ||
    readString(acf?.ticketButtonLabel) ||
    readString(acf?.ticket_button_label) ||
    readString(acf?.ticketLabel) ||
    "Buy tickets";

  return { url, label };
}

export function getEmbeddedTerms(post: Post): WPTerm[] {
  return post._embedded?.["wp:term"]?.flat() ?? [];
}

export function formatGreekDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("el-GR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function toPlainText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#8230;/g, "...")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function getYouTubeEmbed(videoUrl: string): { embedUrl: string | null; isShort: boolean } {
  try {
    const parsed = new URL(videoUrl);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.slice(1);
      return { embedUrl: id ? `https://www.youtube.com/embed/${id}` : null, isShort: false };
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return { embedUrl: `https://www.youtube.com/embed/${id}`, isShort: false };
      const parts = parsed.pathname.split("/").filter(Boolean);
      const shortsIndex = parts.indexOf("shorts");
      if (shortsIndex >= 0 && parts[shortsIndex + 1]) {
        return { embedUrl: `https://www.youtube.com/embed/${parts[shortsIndex + 1]}`, isShort: true };
      }
      const embedIndex = parts.indexOf("embed");
      if (embedIndex >= 0 && parts[embedIndex + 1]) {
        return { embedUrl: `https://www.youtube.com/embed/${parts[embedIndex + 1]}`, isShort: false };
      }
    }
  } catch {
    return { embedUrl: null, isShort: false };
  }
  return { embedUrl: null, isShort: false };
}

