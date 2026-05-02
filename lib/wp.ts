const rawWpApiUrl =
  process.env.NEXT_PUBLIC_WORDPRESS_API_URL ??
  process.env.NEXT_PUBLIC_WP_API_URL ??
  process.env.NEXT_PUBLIC_WP_API ??
  "http://localhost:8888/wp-json";

function normalizeWpOrigin(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  return trimmed.endsWith("/wp-json") ? trimmed.slice(0, -"/wp-json".length) : trimmed;
}

export const WP_API = normalizeWpOrigin(rawWpApiUrl);

export function wpUrl(path: string) {
  return `${WP_API}${path.startsWith("/") ? path : `/${path}`}`;
}
