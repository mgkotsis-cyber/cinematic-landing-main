const DEFAULT_SITE_URL = "https://entertainer.gr";

function normalizeBaseUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return DEFAULT_SITE_URL;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return withProtocol.replace(/\/+$/, "");
}

export function getPublicSiteUrl(originFallback?: string): string {
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envSiteUrl && envSiteUrl.trim()) {
    return normalizeBaseUrl(envSiteUrl);
  }

  if (originFallback && originFallback.trim()) {
    return normalizeBaseUrl(originFallback);
  }

  return DEFAULT_SITE_URL;
}

export function buildPostPermalink(slug: string, originFallback?: string): string {
  const baseUrl = getPublicSiteUrl(originFallback);
  const encodedSlug = encodeURIComponent(slug);
  return `${baseUrl}/posts/${encodedSlug}`;
}

export function buildFacebookShareLink(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function buildXShareLink(url: string, text: string): string {
  const params = new URLSearchParams({
    url,
    text,
  });
  return `https://x.com/intent/tweet?${params.toString()}`;
}
