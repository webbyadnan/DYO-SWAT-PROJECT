// Official-source public updates retained until live news records are published from the admin panel.

export interface NewsUpdate {
  type: string; // label shown on the card
  category: string; // must match a value in NEWS_CATEGORIES (used by the filter)
  year: string;
  title: string;
  text: string;
  link?: { label: string; to: string }; // internal route
  pendingLabel?: string; // shown instead of a link
}

export const NEWS_CATEGORIES = [
  "All categories",
  "Official notices",
  "Press releases",
  "Activity reports",
  "Monthly reports",
  "Gallery",
];

export const NEWS_YEARS = ["All years", "2026", "2025"];

export const NEWS_UPDATES: NewsUpdate[] = [
  {
    type: "Official notice",
    category: "Official notices",
    year: "2026",
    title: "Youth Talent Registry registration campaign",
    text: "Information for Swat residents aged 15–29 interested in registering talent and achievements.",
    link: { label: "Read notice →", to: "/register" },
  },
];

export interface MediaAlbum {
  visual: string;
  title: string;
  text: string;
}

export const MEDIA_ALBUMS: MediaAlbum[] = [];

export interface FacebookHighlight {
  title: string;
  text: string;
  link?: { label: string; to: string };
  pendingLabel?: string;
}

export const FACEBOOK_HIGHLIGHTS: FacebookHighlight[] = [];
