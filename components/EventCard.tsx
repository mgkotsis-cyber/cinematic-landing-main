"use client";

import { useMemo } from "react";
import { Post, WPCategory } from "@/types/wordpress";
import { getFeaturedImage, getThumbnailImage, getVideoUrl, toPlainText } from "@/lib/post-utils";
import styles from "./EventCard.module.css";

interface EventCardProps {
  post: Post;
  categories: WPCategory[];
  onPlay: () => void;
  compact?: boolean;
  aspectVariant?: "landscape" | "poster";
}

type EventStatus = { label: string; type: "live" | "upcoming" } | null;

function getEventStatus(post: Post): EventStatus {
  const rawStatus = (post.event?.status || "").toLowerCase();
  const isExplicitlyActive =
    rawStatus === "active" || rawStatus.includes("playing") || rawStatus.includes("live");
  const isExplicitlyInactive = rawStatus === "inactive";

  const startStr = post.event?.startDate;
  const endStr = post.event?.endDate;

  if (!startStr) {
    if (isExplicitlyActive) return { type: "live", label: "ΠΑΙΖΕΤΑΙ" };
    return null;
  }

  const start = new Date(startStr);
  const end = endStr ? new Date(endStr) : null;
  const now = new Date();

  const startValid = !isNaN(start.getTime());
  const endValid = end && !isNaN(end.getTime());

  const datesSayLive = startValid && start <= now && (endValid ? end >= now : true);
  const datesSayPast = endValid && end < now;
  const datesSayUpcoming = startValid && start > now;

  if (!isExplicitlyInactive && datesSayUpcoming) {
    return { type: "upcoming", label: "ΠΡΟΣΕΧΩΣ" };
  }

  if (isExplicitlyActive || (!isExplicitlyInactive && datesSayLive)) {
    return { type: "live", label: "ΠΑΙΖΕΤΑΙ ΤΩΡΑ" };
  }

  if (datesSayPast) return null;

  return null;
}

function getBadgeDate(date?: string) {
  if (!date) return null;

  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return null;

  return {
    day: parsed.getDate(),
    month: parsed.toLocaleString("el-GR", { month: "short" }).replace(".", ""),
  };
}

function getLongDate(date?: string) {
  if (!date) return null;

  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return null;

  const weekday = parsed.toLocaleString("el-GR", { weekday: "long" });
  const month = parsed.toLocaleString("el-GR", { month: "short" }).replace(".", "");
  return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)}, ${parsed.getDate()} ${month}`;
}

export default function EventCard({
  post,
  categories,
  onPlay,
  compact = false,
  aspectVariant = "landscape",
}: EventCardProps) {
  const image = getFeaturedImage(post) || getThumbnailImage(post);
  const videoUrl = getVideoUrl(post);
  const category = categories.find((item) => post.categories.includes(item.id));
  const categorySlug = category?.slug ?? "default";
  const title = toPlainText(post.title.rendered);

  const status = useMemo(() => getEventStatus(post), [post]);
  const dateObj = useMemo(() => getBadgeDate(post.event?.startDate), [post.event?.startDate]);
  const formattedDate = useMemo(() => getLongDate(post.event?.startDate), [post.event?.startDate]);
  const location = post.event?.location?.trim();

  return (
    <article
      className={styles.card}
      data-accent={categorySlug}
      style={{ "--card-image": `url(${image})` } as React.CSSProperties}
      data-compact={compact ? "true" : "false"}
      data-aspect={aspectVariant}
      onClick={onPlay}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onPlay();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Προβολή εκδήλωσης ${title}`}
    >
      {aspectVariant === "poster" ? (
        <>
          <div className={styles.posterMedia}>
            {videoUrl ? (
              <video
                className={styles.posterImage}
                src={videoUrl}
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                poster={image}
              />
            ) : image ? (
              <img className={styles.posterImage} src={image} alt={title} />
            ) : (
              <div className={styles.posterPlaceholder} />
            )}
            <div className={styles.posterOverlay} />

            {status ? (
              <div
                className={`${styles.posterStatus} ${
                  status.type === "live" ? styles.posterStatusLive : ""
                } ${status.type === "live" ? styles.iconOnlyStatus : ""}`}
              >
                {status.type === "live" && <span className={styles.pulse} />}
                {status.type !== "live" ? <span>{status.label}</span> : null}
              </div>
            ) : null}
          </div>

          <div className={styles.posterBody}>
            <span className={styles.posterCategory}>{category?.name ?? "Event"}</span>
            <h3 className={styles.posterTitle}>{title}</h3>

            <div className={styles.detailList}>
              {formattedDate ? (
                <div className={styles.detailItem}>
                  <svg
                    className={styles.detailIcon}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M8 2v4" />
                    <path d="M16 2v4" />
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M3 10h18" />
                  </svg>
                  <div className={styles.detailCopy}>
                    <span className={styles.detailLabel}>Ημερομηνία</span>
                    <span className={styles.detailValue}>{formattedDate}</span>
                  </div>
                </div>
              ) : null}

              {location ? (
                <div className={styles.detailItem}>
                  <svg
                    className={styles.detailIcon}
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
                  <div className={styles.detailCopy}>
                    <span className={styles.detailLabel}>Τοποθεσία</span>
                    <span className={styles.detailValue}>{location}</span>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className={styles.imageWrap}>
            {videoUrl ? (
              <video
                className={styles.image}
                src={videoUrl}
                autoPlay
                muted
                loop
                playsInline
                disablePictureInPicture
                poster={image}
              />
            ) : image ? (
              <img className={styles.image} src={image} alt={title} />
            ) : (
              <div className={styles.placeholder} />
            )}
            <div className={styles.overlay} />
          </div>

          {aspectVariant !== "landscape" && dateObj ? (
            <div className={styles.dateBadge}>
              <span className={styles.day}>{dateObj.day}</span>
              <span className={styles.month}>{dateObj.month}</span>
            </div>
          ) : null}

          {status ? (
            <div
              className={`${styles.statusBadge} ${status.type === "live" ? styles.live : ""} ${
                status.type === "live" ? styles.iconOnlyStatus : ""
              }`}
            >
              {status.type === "live" && <span className={styles.pulse} />}
              {status.type !== "live" ? <span>{status.label}</span> : null}
            </div>
          ) : null}

          <div className={styles.titleWrap}>
            <h3 className={styles.title}>{title}</h3>
            {formattedDate ? <p className={styles.landscapeMeta}>{formattedDate}</p> : null}
            {location ? <p className={styles.landscapePlace}>{location}</p> : null}
          </div>
        </>
      )}
    </article>
  );
}
