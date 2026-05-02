"use client";

import { Tour, WPCategory } from "@/types/wordpress";
import styles from "./TourPageClient.module.css";
import heroStyles from "@/components/Hero.module.css";
import Link from "next/link";
import { decodeUnicode } from "@/lib/post-utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";



interface Props {
  tour: Tour;
  categories: WPCategory[];
}

interface TourDateItem {
  date: string;
  location: string;
  ticketUrl: string;
  ticketLabel: string;
}

export default function TourPageClient({ tour }: Props) {
  const datesSectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const meta = tour.meta || {};

  // Tour Dates (JSON parse) - Memoized to prevent infinite loops
  const tourDates = useMemo(() => {
    let dates: TourDateItem[] = [];
    try {
      if (meta.tourDates) {
        dates = JSON.parse(meta.tourDates);
      }
    } catch (e) {
      console.error("Failed to parse tour dates", e);
    }

    // Sort dates: Upcoming first (chronological), then Past (chronological)
    dates.sort((a, b) => {
      const now = new Date().setHours(0, 0, 0, 0);
      const isAPast = new Date(a.date).getTime() < now;
      const isBPast = new Date(b.date).getTime() < now;
      
      if (isAPast && !isBPast) return 1;
      if (!isAPast && isBPast) return -1;
      
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    return dates;
  }, [meta.tourDates]);

  const updateScrollState = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    setCanScrollPrev(scroller.scrollLeft > 4);
    setCanScrollNext(scroller.scrollLeft < maxScroll - 4);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.addEventListener("scroll", updateScrollState, { passive: true });
    updateScrollState();
    window.addEventListener("resize", updateScrollState);
    return () => {
      scroller.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, tourDates]);

  const scroll = (dir: "prev" | "next") => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const step = scroller.clientWidth * 0.8;
    scroller.scrollBy({ left: dir === "next" ? step : -step, behavior: "smooth" });
  };



  const title = tour.title.rendered;
  const content = tour.content.rendered;
  
  // Media
  const desktopVideo = meta.tourHeroVideoDesktop || "";
  const mobileVideo = meta.tourHeroVideoMobile || "";
  const desktopPoster = meta.tourHeroImageDesktop || "";
  const mobilePoster = meta.tourHeroImageMobile || "";
  const thumbnail = meta.tourThumbnailImage || "";
  
  // Tickets & Sponsor
  const globalTicketUrl = meta.tourTicketUrl || "";
  const globalTicketLabel = meta.tourTicketLabel || "Εισιτήρια";
  const globalTicketActive = meta.tourTicketActive === true || meta.tourTicketActive === "1" || meta.tourTicketActive === 1;
  


  const scrollToDates = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    datesSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const hasResponsiveVideos = !!(desktopVideo || mobileVideo);
  const hasGlobalTickets = globalTicketActive && globalTicketUrl;

  return (
    <div className={styles.page}>
      <header className={heroStyles.header}>
        <div className={heroStyles.logo}>
          <Link href="/">
            <img src="/logo-cinematic.png" alt="Entertainer Logo" />
          </Link>
        </div>
        {hasGlobalTickets && (
          <a
            href={globalTicketUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${heroStyles.ticketBtn} ${styles.heroTicketBtnGreen}`}
          >
            {globalTicketLabel}
          </a>
        )}
      </header>

      {/* ── Hero ── */}
      <section className={styles.hero}>
        {hasResponsiveVideos ? (
          <>
            {desktopVideo && (
              <video
                className={`${styles.heroBg} ${styles.desktopVideo}`}
                src={desktopVideo}
                autoPlay
                loop
                muted
                playsInline
                poster={desktopPoster}
              />
            )}
            {mobileVideo && (
              <video
                className={`${styles.heroBg} ${styles.mobileVideo}`}
                src={mobileVideo}
                autoPlay
                loop
                muted
                playsInline
                poster={mobilePoster}
              />
            )}
          </>
        ) : (
          desktopPoster ? (
            <img className={styles.heroBg} src={desktopPoster} alt={title} />
          ) : (
            <div className={styles.heroBgFallback} />
          )
        )}
        <div className={styles.heroOverlay} />

        <div className={heroStyles.contentWrap}>
          <div className={heroStyles.content}>
            <span className={heroStyles.yearBadge} style={{ animationDelay: '80ms', opacity: 1 }}>
              LIVE EVENT
            </span>
            <h1 className={heroStyles.title} style={{ animationDelay: '200ms', opacity: 1 }} dangerouslySetInnerHTML={{ __html: title }} />
            <div className={heroStyles.infoRow} style={{ animationDelay: '280ms', opacity: 1, marginTop: '0.4rem' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255, 255, 255, 0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <span className={heroStyles.infoText} style={{ fontSize: '1.05rem', fontWeight: 800, color: 'rgba(255, 255, 255, 0.9)', letterSpacing: '0', textTransform: 'uppercase' }}>
                {tourDates && tourDates.length > 0 
                  ? `${new Date(tourDates[0].date).toLocaleDateString("el-GR", { day: "numeric", month: "short" })} - ${new Date(tourDates[tourDates.length-1].date).toLocaleDateString("el-GR", { day: "numeric", month: "short" })}`.toUpperCase()
                  : "Live Tour 2024".toUpperCase()}
              </span>
            </div>
            
            {hasGlobalTickets && (
              <div className={heroStyles.actions} style={{ animationDelay: '360ms', opacity: 1, marginTop: '0.5rem' }}>
                <a 
                  href={globalTicketUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className={styles.heroTicketBtn}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16v-2" />
                    <path d="m3 8 9 5.14L21 8" />
                    <path d="m12 13.14V21.5" />
                  </svg>
                  {globalTicketLabel}
                </a>
              </div>
            )}
          </div>
        </div>

        <a href="#dates" onClick={scrollToDates} className={styles.scrollCue}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M19 12l-7 7-7-7" />
          </svg>
        </a>
      </section>

      {/* ── Body ── */}
      <section className={styles.body}>
        <div className={styles.bodyShell}>
          
          {/* Post Content */}
          {content && (
            <div className={styles.postContentWrap}>
              <div 
                className={styles.postContent} 
                dangerouslySetInnerHTML={{ __html: content }} 
              />
            </div>
          )}

          {/* Dates Listing */}
          <section id="dates" ref={datesSectionRef} className={styles.datesSection}>
            {hasGlobalTickets && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '2rem' }}>
                <a
                  href={globalTicketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.heroTicketBtn}
                >
                  Εισιτήρια
                </a>
              </div>
            )}

            {tourDates.length > 0 ? (
              <div className={styles.datesWrapper}>
                <div className={styles.datesHeader}>
                  <h2 className={styles.datesTitle}>Ημερομηνίες</h2>
                  <div className={styles.datesControls}>
                    <button 
                      onClick={() => scroll("prev")} 
                      className={`${styles.scrollBtn} ${!canScrollPrev ? styles.scrollBtnDisabled : ""}`}
                      disabled={!canScrollPrev}
                      aria-label="Previous dates"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m15 18-6-6 6-6"/>
                      </svg>
                    </button>
                    <button 
                      onClick={() => scroll("next")} 
                      className={`${styles.scrollBtn} ${!canScrollNext ? styles.scrollBtnDisabled : ""}`}
                      disabled={!canScrollNext}
                      aria-label="Next dates"
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m9 18 6-6-6-6"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <div className={styles.datesGrid} ref={scrollerRef}>
                  {tourDates.map((item, i) => {
                  const dateObj = new Date(item.date);
                  const isPast = dateObj.getTime() < new Date().setHours(0,0,0,0);
                  
                  const dObj = {
                    day: dateObj.toLocaleDateString("el-GR", { day: "numeric" }),
                    month: dateObj.toLocaleDateString("el-GR", { month: "short" }).replace(".", ""),
                    year: dateObj.toLocaleDateString("el-GR", { year: "numeric" }),
                  };

                  const tUrl = item.ticketUrl || globalTicketUrl;
                  const tLabel = item.ticketLabel || globalTicketLabel;
                  const canBuy = !isPast && tUrl;

                  return (
                    <article key={i} className={styles.dateCard} style={{ opacity: isPast ? 0.6 : 1, "--card-image": `url(${thumbnail || "/hybrid-tour-thumbnail.jpg"})` } as React.CSSProperties}>
                      <div className={styles.dateCardImageWrap}>
                        <img src={thumbnail || "/hybrid-tour-thumbnail.jpg"} alt={title} />
                        <div className={styles.dateCardImageOverlay} />
                      </div>
                      
                      <div className={styles.dateCardBody}>
                        <h3 className={styles.dateCardDate}>
                          {dObj.day} {dObj.month} {dObj.year}
                        </h3>
                        
                        {item.location && (() => {
                          const parts = decodeUnicode(item.location).split("/").map(p => p.trim());
                          return (
                            <div className={styles.dateCardLocation}>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                  <circle cx="12" cy="10" r="3"></circle>
                                </svg>
                                <span style={{ lineHeight: 1.3, fontWeight: 800, fontSize: '1em' }}>{parts[0]}</span>
                              </div>
                              {parts[1] && (
                                <span style={{ lineHeight: 1.3, fontWeight: 600, fontSize: '0.85em' }}>{parts[1]}</span>
                              )}
                            </div>
                          );
                        })()}
                        
                        {canBuy ? (
                          <a
                            href={tUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.dateCardTicketBtn}
                          >
                            {tLabel}
                          </a>
                        ) : isPast ? (
                          <span className={`${styles.dateCardTicketBtn} ${styles.dateCardTicketBtnSoldOut}`}>
                            Ολοκληρώθηκε
                          </span>
                        ) : (
                          <span className={styles.dateCardNoTickets}>
                            Εισιτήρια σύντομα
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
                </div>
              </div>
            ) : (
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1.1rem" }}>
                Οι νέες ημερομηνίες θα ανακοινωθούν σύντομα.
              </p>
            )}
          </section>

        </div>
      </section>
    </div>
  );
}
