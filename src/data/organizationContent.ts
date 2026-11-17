// All copy is taken word-for-word from the static HTML pages.

export interface Officer {
  name: string;
  summary: string;
  office?: string;
  phone?: string;
  phoneHref?: string;
  focus?: string;
  sourceLabel: string;
  sourceUrl: string;
  portraitUrl?: string;
  portraitAlt?: string;
}

export const CURRENT_OFFICER: Officer = {
  name: "Haider Ali",
  summary:
    "The official KP Youth Affairs directory lists Haider as District Youth Officer for Swat. The office leads youth skills, participation, guidance, entrepreneurship support and district activities.",
  office: "District Youth Officer, Swat",
  phone: "0946-728395",
  phoneHref: "tel:0946728395",
  focus: "Youth empowerment, skills and participation",
  sourceLabel: "View official KP directory source →",
  sourceUrl: "https://kpyouthaffairs.gov.pk/contact-us",
};

export interface FormerOfficerEntry {
  number: string;
  eyebrow: string;
  name: string;
  text: string;
  link?: { label: string; url: string };
}

export const FORMER_OFFICERS: FormerOfficerEntry[] = [
  {
    number: "01",
    eyebrow: "Documented in 2024 records",
    name: "Farhad Ali Khan",
    text: "Official Directorate reports identify Farhad Ali Khan as District Youth Officer Swat during 2024, including the Youth Peace Leadership Summit and Green Growth plantation drive.",
    link: {
      label: "View official progress report →",
      url: "https://kpyouthaffairs.gov.pk/media/980/may-2024-preport-final-perfect-for-soft-sharing-compressed-1.pdf",
    },
  },
  {
    number: "02",
    eyebrow: "Historical archive",
    name: "Earlier office holders",
    text: "Additional names and service dates will be added after DYO verifies appointment records and approved photographs.",
  },
];

export interface Project {
  code: string;
  status: string;
  title: string;
  text: string;
  facts: { label: string; value: string }[];
  reportUrl: string;
}

export const PROJECTS: Project[] = [
  {
    code: "APR 2024",
    status: "Completed",
    title: "Youth Peace Leadership Summit",
    text: "A two-day summit bringing youth from different provinces together for leadership, peace, constructive dialogue and talent expression.",
    facts: [
      { label: "Date", value: "27–28 April 2024" },
      { label: "Officer record", value: "Farhad Ali Khan" },
    ],
    reportUrl:
      "https://kpyouthaffairs.gov.pk/media/980/may-2024-preport-final-perfect-for-soft-sharing-compressed-1.pdf",
  },
  {
    code: "JUL 2025",
    status: "Completed",
    title: "Youth Parliamentary Session",
    text: "Delivered with Young Leader Parliament to build leadership, dialogue skills and democratic understanding among youth from across the province.",
    facts: [
      { label: "Theme", value: "Leadership & dialogue" },
      { label: "Record", value: "July 2025 report" },
    ],
    reportUrl: "https://kpyouthaffairs.gov.pk/media/3144/july-2025-com.pdf",
  },
  {
    code: "AUG 2025",
    status: "Completed",
    title: "Flood Relief & Youth Volunteer Action",
    text: "DYO teams and youth volunteers supported flood-affected communities with food, drinking water, ration packages and relief coordination.",
    facts: [
      { label: "Reach", value: "Swat and nearby districts" },
      { label: "Mode", value: "Volunteer relief camps" },
    ],
    reportUrl: "https://kpyouthaffairs.gov.pk/media/3826/august-2025-cmps.pdf",
  },
];

export interface ArchiveEntry {
  year: string;
  category: string;
  type: string; // matches ARCHIVE_TYPES below (for the filter)
  title: string;
  text: string;
  link: { to: string; label: string };
}

export const ARCHIVE_TYPES = [
  "All records",
  "Workshops",
  "Seminars & sessions",
  "Camps & study tours",
  "Training programs",
  "Reports & documents",
];

export const ARCHIVE_ENTRIES: ArchiveEntry[] = [
  {
    year: "2026",
    category: "Workshop",
    type: "Workshops",
    title: "Sample digital awareness activity",
    text: "Record structure: summary, venue, attendance, audience figures, partners, report and approved gallery.",
    link: { to: "/news", label: "View record →" },
  },
  {
    year: "2026",
    category: "Youth session",
    type: "Seminars & sessions",
    title: "Sample career guidance session",
    text: "A completed event can remain searchable after registration closes.",
    link: { to: "/news", label: "View record →" },
  },
  {
    year: "2025",
    category: "Project report",
    type: "Reports & documents",
    title: "Historical record awaiting upload",
    text: "Administrators can backfill verified documents and photographs from earlier years.",
    link: { to: "/projects", label: "Related projects →" },
  },
];

export const CONTRIBUTION_CARDS = [
  {
    number: "01",
    title: "DYO contribution",
    text: "Public programs, coordination, facilities, outreach, information, referrals and district-level youth mapping.",
  },
  {
    number: "02",
    title: "Volunteer time",
    text: "Support approved events, campaigns, learning activities and community initiatives.",
    link: { to: "/volunteer", label: "Volunteer with DYO →" },
  },
  {
    number: "03",
    title: "Public participation",
    text: "Share local priorities, attend dialogue sessions or propose a community-led activity.",
  },
  {
    number: "04",
    title: "Partners & sponsors",
    text: "Institutions and responsible businesses can enquire about approved collaboration or in-kind support.",
  },
];

export const CONTRIBUTION_TYPES = [
  "Volunteer time",
  "Community participation",
  "Institutional partnership",
  "Sponsorship or in-kind support",
  "Donation enquiry",
];

export const ABOUT_SCOPE = [
  "Career counselling, IT and vocational skills training",
  "Psychosocial guidance and youth information services",
  "Coworking space and business incubation support",
  "Microfinance guidance and Ehsaas Naujawan interest-free loan guidance",
  "Auditorium-based workshops, seminars and cultural events",
  "Scholarship and government-program information",
  "Leadership, volunteerism and meaningful district participation",
];
