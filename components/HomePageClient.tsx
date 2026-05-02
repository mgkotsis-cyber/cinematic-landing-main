"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Post, WPCategory, Tour } from "@/types/wordpress";
import Hero from "./Hero";
import CategoryRow from "./CategoryRow";
import EventsCarousel from "./EventsCarousel";
import PostModal from "./PostModal";
import styles from "./HomePageClient.module.css";

interface HomePageClientProps {
  posts: Post[];
  rows: Array<{
    category: WPCategory;
    posts: Post[];
  }>;
  tours: Tour[];
}

export default function HomePageClient({ posts, rows, tours }: HomePageClientProps) {
  const categories = rows.map((row) => row.category);
  const [openPost, setOpenPost] = useState<Post | null>(null);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const heroPosts = useMemo(() => posts, [posts]);
  const contentRows = useMemo(() => rows, [rows]);

  const eventsPosts = useMemo(() => {
    const today = new Date();
    const livePosts = [...posts]
      .filter((post) => {
        const startStr = post.event?.startDate;
        const statusStr = post.event?.status || "";
        const normalizedStatus = statusStr.toLowerCase();
        const isExplicitlyActive =
          normalizedStatus === "active" ||
          normalizedStatus.includes("playing") ||
          normalizedStatus.includes("live");
        const isExplicitlyInactive = normalizedStatus === "inactive";

        if (!startStr) return isExplicitlyActive;

        const start = new Date(startStr);
        const endStr = post.event?.endDate;
        const end = endStr ? new Date(endStr) : null;
        const isPlayingNow = start <= today && (end ? end >= today : true);
        const isUpcoming = start > today;

        return isExplicitlyActive || (!isExplicitlyInactive && (isPlayingNow || isUpcoming));
      })
      .sort((a, b) => {
        const aDate = new Date(a.event?.startDate || a.date).getTime();
        const bDate = new Date(b.event?.startDate || b.date).getTime();
        return aDate - bDate;
      })
      .slice(0, 2);

    const mappedTours: any[] = (tours || []).map(tour => {
      let dates: any[] = [];
      try { dates = JSON.parse(tour.meta?.tourDates || '[]'); } catch(e){}
      
      const isPast = dates.length > 0 && dates.every(d => new Date(d.date).getTime() < new Date().setHours(0,0,0,0));
      
      let loc = "Περιοδεία";
      if (dates.length > 0) {
        const first = new Date(dates[0].date).toLocaleDateString("el-GR", { day: "numeric", month: "short" });
        const last = new Date(dates[dates.length-1].date).toLocaleDateString("el-GR", { day: "numeric", month: "short" });
        loc = `${first} - ${last}`;
      }

      const featuredImage = tour._embedded?.['wp:featuredmedia']?.[0]?.source_url;
      const thumbnailImage = tour.meta?.tourThumbnailImage || featuredImage || "/hybrid-tour-thumbnail.jpg";

      return {
        id: `tour-${tour.id}`,
        isTour: true,
        slug: tour.slug,
        date: tour.date,
        title: tour.title,
        categories: categories.find(c => c.slug === "music") ? [categories.find(c => c.slug === "music")!.id] : [],
        _embedded: {
          "wp:featuredmedia": [
            {
              source_url: thumbnailImage
            }
          ]
        },
        event: {
          status: isPast ? "expired" : "active",
          location: loc,
          startDate: "",
        }
      };
    });

    return mappedTours;
  }, [posts, categories, tours]);

  const openModal = (post: any) => {
    if (post.isTour) {
      router.push(`/tour/${post.slug}`);
    } else {
      setOpenPost(post);
    }
  };
  const closeModal = () => setOpenPost(null);

  return (
    <>
      <Hero posts={heroPosts} onPlay={openModal} categories={categories} />
      <div className={styles.rowsShell}>
        {mounted && eventsPosts.length > 0 && (
          <EventsCarousel
            title="Πρόγραμμα και Εισιτήρια"
            posts={eventsPosts}
            categories={categories}
            onPlayPost={openModal}
            ctaText="Δες όλα τα events"
            ctaLink="/tickets"
          />
        )}
        {contentRows.map((row) => (
          <CategoryRow
            key={row.category.id}
            category={row.category}
            posts={row.posts}
            categories={categories}
            onPlayPost={openModal}
          />
        ))}
      </div>

      {openPost && (
        <PostModal
          post={openPost}
          categories={categories}
          onClose={closeModal}
        />
      )}
    </>
  );
}
