"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Post, WPCategory } from "@/types/wordpress";
import {
  getFeaturedImage,
  getVideoUrl,
  getTicketCta,
  toPlainText,
  getEventHeroVideos,
  getEventHeroImages,
} from "@/lib/post-utils";
import styles from "./EventPageClient.module.css";

interface Props {
  post: Post;
  categories: WPCategory[];
}

function formatDateBox(dateStr: string) {
  const d = new Date(dateStr.trim());
  if (isNaN(d.getTime())) return null;
  const weekday = d.toLocaleString("el-GR", { weekday: "long" });
  const day = d.getDate();
  const month = d.toLocaleString("el-GR", { month: "long" });
  const year = d.getFullYear();
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    day,
    month: month.charAt(0).toUpperCase() + month.slice(1),
    year,
    iso: d.toISOString(),
  };
}

export default function EventPageClient({ post, categories }: Props) {
  const title = toPlainText(post.title.rendered);
  const videoUrl = getVideoUrl(post);
  const image = getFeaturedImage(post);
  const heroVideos = getEventHeroVideos(post);
  const heroImages = getEventHeroImages(post);
  const hasResponsiveVideos = !!(heroVideos.desktop || heroVideos.mobile);
  const category = categories.find((c) => post.categories.includes(c.id));
  const ticketCta = getTicketCta(post);
  const location = post.event?.location?.trim();

  // Build date entries: prefer availableDates[], fallback to startDate
  const dateEntries = useMemo(() => {
    const available = post.event?.availableDates ?? [];
    if (available.length > 0) {
      return available.map(formatDateBox).filter(Boolean) as NonNullable<
        ReturnType<typeof formatDateBox>
      >[];
    }
    if (post.event?.startDate) {
      const entry = formatDateBox(post.event.startDate);
      return entry ? [entry] : [];
    }
    return [];
  }, [post.event]);

  const hasMultipleDates = dateEntries.length > 1;

  return (
    <main className={styles.page}>
      {/* ── Hero ── */}
      <section className={styles.hero}>
        {hasResponsiveVideos ? (
          <>
            {heroVideos.desktop && (
              <video
                className={`${styles.heroBg} ${styles.desktopVideo || ""}`}
                src={heroVideos.desktop}
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                poster={heroImages.desktop || undefined}
              />
            )}
            {heroVideos.mobile && (
              <video
                className={`${styles.heroBg} ${styles.mobileVideo || ""}`}
                src={heroVideos.mobile}
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                poster={heroImages.mobile || undefined}
              />
            )}
          </>
        ) : videoUrl ? (
          <video
            className={styles.heroBg}
            src={videoUrl}
            autoPlay
            muted
            loop
            playsInline
            disablePictureInPicture
            poster={image || undefined}
          />
        ) : image ? (
          <img className={styles.heroBg} src={image} alt={title} />
        ) : (
          <div className={styles.heroBgFallback} />
        )}
        <div className={styles.heroOverlay} />

        <div className={styles.heroContent}>
          {category && (
            <Link
              href={`/category/${category.slug}`}
              className={styles.heroCategoryBadge}
            >
              {category.name}
            </Link>
          )}
          <h1 className={styles.heroTitle}>{title}</h1>
          {location && (
            <p className={styles.heroLocation}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {location}
            </p>
          )}
          {ticketCta && (
            <a
              href={ticketCta.url}
              target="_blank"
              rel="noreferrer noopener"
              className={styles.heroTicketBtn}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                <path d="M13 5v2" />
                <path d="M13 17v2" />
                <path d="M13 11v2" />
              </svg>
              {ticketCta.label || "Αγόρασε Εισιτήριο"}
            </a>
          )}
        </div>

        {/* scroll indicator */}
        <div className={styles.scrollCue} aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 9l6 6 6-6"
              stroke="rgba(255,255,255,0.6)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </section>

      {/* ── Body ── */}
      <section className={styles.body}>
        <div className={styles.bodyShell}>
          {dateEntries.length > 0 && (
            <div className={styles.datesSection}>
              <div className={styles.datesSectionHeader}>
                <span className={styles.eyebrow}>Ημερομηνίες</span>
                <h2 className={styles.datesTitle}>
                  {hasMultipleDates ? "Διαθέσιμες Ημερομηνίες" : "Ημερομηνία Εκδήλωσης"}
                </h2>
              </div>

              <div className={styles.datesGrid}>
                {dateEntries.map((entry, i) => (
                  <article key={entry.iso + i} className={styles.dateCard}>
                    <div className={styles.dateCardCalendar}>
                      <span className={styles.dateCardWeekday}>{entry.weekday}</span>
                      <span className={styles.dateCardDay}>{entry.day}</span>
                      <span className={styles.dateCardMonthYear}>
                        {entry.month} {entry.year}
                      </span>
                    </div>

                    <div className={styles.dateCardBody}>
                      {location && (
                        <p className={styles.dateCardLocation}>
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {location}
                        </p>
                      )}

                      {ticketCta ? (
                        <a
                          href={ticketCta.url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className={styles.dateCardTicketBtn}
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                            <path d="M13 5v2" /><path d="M13 17v2" /><path d="M13 11v2" />
                          </svg>
                          {ticketCta.label || "Αγόρασε Εισιτήριο"}
                        </a>
                      ) : (
                        <span className={styles.dateCardNoTickets}>
                          Έλεγξε αργότερα για εισιτήρια
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* Post content / description */}
          {post.content?.rendered && (
            <div className={styles.contentSection}>
              <span className={styles.eyebrow}>Σχετικά</span>
              <div
                className={styles.postContent}
                dangerouslySetInnerHTML={{ __html: post.content.rendered }}
              />
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
