import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Manrope } from "next/font/google";
import Navbar, { NavItem } from "@/components/Navbar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import CookieBanner from "@/components/CookieBanner";
import { hasDisplayContent } from "@/lib/post-utils";
import { CATEGORY_SLUGS, getCategories, getPostsByCategoryId } from "@/lib/wordpress";
import Analytics from "@/components/Analytics";
import TagManager, { TagManagerNoScript } from "@/components/TagManager";
import DynamicBackground from "@/components/DynamicBackground";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-ui",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.length > 0
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://entertainer.gr";

const normalizedSiteUrl = /^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`;

export const metadata: Metadata = {
  metadataBase: new URL(normalizedSiteUrl),
  title: "Entertainer",
  description:
    "Οδηγός διασκέδασης με podcasts & videos για να μαθαίνεις τα πάντα για μουσική, cinema, TV series, video games, φαγητό & θεάματα.",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.jpg", type: "image/jpeg" },
    ],
    shortcut: ["/favicon.svg"],
    apple: [{ url: "/favicon.jpg" }],
  },
  openGraph: {
    type: "website",
    locale: "el_GR",
    siteName: "Entertainer",
    title: "Entertainer",
    description:
      "Οδηγός διασκέδασης με podcasts & videos για να μαθαίνεις τα πάντα για μουσική, cinema, TV series, video games, φαγητό & θεάματα.",
    images: [
      {
        url: "/favicon.jpg",
        width: 3000,
        height: 3000,
        alt: "Entertainer logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Entertainer",
    description:
      "Οδηγός διασκέδασης με podcasts & videos για να μαθαίνεις τα πάντα για μουσική, cinema, TV series, video games, φαγητό & θεάματα.",
    images: ["/favicon.jpg"],
  },
};



const NAV_LABELS: Record<string, string> = {
  music: "Music",
  cinema: "Cinema",
  tv: "TV",
  theater: "Theater",
  nightlife: "Night Life",
  food: "Food",
  games: "Games",
  podcasts: "Podcasts",
};

async function getNavbarItems(): Promise<NavItem[]> {
  const categories = await getCategories();
  const categoriesBySlug = new Map(categories.map((category) => [category.slug, category]));

  const rows = await Promise.all(
    CATEGORY_SLUGS.map(async (slug) => {
      const category = categoriesBySlug.get(slug);
      if (!category) return null;

      const posts = await getPostsByCategoryId(category.id);
      const hasContent = posts.some((post) => hasDisplayContent(post, slug));
      if (!hasContent) return null;

      return {
        label: NAV_LABELS[slug] ?? category.name,
        href: slug === "podcasts" ? "/podcasts" : `/category/${slug}`,
      } satisfies NavItem;
    })
  );
  return rows.filter((item): item is NavItem => Boolean(item));
}

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const navItems = await getNavbarItems();

  return (
    <html lang="el">
      <head>
        <TagManager gtmId={process.env.NEXT_PUBLIC_GTM_ID || ""} />
      </head>
      <body className={manrope.variable}>
        <TagManagerNoScript gtmId={process.env.NEXT_PUBLIC_GTM_ID || ""} />
        <DynamicBackground />
        <Navbar items={navItems} />
        <div className="appShell">{children}</div>
        <Footer items={navItems} />
        <ScrollToTop />
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}
