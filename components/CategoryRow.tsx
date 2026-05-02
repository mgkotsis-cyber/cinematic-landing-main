"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Post, WPCategory } from "@/types/wordpress";
import GlassPostCard from "./GlassPostCard";
import styles from "./CategoryRow.module.css";

interface CategoryRowProps {
  category: WPCategory;
  posts: Post[];
  categories: WPCategory[];
  onPlayPost: (post: Post) => void;
}

export default function CategoryRow({
  category,
  posts,
  categories,
  onPlayPost,
}: CategoryRowProps) {
  const [visible, setVisible] = useState(false);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const updateScrollState = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    if (maxScroll <= 2) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }

    setCanScrollPrev(scroller.scrollLeft > 4);
    setCanScrollNext(scroller.scrollLeft < maxScroll - 4);
  }, []);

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
      { threshold: 0.15 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    updateScrollState();
  }, [posts.length, updateScrollState]);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const onScroll = () => updateScrollState();
    scroller.addEventListener("scroll", onScroll, { passive: true });

    const resizeObserver = new ResizeObserver(() => updateScrollState());
    resizeObserver.observe(scroller);

    return () => {
      scroller.removeEventListener("scroll", onScroll);
      resizeObserver.disconnect();
    };
  }, [updateScrollState]);

  const scrollByCardStep = (direction: "prev" | "next") => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const step = Math.max(220, Math.floor(scroller.clientWidth * 0.82));
    scroller.scrollBy({ left: direction === "next" ? step : -step, behavior: "smooth" });
  };

  return (
    <section
      ref={sectionRef}
      className={`${styles.rowSection} ${visible ? styles.rowVisible : ""}`}
      data-accent={category.slug}
    >
      <div className={styles.header}>
        <h2>{category.name}</h2>
        {canScrollPrev || canScrollNext ? (
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => scrollByCardStep("prev")}
              disabled={!canScrollPrev}
              aria-label={`Προηγούμενα ${category.name}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M15 6L9 12L15 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <button
              type="button"
              className={styles.controlBtn}
              onClick={() => scrollByCardStep("next")}
              disabled={!canScrollNext}
              aria-label={`Επόμενα ${category.name}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M9 6L15 12L9 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ) : null}
      </div>
      {posts.length ? (
        <div ref={scrollerRef} className={styles.rowScroller}>
          {posts.map((post, index) => (
            <div key={post.id} className={styles.cardItem} style={{ animationDelay: `${index * 70}ms` }}>
              <GlassPostCard post={post} categories={categories} onPlay={() => onPlayPost(post)} />
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.emptyRow}>Δεν υπάρχουν ακόμα διαθέσιμα άρθρα σε αυτή την κατηγορία.</div>
      )}
    </section>
  );
}

