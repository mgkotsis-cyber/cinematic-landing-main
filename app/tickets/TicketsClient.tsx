"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Post, WPCategory } from "@/types/wordpress";
import { getFeaturedImage, getTicketCta, toPlainText, decodeUnicode } from "@/lib/post-utils";
import ScrollReveal from "@/components/ScrollReveal";
import Hero from "@/components/Hero";
import EventsCalendar from "./EventsCalendar";
import styles from "./TicketsClient.module.css";

interface TicketsClientProps {
    posts: Post[];
    categories: WPCategory[];
}

type Filter = "all" | "now" | "upcoming";
type ViewMode = "timeline" | "calendar";
type TimingType = "live" | "upcoming" | "past" | "undated";

interface MonthGroup {
    key: string;
    label: string;
    posts: Post[];
}

interface TimelineSection {
    key: TimingType;
    label: string;
    posts: Post[];
    months: MonthGroup[];
}

interface EventTiming {
    type: TimingType;
    start: Date | null;
    end: Date | null;
    sortValue: number;
}

const FILTER_OPTIONS: Array<{ value: Filter; label: string }> = [
    { value: "all", label: "Όλες" },
    { value: "now", label: "Τρέχουσες" },
    { value: "upcoming", label: "Προσεχώς" },
];

function parseEventDate(value?: string): Date | null {
    if (!value) return null;

    const normalized = value.trim();
    const dateOnlyMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dateOnlyMatch) {
        const [, year, month, day] = dateOnlyMatch;
        return new Date(Number(year), Number(month) - 1, Number(day), 12);
    }

    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return null;

    return parsed;
}

function parseFilter(value: string | null): Filter {
    return value === "now" || value === "upcoming" ? value : "all";
}

function parseViewMode(value: string | null): ViewMode {
    return value === "calendar" ? "calendar" : "timeline";
}

function hasExplicitTime(value?: string): boolean {
    return Boolean(value && /(?:T|\s)\d{1,2}:\d{2}/.test(value));
}

