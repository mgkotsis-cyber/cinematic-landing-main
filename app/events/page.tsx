export const dynamic = "force-dynamic";

import { Metadata } from "next";
import Link from "next/link";
import { getPosts, getCategories } from "@/lib/wordpress";
import { getFeaturedImage, getVideoUrl, getTicketCta, toPlainText } from "@/lib/post-utils";

export const metadata: Metadata = {
  title: "Events | Entertainer",
  description: "Όλες οι εκδηλώσεις, παραστάσεις και live events του Entertainer.",
};

export default async function EventsPage() {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);

  const today = new Date();
  const events = posts
    .filter((post) => {
      const ticketCta = getTicketCta(post);
      const hasTicket = Boolean(ticketCta?.url);
      const startStr = post.event?.startDate;
      const hasDate = Boolean(startStr);
      const statusRaw = (post.event?.status ?? "").toLowerCase();
      const isExplicitlyActive =
        statusRaw === "active" ||
        statusRaw.includes("playing") ||
        statusRaw.includes("live");
      if (startStr) {
        const start = new Date(startStr);
        const endStr = post.event?.endDate;
        const end = endStr ? new Date(endStr) : null;
        const isPast = end ? end < today : start < today;
        if (isPast && !isExplicitlyActive) return false;
      }
      return hasTicket || hasDate || isExplicitlyActive;
    })
    .sort((a, b) => {
      const aDate = new Date(a.event?.startDate || a.date).getTime();
      const bDate = new Date(b.event?.startDate || b.date).getTime();
      return aDate - bDate;
    });

  return (
    <main style={{ minHeight: "100dvh", background: "transparent", color: "#fff", padding: "7rem 0 8rem" }}>
      <div style={{ width: "min(1100px, calc(100vw - max(3rem, 5vw) * 2))", margin: "0 auto" }}>
        <header style={{ marginBottom: "3rem" }}>
          <span style={{ display: "block", fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.22em", textTransform: "uppercase", color: "#b8fd00", marginBottom: "0.6rem" }}>
            Live Events
          </span>
          <h1 style={{ margin: 0, fontSize: "clamp(2rem, 5vw, 3.5rem)", fontWeight: 900, letterSpacing: "-0.02em" }}>
            Εκδηλώσεις &amp; Εισιτήρια
          </h1>
        </header>

        {events.length === 0 ? (
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1.1rem" }}>
            Δεν βρέθηκαν διαθέσιμες εκδηλώσεις αυτή τη στιγμή.
          </p>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(340px, 100%), 1fr))", gap: "1.5rem" }}>
            {events.map((post) => {
              const title = toPlainText(post.title.rendered);
              const image = getFeaturedImage(post);
              const videoUrl = getVideoUrl(post);
              const ticketCta = getTicketCta(post);
              const category = categories.find((c) => post.categories.includes(c.id));
              const startDate = post.event?.startDate
                ? new Date(post.event.startDate).toLocaleDateString("el-GR", { day: "numeric", month: "short", year: "numeric" })
                : null;
              const location = post.event?.location?.trim();

              return (
                <Link
                  key={post.id}
                  href={`/events/${post.slug}`}
                  style={{ textDecoration: "none", display: "block" }}
                >
                  <article style={{
                    borderRadius: "20px",
                    overflow: "hidden",
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "rgba(255,255,255,0.04)",
                    transition: "border-color 0.25s, transform 0.25s, box-shadow 0.25s",
                    cursor: "pointer",
                  }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(184,253,0,0.3)";
                      (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)";
                      (e.currentTarget as HTMLElement).style.boxShadow = "0 16px 48px rgba(0,0,0,0.5)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.1)";
                      (e.currentTarget as HTMLElement).style.transform = "";
                      (e.currentTarget as HTMLElement).style.boxShadow = "";
                    }}
                  >
                    {/* Media */}
                    <div style={{ position: "relative", aspectRatio: "16/9", overflow: "hidden", background: "#111" }}>
                      {videoUrl ? (
                        <video
                          src={videoUrl}
                          autoPlay
                          muted
                          loop
                          playsInline
                          poster={image || undefined}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                      ) : image ? (
                        <img src={image} alt={title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#0d1220,#1a2540)" }} />
                      )}
                      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(8,12,20,0.7) 0%, transparent 60%)" }} />
                      {category && (
                        <span style={{ position: "absolute", top: "1rem", left: "1rem", background: "rgba(184,253,0,0.15)", border: "1px solid rgba(184,253,0,0.45)", color: "#b8fd00", fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", padding: "0.25rem 0.7rem", borderRadius: "999px" }}>
                          {category.name}
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div style={{ padding: "1.25rem 1.4rem 1.4rem", display: "grid", gap: "0.65rem" }}>
                      <h2 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 800, lineHeight: 1.3, color: "#fff", letterSpacing: "-0.01em" }}>
                        {title}
                      </h2>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem 1rem", color: "rgba(255,255,255,0.55)", fontSize: "0.85rem", fontWeight: 600 }}>
                        {startDate && <span>📅 {startDate}</span>}
                        {location && <span>📍 {location}</span>}
                      </div>
                      {ticketCta && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", background: "#b8fd00", color: "#000", fontSize: "0.85rem", fontWeight: 800, padding: "0.55rem 1.1rem", borderRadius: "999px", width: "fit-content", marginTop: "0.25rem" }}>
                          🎟 {ticketCta.label || "Εισιτήρια"}
                        </span>
                      )}
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
