import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Post, WPCategory } from "@/types/wordpress";
import { getFeaturedImage, getTicketCta, toPlainText } from "@/lib/post-utils";
import styles from "./EventsCalendar.module.css";

interface EventsCalendarProps {
    posts: Post[];
    categories: WPCategory[];
}

function parseCalendarDate(value?: string): Date | null {
    if (!value) return null;

    const normalized = value.trim();
    const dateOnlyMatch = normalized.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (dateOnlyMatch) {
        const [, year, month, day] = dateOnlyMatch;
        return new Date(Number(year), Number(month) - 1, Number(day), 12);
    }

    const parsed = new Date(normalized);
    if (Number.isNaN(parsed.getTime())) return null;

    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12);
}

function capitalizeFirst(value: string): string {
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export default function EventsCalendar({ posts, categories }: EventsCalendarProps) {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDay, setSelectedDay] = useState<number | null>(null);

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const handlePrevMonth = () => {
        setCurrentDate(new Date(year, month - 1, 1));
        setSelectedDay(null);
    };

    const handleNextMonth = () => {
        setCurrentDate(new Date(year, month + 1, 1));
        setSelectedDay(null);
    };

    const handleToday = () => {
        const today = new Date();
        setCurrentDate(new Date(today.getFullYear(), today.getMonth(), 1));
        setSelectedDay(today.getDate());
    };

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const startDay = firstDay === 0 ? 7 : firstDay;

    const monthLabel = capitalizeFirst(
        currentDate.toLocaleString("el-GR", { month: "long", year: "numeric" })
    );

    const categoryMap = useMemo(() => {
        return new Map(categories.map((category) => [category.id, category]));
    }, [categories]);

    const eventsByDay = useMemo(() => {
        const map = new Map<number, Post[]>();
        const monthStart = new Date(year, month, 1, 12);
        const monthEnd = new Date(year, month + 1, 0, 12);

        for (const post of posts) {
            const availableDates = post.event?.availableDates;

            if (availableDates && availableDates.length > 0) {
                // Use only the specific available dates
                for (const dateStr of availableDates) {
                    const date = parseCalendarDate(dateStr);
                    if (!date) continue;
                    if (date.getFullYear() !== year || date.getMonth() !== month) continue;

                    const day = date.getDate();
                    if (!map.has(day)) map.set(day, []);
                    map.get(day)!.push(post);
                }
            } else {
                // Fallback: spread across the startDate–endDate range
                if (!post.event?.startDate) continue;

                const start = parseCalendarDate(post.event.startDate);
                if (!start) continue;

                const parsedEnd = parseCalendarDate(post.event.endDate);
                const end = parsedEnd && parsedEnd >= start ? parsedEnd : start;

                if (end < monthStart || start > monthEnd) continue;

                const rangeStart = start < monthStart ? monthStart : start;
                const rangeEnd = end > monthEnd ? monthEnd : end;
                const cursor = new Date(rangeStart);

                while (cursor <= rangeEnd) {
                    const day = cursor.getDate();
                    if (!map.has(day)) map.set(day, []);
                    map.get(day)!.push(post);

                    cursor.setDate(cursor.getDate() + 1);
                    cursor.setHours(12, 0, 0, 0);
                }
            }
        }

        return map;
    }, [month, posts, year]);

    useEffect(() => {
        if (selectedDay !== null && !eventsByDay.has(selectedDay)) {
            setSelectedDay(null);
        }
    }, [eventsByDay, selectedDay]);

    const selectedDayEvents = selectedDay !== null ? eventsByDay.get(selectedDay) || [] : [];
    const selectedDayLabel =
        selectedDay !== null
            ? capitalizeFirst(
                  new Date(year, month, selectedDay).toLocaleString("el-GR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                  })
              )
            : "";

    const daysArray = Array.from({ length: daysInMonth }, (_, index) => index + 1);
    const emptyDays = Array.from({ length: startDay - 1 }, (_, index) => index);

    return (
        <div className={styles.calendarContainer}>
            <div className={styles.header}>
                <div className={styles.navGroup}>
                    <button className={styles.navBtn} onClick={handlePrevMonth} aria-label="Προηγούμενος μήνας">
                        ‹
                    </button>
                    <button className={styles.navBtn} onClick={handleNextMonth} aria-label="Επόμενος μήνας">
                        ›
                    </button>
                </div>

                <h3 className={styles.monthLabel}>{monthLabel}</h3>

                <div className={styles.headerActions}>
                    <button className={styles.todayBtn} onClick={handleToday}>
                        Σήμερα
                    </button>
                </div>
            </div>

            <div className={styles.grid}>
                {["Δευ", "Τρι", "Τετ", "Πεμ", "Παρ", "Σαβ", "Κυρ"].map((day) => (
                    <div key={day} className={styles.weekday}>
                        {day}
                    </div>
                ))}

                {emptyDays.map((_, index) => (
                    <div key={`empty-${index}`} className={styles.emptyCell} />
                ))}

                {daysArray.map((day) => {
                    const dayEvents = eventsByDay.get(day) || [];
                    const hasEvents = dayEvents.length > 0;
                    const isToday =
                        new Date().toDateString() === new Date(year, month, day).toDateString();
                    const isSelected = selectedDay === day && hasEvents;

                    return (
                        <div
                            key={day}
                            className={`${styles.cell} ${hasEvents ? styles.hasEvents : ""} ${isToday ? styles.today : ""} ${isSelected ? styles.selected : ""} ${hasEvents ? styles.cellInteractive : ""}`}
                            onClick={hasEvents ? () => setSelectedDay(selectedDay === day ? null : day) : undefined}
                            onKeyDown={
                                hasEvents
                                    ? (event) => {
                                          if (event.key === "Enter" || event.key === " ") {
                                              event.preventDefault();
                                              setSelectedDay(selectedDay === day ? null : day);
                                          }
                                      }
                                    : undefined
                            }
                            role={hasEvents ? "button" : undefined}
                            tabIndex={hasEvents ? 0 : undefined}
                            aria-expanded={hasEvents ? isSelected : undefined}
                        >
                            <span className={styles.dayNumber}>{day}</span>

                            {hasEvents ? (
                                <div className={styles.eventsList}>
                                    {dayEvents.map((post) => {
                                        const title = toPlainText(post.title.rendered);
                                        const image = getFeaturedImage(post);
                                        const cta = getTicketCta(post);

                                        return (
                                            <div
                                                key={`${post.id}-${day}`}
                                                className={styles.eventIndicator}
                                                tabIndex={0}
                                                aria-label={`Εκδήλωση: ${title}`}
                                            >
                                                <span className={styles.dot} />
                                                <div className={styles.popover} onClick={(event) => event.stopPropagation()}>
                                                    {image ? (
                                                        <div className={styles.popoverImageWrap}>
                                                            <Image
                                                                src={image}
                                                                alt=""
                                                                fill
                                                                sizes="240px"
                                                                className={styles.popoverImg}
                                                            />
                                                        </div>
                                                    ) : null}
                                                    <div className={styles.popoverInfo}>
                                                        <p className={styles.popoverTitle}>{title}</p>
                                                        <div className={styles.popoverActions}>
                                                            <Link href={`/posts/${post.slug}`} className={styles.popoverLink}>
                                                                Λεπτομέρειες
                                                            </Link>
                                                            {cta?.url ? (
                                                                <a
                                                                    href={cta.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className={styles.popoverTicket}
                                                                >
                                                                    Εισιτήρια
                                                                </a>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : null}
                        </div>
                    );
                })}
            </div>

            <p className={styles.mobileHint}>Πάτησε μια μέρα για να δεις αναλυτικά τα events.</p>

            <div className={`${styles.dayPanel} ${selectedDayEvents.length ? styles.dayPanelVisible : ""}`}>
                {selectedDayEvents.length ? (
                    <>
                        <div className={styles.dayPanelHeader}>
                            <div>
                                <p className={styles.dayPanelEyebrow}>Επιλεγμένη ημέρα</p>
                                <h4 className={styles.dayPanelTitle}>{selectedDayLabel}</h4>
                            </div>

                            <button className={styles.dayPanelClose} onClick={() => setSelectedDay(null)}>
                                Κλείσιμο
                            </button>
                        </div>

                        <div className={styles.dayPanelList}>
                            {selectedDayEvents.map((post) => {
                                const image = getFeaturedImage(post);
                                const cta = getTicketCta(post);
                                const title = toPlainText(post.title.rendered);
                                const location = post.event?.location?.trim();
                                const categoryMatch = post.categories
                                    .map((categoryId) => categoryMap.get(categoryId))
                                    .find(Boolean);

                                return (
                                    <article key={`selected-${post.id}`} className={styles.dayPanelCard}>
                                        <Link href={`/posts/${post.slug}`} className={styles.dayPanelImageWrap}>
                                            {image ? (
                                                <Image
                                                    src={image}
                                                    alt={title}
                                                    fill
                                                    sizes="88px"
                                                    className={styles.dayPanelImage}
                                                />
                                            ) : (
                                                <div className={styles.dayPanelPlaceholder} />
                                            )}
                                        </Link>

                                        <div className={styles.dayPanelInfo}>
                                            <div className={styles.dayPanelMeta}>
                                                {categoryMatch ? (
                                                    <span className={styles.dayPanelCategory}>{categoryMatch.name}</span>
                                                ) : null}
                                                {location ? (
                                                    <span className={styles.dayPanelLocation}>{location}</span>
                                                ) : null}
                                            </div>

                                            <Link href={`/posts/${post.slug}`} className={styles.dayPanelTitleLink}>
                                                <h5 className={styles.dayPanelEventTitle}>{title}</h5>
                                            </Link>

                                            <div className={styles.dayPanelActions}>
                                                <Link href={`/posts/${post.slug}`} className={styles.dayPanelLink}>
                                                    Λεπτομέρειες
                                                </Link>
                                                {cta?.url ? (
                                                    <a
                                                        href={cta.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className={styles.dayPanelTicket}
                                                    >
                                                        Εισιτήρια
                                                    </a>
                                                ) : null}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                ) : null}
            </div>
        </div>
    );
}
