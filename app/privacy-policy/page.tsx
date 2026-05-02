import type { Metadata } from "next";
import { wpUrl } from "@/lib/wp";
import styles from "./privacy-policy.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Πολιτική απορρήτου | Entertainer",
  description: "Πολιτική απορρήτου για το Entertainer.",
};

interface WpPage {
  id: number;
  slug: string;
  title: { rendered: string };
  content: { rendered: string };
  modified?: string;
}

function buildPrivacyApiCandidates(): string[] {
  const query = "/wp-json/wp/v2/pages?slug=privacy-policy&_fields=id,slug,title,content,modified&per_page=1";

  return Array.from(
    new Set([
      wpUrl(query),
      `https://cms.entertainer.gr${query}`,
    ])
  );
}

async function getPrivacyPolicyPage(): Promise<WpPage | null> {
  const candidates = buildPrivacyApiCandidates();

  for (const endpoint of candidates) {
    try {
      const res = await fetch(endpoint, {
        cache: "no-store",
        next: { revalidate: 0 },
      });

      if (!res.ok) continue;

      const pages = (await res.json()) as WpPage[];
      if (pages[0]) return pages[0];
    } catch {
      // Try the next endpoint candidate.
    }
  }

  return null;
}

function formatGreekDate(input?: string): string {
  if (!input) return "";
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("el-GR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsed);
}

export default async function PrivacyPolicyPage() {
  const page = await getPrivacyPolicyPage();
  const modified = formatGreekDate(page?.modified);

  return (
    <main className="container">
      <section className={styles.card}>
        <h1 className={styles.title}>{page?.title?.rendered ?? "Πολιτική απορρήτου"}</h1>
        {modified ? <p className={styles.meta}>Τελευταία ενημέρωση: {modified}</p> : null}

        {page?.content?.rendered ? (
          <article
            className={styles.content}
            dangerouslySetInnerHTML={{ __html: page.content.rendered }}
          />
        ) : (
          <div className={styles.fallback}>
            <p>
              Δεν ήταν δυνατή η φόρτωση της πολιτικής από το CMS αυτή τη στιγμή.
            </p>
            <a
              href="https://cms.entertainer.gr/privacy-policy/"
              target="_blank"
              rel="noreferrer noopener"
              className={styles.link}
            >
              Δες την πολιτική στο CMS
            </a>
          </div>
        )}
      </section>
    </main>
  );
}
