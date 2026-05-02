"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./Footer.module.css";
import { NavItem } from "./Navbar";

const moreLinks = [
  { label: "Εισιτήρια", href: "/tickets" },
  { label: "Πολιτική Απορρήτου", href: "/privacy-policy" },
  { label: "Πολιτική Cookies", href: "/cookie-policy" },
];

const socials = [
  { id: "contact", label: "Επικοινωνία", href: "mailto:entertainergreece@gmail.com" },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/entertainergr" },
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@entertainer.gr" }
] as const;

function SocialIcon({ id }: { id: (typeof socials)[number]["id"] }) {

  if (id === "instagram") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 1.8A3.7 3.7 0 0 0 3.8 7.5v9a3.7 3.7 0 0 0 3.7 3.7h9a3.7 3.7 0 0 0 3.7-3.7v-9a3.7 3.7 0 0 0-3.7-3.7h-9Zm9.4 1.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7.1A4.9 4.9 0 1 1 7.1 12 4.9 4.9 0 0 1 12 7.1Zm0 1.8A3.1 3.1 0 1 0 15.1 12 3.1 3.1 0 0 0 12 8.9Z" fill="currentColor" />
      </svg>
    );
  }

  if (id === "tiktok") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14.8 3h2.9a4.7 4.7 0 0 0 3.3 3.3v3a7.7 7.7 0 0 1-3.3-.8v6.3a5.8 5.8 0 1 1-5.1-5.8v3a2.9 2.9 0 1 0 2.2 2.8V3Z" fill="currentColor" />
      </svg>
    );
  }

  if (id === "contact") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" ry="2"/>
        <path d="M2 4l10 8 10-8"/>
      </svg>
    );
  }

  return null;
}
interface FooterProps {
  items?: NavItem[];
}

export default function Footer({ items = [] }: FooterProps) {
  const year = new Date().getFullYear();
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement | null>(null);

  const onBrandLogoError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    if (img.dataset.fallbackApplied === "true") return;
    img.dataset.fallbackApplied = "true";
    img.src = "/logo-horizontal.svg";
  };

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const getCategoryIcon = (item: NavItem) => {
    const s = (item.href.replace(/\/$/, '').split("/").pop() || "").toLowerCase();
    const l = item.label.toLowerCase();
    
    // Music
    if (s.includes("music") || l.includes("μουσ")) {
      return (
        <svg className={styles.footerIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" />
          <path d="M7 12a5 5 0 0 1 5-5" /><path d="M12 17a5 5 0 0 1-5-5" />
        </svg>
      );
    }
    // Cinema
    if (s.includes("cinema") || s.includes("σινε") || l.includes("σινε")) {
      return (
        <svg className={styles.footerIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 8c.5-2.5-1-4.5-3-4.5s-3.5 2-3.5 4.5" /><path d="M9 8c-.5-2.5-1.5-3.5-3-3.5s-2.5 1-2.5 3.5" /><path d="M15 8c1.5 0 3-.5 3-3.5s-1-4.5-3-4.5" /><path d="M19 8H5l1 13h12l1-13Z" /><path d="M12 12.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" /><path d="M9 8v13" /><path d="M15 8v13" />
        </svg>
      );
    }
    // Theater
    if (s.includes("theater") || l.includes("θεατ")) {
      return (
        <svg className={styles.footerIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 11a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-3Z" /><path d="M4 11h.01" /><path d="M10 11h.01" /><path d="M7 14.5a1.5 1.5 0 0 1-1.5-1" /><path d="M23 10a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-3Z" /><path d="M14 10h.01" /><path d="M20 10h.01" /><path d="M15.5 13a1.5 1.5 0 0 0 3 0" />
        </svg>
      );
    }
    // Games
    if (s.includes("game") || l.includes("παιχν")) {
      return (
        <svg className={styles.footerIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="12" height="18" x="6" y="3" rx="2" /><path d="M9 7h1" /><path d="M12 7h1" /><path d="M15 7h0" /><path d="M9 11h1" /><path d="M12 11h1" /><path d="M15 11h0" /><path d="M9 15h1" /><path d="M12 15h1" /><path d="M15 15h0" /><circle cx="12" cy="19.5" r="0.5" fill="currentColor" />
        </svg>
      );
    }
    // Default circle
    return (
      <svg className={styles.footerIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><path d="M12 8v8" /><path d="M8 12h8" />
      </svg>
    );
  };

  return (
    <footer ref={ref} className={`${styles.footerWrap} ${visible ? styles.footerVisible : ""}`}>
      <div className={styles.footerShell}>
        {/* ── Top section ── */}
        <div className={styles.footerTop}>
          {/* Brand */}
          <section className={styles.brandBlock}>
            <strong className={styles.brand}>
              <img
                className={styles.brandLogo}
                src="/logo-horizontal.svg"
                alt="Entertainer"
                onError={onBrandLogoError}
              />
            </strong>
            <p className={styles.description}>
              Οδηγός διασκέδασης με podcasts και videos για μουσική, cinema, TV, games, φαγητό και θεάματα.
            </p>
          </section>

          {/* Categories */}
          <section className={styles.navBlock}>
            <h3 className={styles.blockTitle}>Κατηγορίες</h3>
            <nav className={styles.links}>
              {items.map((item) => (
                <Link key={item.href} href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </section>

          {/* More */}
          <section className={styles.navBlock}>
            <h3 className={styles.blockTitle}>Περισσότερα</h3>
            <nav className={styles.links}>
              {moreLinks.map((item) => (
                <Link key={item.href} href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </section>

          {/* Social / Contact */}
          <section className={styles.socialBlock}>
            <h3 className={styles.blockTitle}>Ακολουθήστε μας</h3>
            <div className={styles.socials}>
              {socials.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className={styles.socialIcon}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={item.label}
                  title={item.label}
                >
                  <SocialIcon id={item.id} />
                </a>
              ))}
            </div>
          </section>
        </div>

        {/* ── Divider ── */}
        <div className={styles.divider} />

        {/* ── Bottom bar ── */}
        <div className={styles.metaRow}>
          <p className={styles.copy}>© {year} Entertainer</p>
          <p className={styles.credit}>
            Designed &amp; Developed by{" "}
            <a href="https://nexus-digital.gr" target="_blank" rel="noreferrer noopener">
              Nexus Digital Studio
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
