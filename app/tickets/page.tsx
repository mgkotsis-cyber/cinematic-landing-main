import { Metadata } from "next";
import { getPosts, getCategories, getTours } from "@/lib/wordpress";
import { getTicketCta, decodeUnicode } from "@/lib/post-utils";
import TicketsClient from "./TicketsClient";

export const metadata: Metadata = {
    title: "Εισιτήρια | Entertainer",
    description: "Βρείτε όλα τα διαθέσιμα εισιτήρια για τις εκδηλώσεις, συναυλίες και παραστάσεις που προτείνει το Entertainer.",
};

export const dynamic = "force-dynamic";

export default async function TicketsPage() {
    const [posts, categories, tours] = await Promise.all([
        getPosts(),
        getCategories(),
        getTours()
    ]);

    // Filter only posts that have a valid Ticket CTA
    const ticketPosts = posts.filter((post) => {
        const ticketCta = getTicketCta(post);
        return ticketCta !== null && ticketCta.url;
    });

    // Map Tour dates to post-like objects if they have a ticketUrl
    const tourTicketPosts = tours.flatMap((tour) => {
        let dates: any[] = [];
        try {
            dates = JSON.parse(tour.meta?.tourDates || '[]');
        } catch (e) {
            return [];
        }

        const featuredImage = tour._embedded?.['wp:featuredmedia']?.[0]?.source_url;
        const thumbnailImage = tour.meta?.tourThumbnailImage || featuredImage || "/hybrid-tour-thumbnail.jpg";

        return dates
            .filter(date => date.ticketUrl)
            .map((date, i) => ({
                id: `tour-ticket-${tour.id}-${i}`,
                date: tour.date,
                slug: tour.slug,
                title: { rendered: tour.title.rendered },
                excerpt: { rendered: "" },
                categories: [],
                _embedded: {
                    'wp:featuredmedia': [{ source_url: thumbnailImage }]
                },
                meta: {
                    ticketUrl: date.ticketUrl,
                    ticketLabel: "Εισιτήρια"
                },
                event: {
                    startDate: date.date,
                    endDate: date.date,
                    status: "active",
                    location: decodeUnicode(date.location) || ""
                }
            }));
    });

    const combinedPosts = [...ticketPosts, ...tourTicketPosts] as any[];

    return (
        <main>
            <TicketsClient posts={combinedPosts} categories={categories} />
        </main>
    );
}
