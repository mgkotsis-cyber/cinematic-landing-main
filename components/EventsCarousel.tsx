"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Post, WPCategory } from "@/types/wordpress";
import EventCard from "./EventCard";
import styles from "./EventsCarousel.module.css";

interface EventsCarouselProps {
  title: string;
  posts: Post[];
  categories: WPCategory[];
  onPlayPost: (post: Post) => void;
  ctaText?: string;
  ctaLink?: string;
  categorySlug?: string; // optional: filter posts to this category
}

const AUTOPLAY_MS = 5000;

export default function EventsCarousel({
  title,
  posts,
  categories,
  onPlayPost,
  ctaText,
  ctaLink,
  categorySlug,
}: EventsCarouselProps) {
  // Filter posts by categorySlug if provided
  const filteredPosts = categorySlug
    ? posts.filter((post) => {
        const cat = categories.find((c) => c.slug === categorySlug);
        return cat ? post.categories.includes(cat.id) : false;
      })
    : posts;
  const [itemsPerPage, setItemsPerPage] = useState(2);
  const [visible, setVisible] = useState(false);
  const [page, setPage] = useState(0);
  const [animating, setAnimating] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setItemsPerPage(window.innerWidth < 720 ? 1 : 2);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const totalPages = Math.ceil(filteredPosts.length / itemsPerPage);

  useEffect(() => {
    if (page >= totalPages && totalPages > 0) {
      setPage(totalPages - 1);
    }
  }, [totalPages, page]);

  const safePage = Math.min(page, Math.max(0, totalPages - 1));
  const currentPosts = filteredPosts.slice(safePage * itemsPerPage, safePage * itemsPerPage + itemsPerPage);

  const goToPage = (next: number) => {
    if (animating) return;
    setAnimating(true);
    setTimeout(() => {
      setPage(next);
      setAnimating(false);
    }, 320);
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (totalPages <= 1) return;
    timerRef.current = setInterval(() => {
      setPage((prev) => (prev + 1) % totalPages);
    }, AUTOPLAY_MS);
  };

  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages]);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "200px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!filteredPosts.length) return null;

  return (
    <section ref={sectionRef} className={`${styles.rowSection} ${visible ? styles.rowVisible : ""}`}>
      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <span className={styles.eyebrow}>LIVE EVENTS</span>
          <h2>{title}</h2>
        </div>

        <div className={styles.headerActions}>
          {ctaText && ctaLink ? (
            <Link href={ctaLink} className={styles.ctaLink}>
              {ctaText} <span className={styles.arrow}>→</span>
            </Link>
          ) : null}
        </div>
      </div>

      <div className={`${styles.eventsGrid} ${animating ? styles.gridFading : ""}`}>
        {currentPosts.map((post, index) => (
          <div key={`${page}-${post.id}`} className={styles.cardItem} style={{ animationDelay: `${index * 80}ms` }}>
            <EventCard
              post={post}
              categories={categories}
              onPlay={() => onPlayPost(post)}
              aspectVariant="landscape"
            />
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className={styles.dots}>
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              className={`${styles.dot} ${i === page ? styles.dotActive : ""}`}
              onClick={() => { goToPage(i); startTimer(); }}
              aria-label={`Σελίδα ${i + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
