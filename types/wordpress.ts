export interface FeaturedMedia {
  id: number;
  source_url: string;
  alt_text?: string;
  media_details?: {
    sizes?: {
      full?: {
        source_url?: string;
      };
    };
  };
}

export interface WPTerm {
  id: number;
  name: string;
  slug: string;
  taxonomy?: string;
}

export interface Post {
  id: number;
  slug: string;
  date: string;
  modified?: string;
  featured_media?: number;
  categories: number[];
  tags?: number[];
  title: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  _embedded?: {
    "wp:featuredmedia"?: FeaturedMedia[];
    "wp:term"?: WPTerm[][];
  };
  meta?: {
    videoUrl?: string;
    thumbnailImage?: string;
    year?: string;
    spotifyEmbedUrl?: string;
    spotifyUrl?: string;
    podcastDuration?: string;
    sponsorImage?: string;
    sponsorUrl?: string;
    sponsorBannerImage?: string;
    sponsorBannerUrl?: string;
    sponsorBannerAlt?: string;
    sponsor_banner_image?: string;
    sponsor_banner_url?: string;
    sponsor_banner_alt?: string;
    ticketUrl?: string;
    ticketPurchaseUrl?: string;
    ticket_purchase_url?: string;
    ticketLabel?: string;
    ticketButtonLabel?: string;
    ticket_button_label?: string;
    ticketActive?: boolean | string | number;
    ticket_active?: boolean | string | number;
    eventStartDate?: string;
    eventEndDate?: string;
    eventLocation?: string;
    eventStatus?: string;
    eventAvailableDates?: string;
    eventHeroVideoDesktop?: string;
    eventHeroVideoMobile?: string;
    eventHeroImageDesktop?: string;
    eventHeroImageMobile?: string;
    eventThumbnailImage?: string;
  };
  acf?: Record<string, unknown>;
  event?: {
    startDate?: string;
    endDate?: string;
    location?: string;
    status?: string;
    availableDates?: string[];
    heroVideoDesktop?: string;
    heroVideoMobile?: string;
    heroImageDesktop?: string;
    heroImageMobile?: string;
    thumbnailImage?: string;
  };
  tickets?: {
    url?: string;
    label?: string;
    active?: boolean | string | number;
  };
}

export interface WPCategory {
  id: number;
  name: string;
  slug: string;
}

/* ── Tour CPT ── */

export interface TourDate {
  date: string;
  location: string;
  ticketUrl: string;
  ticketLabel: string;
}

export interface Tour {
  id: number;
  slug: string;
  date: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt?: { rendered: string };
  _embedded?: {
    "wp:featuredmedia"?: FeaturedMedia[];
  };
  meta?: {
    tourHeroVideoDesktop?: string;
    tourHeroVideoMobile?: string;
    tourHeroImageDesktop?: string;
    tourHeroImageMobile?: string;
    tourThumbnailImage?: string;
    tourTicketUrl?: string;
    tourTicketLabel?: string;
    tourTicketActive?: boolean | string | number;
    tourDates?: string; /* JSON string */
    tourSponsorImage?: string;
    tourSponsorUrl?: string;
  };
}
