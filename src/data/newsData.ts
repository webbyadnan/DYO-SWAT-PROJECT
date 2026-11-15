// Local demo data copied from news.html.
// NOTE: the static page had no dates on updates; `year` is added so the Year filter has something to match.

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
  {
    type: "Activity report",
    category: "Activity reports",
    year: "2026",
    title: "Digital awareness and AI skills session",
    text: "Example report record with summary, participants, partners and photographs.",
    link: { label: "View report →", to: "/news#media" },
  },
  {
    type: "Download",
    category: "Monthly reports",
    year: "2026",
    title: "Monthly progress report",
    text: "Prototype location for downloadable PDF reports approved by DYO administration.",
    pendingLabel: "PDF pending",
  },
  {
    type: "Press release",
    category: "Press releases",
    year: "2025",
    title: "Youth volunteer community activity",
    text: "Official summary and acknowledgement of participating partners.",
    link: { label: "Read update →", to: "/news#media" },
  },
];

export interface MediaAlbum {
  visual: string;
  title: string;
  text: string;
}

export const MEDIA_ALBUMS: MediaAlbum[] = [
  { visual: "Gallery 01", title: "Digital Skills Workshop", text: "12 photos · Activity report attached" },
  { visual: "Video 02", title: "Youth Leadership Dialogue", text: "3 videos · Participant summary attached" },
  { visual: "Gallery 03", title: "Community Volunteer Action", text: "18 photos · Partner acknowledgement attached" },
];

export interface FacebookHighlight {
  title: string;
  text: string;
  link?: { label: string; to: string };
  pendingLabel?: string;
}

export const FACEBOOK_HIGHLIGHTS: FacebookHighlight[] = [
  {
    title: "Registration announcement",
    text: "A short excerpt can link back to the original post while the complete opportunity is stored on this website.",
    link: { label: "Open website record →", to: "/opportunities" },
  },
  {
    title: "Activity photographs",
    text: "Selected public photographs can be mirrored in a structured website gallery.",
    link: { label: "Open gallery →", to: "/news#media" },
  },
  {
    title: "Office update",
    text: "Time-sensitive social updates can be converted into searchable official notices.",
    pendingLabel: "Preview only",
  },
];