function isSameDay(a: Date, b: Date): boolean {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

function capitalizeFirst(value: string): string {
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function formatDateChip(date: Date | null) {
    if (!date) return null;

    return {
        weekday: new Intl.DateTimeFormat("el-GR", { weekday: "short" })
            .format(date)
            .replace(/\./g, "")
            .toUpperCase(),
        day: date.getDate(),
        month: new Intl.DateTimeFormat("el-GR", { month: "short" })
            .format(date)
            .replace(/\./g, ""),
    };
}

function formatScheduleLine(start: Date | null, rawStart?: string): string {
    if (!start) return "Ημερομηνία θα ανακοινωθεί";

    const dateLabel = capitalizeFirst(
        new Intl.DateTimeFormat("el-GR", {
            weekday: "short",
            day: "numeric",
            month: "short",
        })
            .format(start)
            .replace(/\./g, "")
    );

    if (!hasExplicitTime(rawStart)) return dateLabel;

    const timeLabel = new Intl.DateTimeFormat("el-GR", {
        hour: "2-digit",
        minute: "2-digit",
    }).format(start);

    return `${dateLabel} • ${timeLabel}`;
}

function formatRangeLine(start: Date | null, end: Date | null): string | null {
    if (!start || !end || isSameDay(start, end)) return null;

    const startLabel = new Intl.DateTimeFormat("el-GR", {
        day: "numeric",
        month: "short",
    })
        .format(start)
        .replace(/\./g, "");

    const endLabel = new Intl.DateTimeFormat("el-GR", {
        day: "numeric",
        month: "short",
    })
        .format(end)
        .replace(/\./g, "");

    return `Διάρκεια ${startLabel} - ${endLabel}`;
}

function formatResultsLabel(count: number): string {
    return `${count} ${count === 1 ? "εκδήλωση" : "εκδηλώσεις"}`;
}

function getEventTiming(post: Post, now: Date): EventTiming {
    const rawStatus = (post.event?.status || "").toLowerCase();
    const isExplicitlyActive =
        rawStatus === "active" || rawStatus.includes("playing") || rawStatus.includes("live");
    const isExplicitlyInactive = rawStatus === "inactive";

    const start = parseEventDate(post.event?.startDate || post.date);
    const parsedEnd = parseEventDate(post.event?.endDate);
    const end = parsedEnd && start && parsedEnd < start ? start : parsedEnd || start;
    const fallbackSortValue = parseEventDate(post.date)?.getTime() || 0;

    const isLive =
        isExplicitlyActive || Boolean(start && start <= now && (!end || end >= now) && !isExplicitlyInactive);
    const isUpcoming = Boolean(start && start > now && !isExplicitlyInactive);
    const isPast = Boolean((end && end < now) || (isExplicitlyInactive && start && start <= now));

    if (isUpcoming) {
        return {
            type: "upcoming",
            start,
            end,
            sortValue: start?.getTime() || fallbackSortValue,
        };
    }

    if (isLive) {
        return {
            type: "live",
            start,
            end,
            sortValue: start?.getTime() || fallbackSortValue,
        };
    }

    if (isPast) {
        return {
            type: "past",
            start,
            end,
            sortValue: end?.getTime() || start?.getTime() || fallbackSortValue,
        };
    }

    return {
        type: "undated",
        start,
        end,
        sortValue: start?.getTime() || fallbackSortValue,
    };
}

function comparePreparedPosts(a: { post: Post; timing: EventTiming }, b: { post: Post; timing: EventTiming }) {
    const rank: Record<TimingType, number> = {
        live: 0,
        upcoming: 1,
        past: 2,
        undated: 3,
    };

    if (rank[a.timing.type] !== rank[b.timing.type]) {
        return rank[a.timing.type] - rank[b.timing.type];
    }

    if (a.timing.type === "past" || a.timing.type === "undated") {
        return b.timing.sortValue - a.timing.sortValue;
    }

    return a.timing.sortValue - b.timing.sortValue;
}

function buildMonthGroups(posts: Post[]): MonthGroup[] {
    const groups = new Map<string, Post[]>();

    for (const post of posts) {
        const date = parseEventDate(post.event?.startDate || post.date);
        const key = date
            ? `${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}`
            : "unknown";

        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(post);
    }

    return Array.from(groups.entries()).map(([key, groupPosts]) => {
        if (key === "unknown") {
            return {
                key,
                label: "Χωρίς ημερομηνία",
                posts: groupPosts,
            };
        }

        const [year, monthIndex] = key.split("-");
        const labelDate = new Date(Number(year), Number(monthIndex), 1);
        const label = capitalizeFirst(
            labelDate.toLocaleString("el-GR", {
                month: "long",
                year: "numeric",
            })
        );

        return { key, label, posts: groupPosts };
    });
}

export default function TicketsClient({ posts, categories }: TicketsClientProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const searchParamString = searchParams.toString();

    const [filter, setFilter] = useState<Filter>(() => parseFilter(searchParams.get("filter")));
    const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "");
    const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") || "all");
    const [selectedLocation, setSelectedLocation] = useState(() => searchParams.get("location") || "all");
    const [viewMode, setViewMode] = useState<ViewMode>(() => parseViewMode(searchParams.get("view")));

    const deferredSearchQuery = useDeferredValue(searchQuery.trim().toLowerCase());

    useEffect(() => {
        setFilter(parseFilter(searchParams.get("filter")));
        setSearchQuery(searchParams.get("q") || "");
        setSelectedCategory(searchParams.get("category") || "all");
        setSelectedLocation(searchParams.get("location") || "all");
        setViewMode(parseViewMode(searchParams.get("view")));
    }, [searchParamString, searchParams]);

    useEffect(() => {
        const params = new URLSearchParams();
        const trimmedSearch = searchQuery.trim();

        if (trimmedSearch) params.set("q", trimmedSearch);
        if (filter !== "all") params.set("filter", filter);
        if (selectedCategory !== "all") params.set("category", selectedCategory);
        if (selectedLocation !== "all") params.set("location", selectedLocation);
        if (viewMode !== "timeline") params.set("view", viewMode);

        const nextQuery = params.toString();
        if (nextQuery === searchParamString) return;

        router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
    }, [
        filter,
        pathname,
        router,
        searchParamString,
        searchQuery,
        selectedCategory,
        selectedLocation,
        viewMode,
    ]);

    const categoryMap = useMemo(() => {
        return new Map(categories.map((category) => [category.id, category]));
    }, [categories]);

    const availableLocations = useMemo(() => {
        const locations = new Set<string>();
        posts.forEach((post) => {
            if (post.event?.location?.trim()) {
                locations.add(decodeUnicode(post.event.location.trim()));
            }
        });
        return Array.from(locations).sort((a, b) => a.localeCompare(b, "el-GR"));
    }, [posts]);

    const filteredPosts = useMemo(() => {
        const now = new Date();

        return posts
            .map((post) => ({ post, timing: getEventTiming(post, now) }))
            .filter(({ post, timing }) => {
                const title = toPlainText(post.title.rendered).toLowerCase();
                const excerpt = toPlainText(post.excerpt.rendered).toLowerCase();
                if (deferredSearchQuery && !title.includes(deferredSearchQuery) && !excerpt.includes(deferredSearchQuery)) {
                    return false;
                }

                if (selectedCategory !== "all" && !post.categories.includes(Number(selectedCategory))) {
                    return false;
                }

                if (selectedLocation !== "all" && post.event?.location !== selectedLocation) {
                    return false;
                }

                if (filter === "now") return timing.type === "live";
                if (filter === "upcoming") return timing.type === "upcoming";

                return true;
            })
            .sort(comparePreparedPosts)
            .map(({ post }) => post);
    }, [deferredSearchQuery, filter, posts, selectedCategory, selectedLocation]);

    const timelineSections = useMemo<TimelineSection[]>(() => {
        const grouped = new Map<TimingType, Post[]>();

        filteredPosts.forEach((post) => {
            const timing = getEventTiming(post, new Date());
            if (!grouped.has(timing.type)) grouped.set(timing.type, []);
            grouped.get(timing.type)!.push(post);
        });

        const labels: Record<TimingType, string> = {
            live: "Παίζεται τώρα",
            upcoming: "Προσεχώς",
            past: "Ολοκληρώθηκαν πρόσφατα",
            undated: "Χωρίς ημερομηνία",
        };

        const order: TimingType[] = ["live", "upcoming", "past", "undated"];

        return order
            .map((key) => {
                const sectionPosts = grouped.get(key) || [];
                return {
                    key,
                    label: labels[key],
                    posts: sectionPosts,
                    months: buildMonthGroups(sectionPosts),
                };
            })
            .filter((section) => section.posts.length > 0);
    }, [filteredPosts]);

    const hasActiveControls =
        filter !== "all" ||
        searchQuery.trim().length > 0 ||
        selectedCategory !== "all" ||
        selectedLocation !== "all" ||
        viewMode !== "timeline";

    const resetControls = () => {
        setFilter("all");
        setSearchQuery("");
        setSelectedCategory("all");
        setSelectedLocation("all");
        setViewMode("timeline");
    };

    const splitPosts = useMemo(() => {
        const now = new Date();
        const upcoming: Post[] = [];
        const past: Post[] = [];
        
        filteredPosts.forEach(post => {
            const timing = getEventTiming(post, now);
            if (timing.type === "past") {
                past.push(post);
            } else {
                upcoming.push(post);
            }
        });

        // Sort past events descending (most recent first)
        past.sort((a, b) => {
            const tA = getEventTiming(a, now).start?.getTime() || 0;
            const tB = getEventTiming(b, now).start?.getTime() || 0;
            return tB - tA;
        });
        
        return { upcoming, past };
    }, [filteredPosts]);

    const pastScrollerRef = useRef<HTMLDivElement>(null);
    const [canScrollPastPrev, setCanScrollPastPrev] = useState(false);
    const [canScrollPastNext, setCanScrollPastNext] = useState(false);

    const updatePastScrollState = useCallback(() => {
        const scroller = pastScrollerRef.current;
        if (!scroller) return;
        const maxScroll = scroller.scrollWidth - scroller.clientWidth;
        setCanScrollPastPrev(scroller.scrollLeft > 4);
        setCanScrollPastNext(scroller.scrollLeft < maxScroll - 4);
    }, []);

    useEffect(() => {
        const scroller = pastScrollerRef.current;
        if (!scroller) return;
        scroller.addEventListener("scroll", updatePastScrollState, { passive: true });
        updatePastScrollState();
        window.addEventListener("resize", updatePastScrollState);
        return () => {
            scroller.removeEventListener("scroll", updatePastScrollState);
            window.removeEventListener("resize", updatePastScrollState);
        };
    }, [updatePastScrollState, splitPosts.past]);

    const scrollPast = (dir: "prev" | "next") => {
        const scroller = pastScrollerRef.current;
        if (!scroller) return;
        const step = scroller.clientWidth * 0.8;
        scroller.scrollBy({ left: dir === "next" ? step : -step, behavior: "smooth" });
    };



    // This-week bounds (Mon 00:00 → Sun 23:59)
    const thisWeekPosts = useMemo(() => {
        const now = new Date();
        const day = now.getDay(); // 0=Sun
        const diffToMon = day === 0 ? -6 : 1 - day;
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() + diffToMon);
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        return splitPosts.upcoming.filter((post) => {
            const timing = getEventTiming(post, now);
            if (!timing.start) return false;
            return timing.start >= weekStart && timing.start <= weekEnd;
        });
    }, [splitPosts.upcoming]);

    const thisWeekIds = useMemo(() => new Set(thisWeekPosts.map((p) => p.id)), [thisWeekPosts]);

    const monthGroups = useMemo(() => {
        const rest = splitPosts.upcoming.filter((p) => !thisWeekIds.has(p.id));
        return buildMonthGroups(rest);
    }, [splitPosts.upcoming, thisWeekIds]);

    const pastPosts = splitPosts.past;

    const heroPosts = useMemo(() => {
        const now = new Date();
        return posts
            .map((post) => ({ post, timing: getEventTiming(post, now) }))
            .filter(({ timing }) => timing.type === "live" || timing.type === "upcoming")
            .sort(comparePreparedPosts)
            .map(({ post }) => post)
            .slice(0, 5);
    }, [posts]);

    let cardIndex = 0;

    return (
        <div className={styles.wrapper}>
            {heroPosts.length > 0 && (
                <Hero 
                    posts={heroPosts} 
                    categories={categories} 
                    variant="tickets" 
                    forcedCategoryLabel="ΕΠΟΜΕΝΑ EVENTS" 
                />
            )}
            <section className={styles.gridSection}>
                <div className={styles.header}>
                    <span className={styles.eyebrow}>LIVE AGENDA</span>
                    <h2>Πρόγραμμα και Εισιτήρια</h2>
                    <p>
                        Βρες τι παίζεται τώρα, τι έρχεται σύντομα και κλείσε εισιτήρια με
                        πιο γρήγορο scan σε ημερομηνία, venue και διαθέσιμες παραστάσεις.
                    </p>
                </div>

                <div className={styles.toolbar}>
                    <div className={styles.toolbarMain}>
                        <div className={styles.searchWrap}>
                            <div className={styles.searchIconLeft}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="11" cy="11" r="8" />
                                    <path d="m21 21-4.3-4.3" />
                                </svg>
                                <div className={styles.searchSeparator} />
                            </div>
                            <input
                                type="text"
                                placeholder="Αναζήτηση..."
                                className={styles.searchInput}
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                aria-label="Αναζήτηση εκδήλωσης"
                            />
                        </div>

                        <div className={styles.dropdowns}>
                            <select
                                className={styles.select}
                                value={selectedCategory}
                                onChange={(event) => setSelectedCategory(event.target.value)}
                                aria-label="Φιλτράρισμα ανά κατηγορία"
                            >
                                <option value="all">Όλες οι κατηγορίες</option>
                                {categories
                                    .filter(category => {
                                        const name = category.name.toLowerCase();
                                        return !["podcast", "podcasts", "games", "tv"].includes(name);
                                    })
                                    .map((category) => (
                                        <option key={category.id} value={category.id.toString()}>
                                            {category.name}
                                        </option>
                                    ))}
                            </select>

                            {availableLocations.length > 0 ? (
                                <select
                                    className={styles.select}
                                    value={selectedLocation}
                                    onChange={(event) => setSelectedLocation(event.target.value)}
                                    aria-label="Φιλτράρισμα ανά τοποθεσία"
                                >
                                    <option value="all">Όλες οι τοποθεσίες</option>
                                    {availableLocations.map((location) => (
                                        <option key={location} value={location}>
                                            {location}
                                        </option>
                                    ))}
                                </select>
                            ) : null}
                        </div>
                    </div>

                    <div className={styles.toolbarFooter}>
                        <div className={styles.filterChips} role="group" aria-label="Φίλτρα εκδηλώσεων">
                            {FILTER_OPTIONS.map(({ value, label }) => (
                                <button
                                    key={value}
                                    className={`${styles.chip} ${filter === value ? styles.chipActive : ""}`}
                                    onClick={() => setFilter(value)}
                                    aria-pressed={filter === value}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className={styles.toolbarAside}>
                            <span className={styles.resultsMeta}>{formatResultsLabel(filteredPosts.length)}</span>

                            <div className={styles.viewToggle} role="group" aria-label="Προβολή">
                                <button
                                    className={`${styles.toggleBtn} ${viewMode === "timeline" ? styles.toggleActive : ""}`}
                                    onClick={() => setViewMode("timeline")}
                                    aria-pressed={viewMode === "timeline"}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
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
                                        <line x1="8" y1="6" x2="21" y2="6" />
                                        <line x1="8" y1="12" x2="21" y2="12" />
                                        <line x1="8" y1="18" x2="21" y2="18" />
                                        <line x1="3" y1="6" x2="3.01" y2="6" />
                                        <line x1="3" y1="12" x2="3.01" y2="12" />
                                        <line x1="3" y1="18" x2="3.01" y2="18" />
                                    </svg>
                                    <span className={styles.toggleLabel}>Λίστα</span>
                                </button>
                                <button
                                    className={`${styles.toggleBtn} ${viewMode === "calendar" ? styles.toggleActive : ""}`}
                                    onClick={() => setViewMode("calendar")}
                                    aria-pressed={viewMode === "calendar"}
                                >
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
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
                                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                        <line x1="16" y1="2" x2="16" y2="6" />
                                        <line x1="8" y1="2" x2="8" y2="6" />
                                        <line x1="3" y1="10" x2="21" y2="10" />
                                    </svg>
                                    <span className={styles.toggleLabelLong}>Ημερολόγιο</span>
                                    <span className={styles.toggleLabelShort}>Ημερ.</span>
                                </button>
                            </div>

                            {hasActiveControls ? (
                                <button className={styles.resetBtn} onClick={resetControls}>
                                    Καθαρισμός φίλτρων
                                </button>
                            ) : null}
                        </div>
                    </div>
                </div>

                {viewMode === "calendar" ? (
                    <EventsCalendar posts={filteredPosts} categories={categories} />
                ) : filteredPosts.length === 0 ? (
                    <div className={styles.emptyCard}>
                        <div className={styles.emptyIcon}>
                            <svg
                                width="48"
                                height="48"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                                <path d="M13 5v2" />
                                <path d="M13 17v2" />
                                <path d="M13 11v2" />
                            </svg>
                        </div>
                        <h3 className={styles.emptyTitle}>Δεν βρέθηκαν εκδηλώσεις</h3>
                        <p className={styles.emptyText}>
                            Δοκίμασε να αλλάξεις τα φίλτρα ή την αναζήτηση για να εμφανιστούν
                            περισσότερα αποτελέσματα.
                        </p>
                        <button className={styles.emptyBtn} onClick={resetControls}>
                            Επαναφορά φίλτρων
                        </button>
                    </div>
                ) : (
                    <div className={styles.gridContainer}>

                        {/* ── Αυτή την εβδομάδα ── */}
                        {thisWeekPosts.length > 0 && (
                            <div className={styles.monthGroup}>
                                <h3 className={styles.monthHeadingLabel}>Αυτή την εβδομάδα</h3>
                                <div className={styles.thisWeekGrid}>
                                    {thisWeekPosts.map((post) => {
                                        const ticketCta = getTicketCta(post);
                                        if (!ticketCta) return null;
                                        const timing = getEventTiming(post, new Date());
                                        const image = getFeaturedImage(post);
                                        const title = toPlainText(post.title.rendered);
                                        const location = post.event?.location?.trim() || "";
                                        const scheduleLine = formatScheduleLine(timing.start, post.event?.startDate || post.date);
                                        const delay = cardIndex * 70;
                                        cardIndex += 1;
                                        return (
                                            <div key={post.id} className={styles.cardItem}>
                                                <ScrollReveal delay={delay}>
                                                    <article className={styles.ticketCard} style={{ opacity: timing.type === "past" ? 0.6 : 1, "--card-image": `url(${image})` } as React.CSSProperties}>
                                                        <div className={styles.cardImageWrap}>
                                                            {image ? (
                                                                <Image src={image} alt={title} fill sizes="(max-width: 640px) 100vw, 50vw" className={styles.image} />
                                                            ) : (
                                                                <div className={styles.placeholder} />
                                                            )}
                                                            <div className={styles.cardImageOverlay} />
                                                        </div>
                                                        <div className={styles.cardBody}>
                                                            <h4 className={styles.cardTitle}>{title}</h4>
                                                            <h3 className={styles.cardDate}>{scheduleLine}</h3>
                                                            {location && (() => {
                                                                const parts = location.split("/").map((p: string) => p.trim());
                                                                return (
                                                                    <div className={styles.cardLocation}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                                                                <circle cx="12" cy="10" r="3"></circle>
                                                                            </svg>
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 800, fontSize: '1em' }}>{decodeUnicode(parts[0])}</span>
                                                                        </div>
                                                                        {parts[1] && (
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 600, fontSize: '0.85em' }}>{decodeUnicode(parts[1])}</span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })()}
                                                            {timing.type !== "past" && ticketCta ? (
                                                                <a href={ticketCta.url} target="_blank" rel="noopener noreferrer" className={styles.cardTicketBtn}>
                                                                    {ticketCta.label || "Εισιτήρια"}
                                                                </a>
                                                            ) : timing.type === "past" ? (
                                                                <span className={styles.cardTicketBtn} style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', cursor: 'not-allowed' }}>Ολοκληρώθηκε</span>
                                                            ) : null}
                                                        </div>
                                                    </article>
                                                </ScrollReveal>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* ── Ανά μήνα ── */}
                        {monthGroups.map((group) => (
                            <div key={group.key} className={styles.monthGroup}>
                                <h3 className={styles.monthHeadingLabel}>{group.label}</h3>
                                <div className={styles.ticketsGrid}>
                                    {group.posts.map((post) => {
                                        const ticketCta = getTicketCta(post);
                                        if (!ticketCta) return null;
                                        const timing = getEventTiming(post, new Date());
                                        const image = getFeaturedImage(post);
                                        const title = toPlainText(post.title.rendered);
                                        const location = post.event?.location?.trim() || "";
                                        const scheduleLine = formatScheduleLine(timing.start, post.event?.startDate || post.date);
                                        const delay = cardIndex * 70;
                                        cardIndex += 1;
                                        return (
                                            <div key={post.id} className={styles.cardItem}>
                                                <ScrollReveal delay={delay}>
                                                    <article className={styles.ticketCard} style={{ opacity: timing.type === "past" ? 0.6 : 1, "--card-image": `url(${image})` } as React.CSSProperties}>
                                                        <div className={styles.cardImageWrap}>
                                                            {image ? (
                                                                <Image src={image} alt={title} fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" className={styles.image} />
                                                            ) : (
                                                                <div className={styles.placeholder} />
                                                            )}
                                                            <div className={styles.cardImageOverlay} />
                                                        </div>
                                                        <div className={styles.cardBody}>
                                                            <h4 className={styles.cardTitle}>{title}</h4>
                                                            <h3 className={styles.cardDate}>{scheduleLine}</h3>
                                                            {location && (() => {
                                                                const parts = location.split("/").map((p: string) => p.trim());
                                                                return (
                                                                    <div className={styles.cardLocation}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                                                                <circle cx="12" cy="10" r="3"></circle>
                                                                            </svg>
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 800, fontSize: '1em' }}>{decodeUnicode(parts[0])}</span>
                                                                        </div>
                                                                        {parts[1] && (
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 600, fontSize: '0.85em' }}>{decodeUnicode(parts[1])}</span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })()}
                                                            {timing.type !== "past" && ticketCta ? (
                                                                <a href={ticketCta.url} target="_blank" rel="noopener noreferrer" className={styles.cardTicketBtn}>
                                                                    {ticketCta.label || "Εισιτήρια"}
                                                                </a>
                                                            ) : timing.type === "past" ? (
                                                                <span className={styles.cardTicketBtn} style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', cursor: 'not-allowed' }}>Ολοκληρώθηκε</span>
                                                            ) : null}
                                                        </div>
                                                    </article>
                                                </ScrollReveal>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}

                        {/* ── Ολοκληρώθηκαν ── */}
                        {pastPosts.length > 0 && (
                            <div className={styles.pastWrapper}>
                                <div className={styles.pastHeader}>
                                    <h3 className={styles.monthHeadingLabel}>Ολοκληρώθηκαν πρόσφατα</h3>
                                    <div className={styles.pastControls}>
                                        <button 
                                            onClick={() => scrollPast("prev")} 
                                            className={`${styles.scrollBtn} ${!canScrollPastPrev ? styles.scrollBtnDisabled : ""}`}
                                            disabled={!canScrollPastPrev}
                                        >
                                            ‹
                                        </button>
                                        <button 
                                            onClick={() => scrollPast("next")} 
                                            className={`${styles.scrollBtn} ${!canScrollPastNext ? styles.scrollBtnDisabled : ""}`}
                                            disabled={!canScrollPastNext}
                                        >
                                            ›
                                        </button>
                                    </div>
                                </div>
                                <div className={styles.pastScroller} ref={pastScrollerRef}>
                                    {pastPosts.map((post) => {
                                        const ticketCta = getTicketCta(post);
                                        const timing = getEventTiming(post, new Date());
                                        const image = getFeaturedImage(post);
                                        const title = toPlainText(post.title.rendered);
                                        const location = post.event?.location?.trim() || "";
                                        const scheduleLine = formatScheduleLine(timing.start, post.event?.startDate || post.date);
                                        const delay = cardIndex * 70;
                                        cardIndex += 1;
                                        return (
                                            <div key={post.id} className={styles.pastCardWrapper}>
                                                <ScrollReveal delay={delay}>
                                                    <article className={styles.ticketCard} style={{ opacity: 0.6, "--card-image": `url(${image})` } as React.CSSProperties}>
                                                        <div className={styles.cardImageWrap}>
                                                            {image ? (
                                                                <Image src={image} alt={title} fill sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" className={styles.image} />
                                                            ) : (
                                                                <div className={styles.placeholder} />
                                                            )}
                                                            <div className={styles.cardImageOverlay} />
                                                        </div>
                                                        <div className={styles.cardBody}>
                                                            <h4 className={styles.cardTitle}>{title}</h4>
                                                            <h3 className={styles.cardDate}>{scheduleLine}</h3>
                                                            {location && (() => {
                                                                const parts = location.split("/").map((p: string) => p.trim());
                                                                return (
                                                                    <div className={styles.cardLocation}>
                                                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}>
                                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                                                                                <circle cx="12" cy="10" r="3"></circle>
                                                                            </svg>
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 800, fontSize: '1em' }}>{decodeUnicode(parts[0])}</span>
                                                                        </div>
                                                                        {parts[1] && (
                                                                            <span style={{ lineHeight: 1.3, fontWeight: 600, fontSize: '0.85em' }}>{decodeUnicode(parts[1])}</span>
                                                                        )}
                                                                    </div>
                                                                );
                                                            })()}
                                                            <span className={styles.cardTicketBtn} style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)', cursor: 'not-allowed' }}>Ολοκληρώθηκε</span>
                                                        </div>
                                                    </article>
                                                </ScrollReveal>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}
