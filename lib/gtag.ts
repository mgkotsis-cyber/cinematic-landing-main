export const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

// https://developers.google.com/analytics/devguides/collection/gtagjs/pages
export const pageview = (url: string) => {
  if (!GA_MEASUREMENT_ID) return;
  window.gtag("config", GA_MEASUREMENT_ID, {
    page_path: url,
  });
};

// https://developers.google.com/analytics/devguides/collection/gtagjs/events
type GTagEvent = {
  action: string;
  category: string;
  label: string;
  value?: number;
};

export const event = ({ action, category, label, value }: GTagEvent) => {
  if (!GA_MEASUREMENT_ID) return;
  window.gtag("event", action, {
    event_category: category,
    event_label: label,
    value: value,
  });
};

// Custom events examples
export const trackArticleView = (articleTitle: string) => {
  event({
    action: "article_view",
    category: "content",
    label: articleTitle,
  });
};

export const trackEventClick = (eventName: string) => {
  event({
    action: "event_click",
    category: "engagement",
    label: eventName,
  });
};

export const trackCtaClick = (ctaLabel: string) => {
  event({
    action: "cta_click",
    category: "conversion",
    label: ctaLabel,
  });
};
