"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Post } from "@/types/wordpress";
import { getFeaturedImage, toPlainText } from "@/lib/post-utils";
import styles from "./Navbar.module.css";

export interface NavItem {
  label: string;
  href: string;
}

const defaultItems: NavItem[] = [
  { label: "Music", href: "/category/music" },
  { label: "Cinema", href: "/category/cinema" },
  { label: "TV", href: "/category/tv" },
  { label: "Theater", href: "/category/theater" },
  { label: "Night Life", href: "/category/nightlife" },
  { label: "Food", href: "/category/food" },
  { label: "Games", href: "/category/games" },
  { label: "Podcasts", href: "/podcasts" },
];

const LOCAL_SEARCH_ENDPOINT = "/api/search?q=";
const QUICK_SUGGESTIONS = ["Music", "Nightlife", "Cinema", "Podcasts", "Food"];

interface NavbarProps {
  items?: NavItem[];
}

export default function Navbar({ items = defaultItems }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Post[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const lastScrollY = useRef(0);
  const searchOverlayRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;

    const nextQuery = query.trim();
    if (nextQuery.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`${LOCAL_SEARCH_ENDPOINT}${encodeURIComponent(nextQuery)}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          setResults([]);
          return;
        }

        const payload = (await response.json()) as { posts?: Post[] };
        setResults(payload.posts ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 170);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, searchOpen]);

  useEffect(() => {
    if (!menuOpen && !searchOpen) return;

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
        setSelectedPost(null);
      }
    };

    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen || searchOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 1024) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY;
      setIsScrolled(currentY > 10);

      const nearBottom =
        currentY + window.innerHeight >= document.documentElement.scrollHeight - 180;

      // Don't hide if menu or search is open
      if (!menuOpen && !searchOpen) {
        if (nearBottom) {
          // At the footer: always keep the top header hidden
          setNavHidden(true);
        } else if (currentY > lastScrollY.current && currentY > 80) {
          setNavHidden(true);
        } else {
          setNavHidden(false);
        }
      }
      lastScrollY.current = currentY;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen, searchOpen]);

  const hasTyped = query.trim().length >= 2;
  const showQuickStart = !hasTyped && !loading;
  const hasSelection = Boolean(selectedPost);
  const resultStatusText = useMemo(() => {
    if (!hasTyped) return "Γράψε τουλάχιστον 2 χαρακτήρες για αναζήτηση.";
    if (loading) return "Αναζήτηση σε εξέλιξη.";
    if (!results.length) return "Δεν βρέθηκαν αποτελέσματα.";
    return `${results.length} αποτελέσματα.`;
  }, [hasTyped, loading, results.length]);

  const onSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const onSearchInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      const nextIndex = (activeIndex + 1) % results.length;
      setActiveIndex(nextIndex);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      const prevIndex = activeIndex <= 0 ? results.length - 1 : activeIndex - 1;
      setActiveIndex(prevIndex);
      return;
    }

    if (event.key === "Enter" && activeIndex >= 0 && results[activeIndex]) {
      event.preventDefault();
      setSearchOpen(false);
      setQuery("");
      router.push(`/posts/${results[activeIndex].slug}`);
    }
  };

  const getCategoryIcon = (item: NavItem) => {
    const s = (item.href.replace(/\/$/, '').split("/").pop() || "").toLowerCase();
    const l = item.label.toLowerCase();
    
    // Music / Vinyl
    if (s.includes("music") || l.includes("μουσ")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" />
          <path d="M7 12a5 5 0 0 1 5-5" /><path d="M12 17a5 5 0 0 1-5-5" />
        </svg>
      );
    }
    // Cinema / Popcorn
    if (s.includes("cinema") || s.includes("σινε") || l.includes("σινε")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 8c.5-2.5-1-4.5-3-4.5s-3.5 2-3.5 4.5" />
          <path d="M9 8c-.5-2.5-1.5-3.5-3-3.5s-2.5 1-2.5 3.5" />
          <path d="M15 8c1.5 0 3-.5 3-3.5s-1-4.5-3-4.5" />
          <path d="M19 8H5l1 13h12l1-13Z" />
          <path d="M12 12.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />
          <path d="M9 8v13" /><path d="M15 8v13" />
        </svg>
      );
    }
    // Theater / Masks
    if (s.includes("theater") || l.includes("θεατ")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13 11a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-3Z" />
          <path d="M4 11h.01" /><path d="M10 11h.01" /><path d="M7 14.5a1.5 1.5 0 0 1-1.5-1" />
          <path d="M23 10a4 4 0 0 0-4-4h-4a4 4 0 0 0-4 4v3a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-3Z" />
          <path d="M14 10h.01" /><path d="M20 10h.01" /><path d="M15.5 13a1.5 1.5 0 0 0 3 0" />
        </svg>
      );
    }
    // Games / App Grid
    if (s.includes("game") || l.includes("παιχν")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect width="12" height="18" x="6" y="3" rx="2" />
          <path d="M9 7h1" /><path d="M12 7h1" /><path d="M15 7h0" />
          <path d="M9 11h1" /><path d="M12 11h1" /><path d="M15 11h0" />
          <path d="M9 15h1" /><path d="M12 15h1" /><path d="M15 15h0" />
          <circle cx="12" cy="19.5" r="0.5" fill="currentColor" />
        </svg>
      );
    }
    // TV
    if (s.includes("tv") || l.includes("τηλ")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="6" rx="2" /><path d="m17 2-5 4-5-4" />
        </svg>
      );
    }
    // Food
    if (s.includes("food") || l.includes("φαγ")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8c0 4.5-4.5 4.5-4.5 4.5M10.5 8s4.5 0 4.5 4.5" />
          <path d="M6 8c0 6 6 6 6 6s6 0 6-6V2h-3v6h-3V2h-3v6H6V2" />
          <path d="M12 14v8" />
        </svg>
      );
    }
    // Podcasts
    if (s.includes("pod") || l.includes("pod")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" x2="12" y1="19" y2="22" /><circle cx="12" cy="12" r="2" />
        </svg>
      );
    }
    // Nightlife
    if (s.includes("night") || l.includes("νυχ")) {
      return (
        <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 22h2" /><path d="M5 2h14l-2 11H7L5 2Z" /><path d="M12 13v9" />
        </svg>
      );
    }

    // Default
    return (
      <svg className={styles.tabIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><path d="M12 8v8" /><path d="M8 12h8" />
      </svg>
    );
  };

  useEffect(() => {
    if (!searchOpen) {
      setSelectedPost(null);
      return;
    }

    if (!selectedPost) return;
    if (!results.some((post) => post.id === selectedPost.id)) {
      setSelectedPost(null);
    }
  }, [searchOpen, results, selectedPost]);

  useEffect(() => {
    setActiveIndex(-1);
  }, [query, results.length, searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;

    const overlay = searchOverlayRef.current;
    if (!overlay) return;

    const getFocusable = () =>
      Array.from(
        overlay.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => !element.hasAttribute("disabled") && element.tabIndex !== -1);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;

      const focusable = getFocusable();
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    overlay.addEventListener("keydown", onKeyDown);
    const rafId = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      overlay.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen]);

  return (
    <header className={`${styles.navbarWrap} ${navHidden ? styles.navbarHidden : ""}`}>
      <nav className={`${styles.navbar} ${isScrolled ? styles.navbarScrolled : ""}`} aria-label="Κύρια πλοήγηση">
        <Link href="/" className={styles.brand}>
          <img className={styles.brandLogo} src="/logo-horizontal.svg" alt="Entertainer" />
        </Link>
        <div className={styles.linksDesktop}>
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`${styles.link} ${pathname === item.href ? styles.linkActive : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </div>
        <div className={styles.actionsDesktop}>
          <Link href="/tickets" className={styles.ticketBtnDesktop} aria-label="Εισιτήρια" title="Εισιτήρια">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
              <path d="M13 5v2" />
              <path d="M13 17v2" />
              <path d="M13 11v2" />
            </svg>
            Εισιτήρια
          </Link>
          <button
            className={styles.searchBtnDesktop}
            aria-label="Άνοιγμα αναζήτησης"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen(true);
              setSelectedPost(null);
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="2" />
              <path d="M16.6 16.6L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className={styles.mobileBar}>
          <Link href="/" className={styles.brandMobile}>
            <img className={styles.brandLogoMobile} src="/logo-horizontal.svg" alt="Entertainer" />
          </Link>

          <div className={styles.actionsMobile}>
            <Link href="/tickets" className={styles.ticketBtnMobile} aria-label="Εισιτήρια" title="Εισιτήρια">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                <path d="M13 5v2" />
                <path d="M13 17v2" />
                <path d="M13 11v2" />
              </svg>
              <span>Εισιτήρια</span>
            </Link>
            <button
              className={styles.searchBtn}
              aria-label="Αναζήτηση"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(true);
                setSelectedPost(null);
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="7.5" stroke="currentColor" strokeWidth="2" />
                <path d="M16.6 16.6L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>

          </div>
        </div>
      </nav>

      {menuOpen ? (
        <div className={styles.mobileOverlay} onClick={() => setMenuOpen(false)}>
          <div className={styles.mobileDrawer} onClick={(event) => event.stopPropagation()}>
            <button
              className={styles.closeIconBtn}
              onClick={() => setMenuOpen(false)}
              aria-label="Κλείσιμο μενού"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <div className={styles.mobileMenuList}>
              {items.map((item, index) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.mobileLink} ${pathname === item.href ? styles.mobileLinkActive : ""}`}
                  style={{ animationDelay: `${index * 85}ms` }}
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {searchOpen ? (
        <div
          ref={searchOverlayRef}
          className={styles.searchOverlay}
          onClick={() => {
            setSearchOpen(false);
            setSelectedPost(null);
          }}
        >
          <div
            className={styles.searchPanel}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Αναζήτηση άρθρων"
          >
            <form className={styles.searchForm} onSubmit={onSearchSubmit}>
              <div className={styles.searchInputWrap}>
                <div className={styles.searchIconLeft}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  <div className={styles.searchSeparator} />
                </div>
                <input
                  ref={searchInputRef}
                  className={styles.searchInput}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={onSearchInputKeyDown}
                  placeholder="Αναζήτηση..."
                />
                {loading ? <span className={styles.searchSpinner} aria-hidden="true" /> : null}
                <button
                  type="button"
                  className={styles.searchCloseIconInternal}
                  onClick={() => {
                    setSearchOpen(false);
                    setSelectedPost(null);
                  }}
                  aria-label="Κλείσιμο αναζήτησης"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            </form>
            <p className={styles.searchLive} aria-live="polite" aria-atomic="true">
              {resultStatusText}
            </p>
            <div className={styles.searchBody}>
              <div className={styles.searchCards} role="listbox" aria-label="Αποτελέσματα αναζήτησης">
                {showQuickStart ? (
                  <div className={styles.quickStart}>
                    <p className={styles.quickTitle}>Δοκίμασε γρήγορα:</p>
                    <div className={styles.quickChips}>
                      {QUICK_SUGGESTIONS.map((term) => (
                        <button
                          key={term}
                          type="button"
                          className={styles.quickChip}
                          onClick={() => {
                            setQuery(term);
                            searchInputRef.current?.focus();
                          }}
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                {results.map((post, index) => (
                  <button
                    type="button"
                    key={post.id}
                    className={`${styles.searchCard} ${selectedPost?.id === post.id ? styles.searchCardActive : ""
                      }`}
                    style={{ animationDelay: `${index * 55}ms` }}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery("");
                      router.push(`/posts/${post.slug}`);
                    }}
                    role="option"
                    aria-selected={activeIndex === index}
                  >
                    <div className={styles.searchThumbWrap}>
                      {getFeaturedImage(post) ? (
                        <img
                          src={getFeaturedImage(post)}
                          alt={toPlainText(post.title.rendered)}
                          className={styles.searchThumb}
                        />
                      ) : (
                        <div className={styles.searchThumbFallback} />
                      )}
                    </div>
                    <div className={styles.searchCardOverlay}>
                      <strong>{toPlainText(post.title.rendered)}</strong>
                    </div>
                  </button>
                ))}
                {loading ? (
                  <>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <div key={`skeleton-${index}`} className={styles.searchCardSkeleton} aria-hidden="true">
                        <div className={styles.searchCardSkeletonThumb} />
                        <div className={styles.searchCardSkeletonTextWrap}>
                          <div className={styles.searchCardSkeletonLine} />
                          <div className={`${styles.searchCardSkeletonLine} ${styles.searchCardSkeletonLineShort}`} />
                        </div>
                      </div>
                    ))}
                  </>
                ) : null}
                {!loading && hasTyped && results.length === 0 ? (
                  <div className={styles.searchHint}>
                    Δεν βρέθηκαν αποτελέσματα για "{query.trim()}". Δοκίμασε:
                    <div className={styles.quickChips}>
                      {QUICK_SUGGESTIONS.slice(0, 3).map((term) => (
                        <button
                          key={`empty-${term}`}
                          type="button"
                          className={styles.quickChip}
                          onClick={() => setQuery(term)}
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ── Mobile Tab Bar ── */}
      <nav className={styles.tabBar} aria-label="Mobile πλοήγηση">
        <div className={styles.tabContent}>
          <Link href="/" className={`${styles.tabItem} ${pathname === "/" ? styles.tabItemActive : ""}`}>
            <span>Αρχική</span>
          </Link>
          
          {items.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href} className={`${styles.tabItem} ${isActive ? styles.tabItemActive : ""}`}>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
