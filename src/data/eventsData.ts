// Local demo data. ONE record per event: the Events page cards and the Event Detail page both read from EVENTS.
// To change an event's official post/report link, edit its `officialSource` below (one place).

export const GALLERY_IMAGE_BASE = "/assets/images/gallery"; // copy images to public/assets/images/gallery/

export interface OfficialSource {
  label: string; // e.g. "Official post →"
  url: string;
}

export interface EventSection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
  link?: { label: string; to?: string; url?: string };
}

export interface EventDetailContent {
  eyebrow?: string; // defaults to the event category
  lead?: string; // defaults to the event summary
  note?: { title: string; text: string };
  registration?: { status: string; note: string };
  sections?: EventSection[];
  facts?: { label: string; value: string }[]; // defaults to Category + Status
  register?: { to: string; label: string }; // sidebar button; defaults to the official source button
}

export interface EventRecord {
  id: string; // used in the URL: /events/:id
  title: string;
  category: string;
  status: "upcoming" | "completed";
  statusLabel?: string; // shown on upcoming rows, e.g. "Apply by 18 Nov"
  summary: string;
  date?: { day: string; monthYear: string }; // upcoming rows
  image?: string;
  alt?: string;
  officialSource?: OfficialSource;
  detail?: EventDetailContent;
}

const FB_POST =
  "https://www.facebook.com/dyoswat/posts/pfbid0VG2BWHQUKgacooERT52hYRdWGMZk99dqeXeinsxksLWKK9FYWKgmSzm4dG7hKuMbl";
const JUNE_REPORT = "https://kpyouthaffairs.gov.pk/media/2943/mpr-june-2025.pdf";

export const EVENTS: EventRecord[] = [
  // ---------- Upcoming ----------
  {
    id: "cv-interview-skills-clinic",
    title: "CV & Interview Skills Clinic",
    category: "Career development event",
    status: "upcoming",
    statusLabel: "Registration open",
    date: { day: "14", monthYear: "Nov · 2026" },
    summary: "Jawan Markaz, Saidu Sharif · 10:00 AM–12:00 PM · Sample event",
    // no officialSource yet (sample event) - add one here when a real post exists
    detail: {
      lead: "A guided session to help young people strengthen their CVs, prepare for interviews and understand professional communication.",
      note: { title: "Sample event", text: "Confirm date, venue, facilitator and capacity before publication." },
      registration: { status: "Open", note: "Limited capacity" },
      sections: [
        {
          heading: "What to expect",
          paragraphs: [
            "The clinic includes a practical CV review, common interview questions, short exercises and time for participant questions.",
          ],
        },
        {
          heading: "Who should attend",
          items: [
            "Students and recent graduates",
            "Young job seekers preparing applications",
            "Participants aged 18–29 from District Swat",
          ],
        },
        {
          heading: "Venue and directions",
          paragraphs: [
            "Jawan Markaz / DYO Swat facilities near Sports Complex, Grassy Ground, Saidu Sharif. The final registration confirmation will include the room and arrival instructions.",
          ],
          link: { label: "Open directions and contact details →", to: "/contact" },
        },
        {
          heading: "Reminders",
          paragraphs: [
            "Registered participants can receive an email or SMS reminder before the event. Reminder preferences are selected during registration.",
          ],
        },
      ],
      facts: [
        { label: "Date", value: "14 November 2026 · Sample" },
        { label: "Time", value: "10:00 AM–12:00 PM" },
        { label: "Venue", value: "Jawan Markaz, Saidu Sharif" },
        { label: "Participant limit", value: "40" },
        { label: "Organizer", value: "DYO Swat" },
      ],
      register: { to: "/apply", label: "Register for event" },
    },
  },
  {
    id: "professional-beautician-course",
    title: "Professional Beautician Course begins",
    category: "Training program",
    status: "upcoming",
    statusLabel: "Apply by 18 Nov",
    date: { day: "20", monthYear: "Nov · 2026" },
    summary:
      "Lady Care Beauty Salon & Training Center, College Colony near Girls Degree College, Saidu Sharif · Female only",
    officialSource: {
      label: "Official post →",
      url: "https://www.facebook.com/dyoswat/posts/pfbid0Hk6JGmSrR1KFNhz65FimUkiwtjGgNUcyqGPzUuvnFYC5Pzbwg6eFDH8T7vsRPgoTl",
    },
    detail: {
      lead: "A professional beautician course for women, beginning on 20 November 2026 in Saidu Sharif.",
      note: {
        title: "Official source",
        text: "Details come from the official DYO Swat Facebook post. Confirm fees, duration and eligibility before publication.",
      },
      registration: { status: "Open", note: "Apply by 18 Nov" },
      sections: [
        {
          heading: "Course details",
          paragraphs: ["The Professional Beautician Course begins on 20 November 2026. This course is open to women only."],
        },
        {
          heading: "Venue",
          paragraphs: ["Lady Care Beauty Salon & Training Center, College Colony near Girls Degree College, Saidu Sharif."],
        },
      ],
      facts: [
        { label: "Start date", value: "20 November 2026" },
        { label: "Apply by", value: "18 November 2026" },
        { label: "Venue", value: "Lady Care Beauty Salon & Training Center, Saidu Sharif" },
        { label: "Audience", value: "Female only" },
      ],
      register: { to: "/opportunities", label: "View opportunities" },
    },
  },

  // ---------- Recent / completed activity ----------
  {
    id: "entrepreneurship-orientation",
    title: "Entrepreneurship Orientation",
    category: "Enterprise learning",
    status: "completed",
    summary: "Held through District Youth Affairs Swat with practical learning and youth participation.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-01.jpg`,
    alt: "Presentation at an official DYO Swat youth activity",
    officialSource: { label: "View official post →", url: FB_POST },
  },
  {
    id: "youth-learning-activities",
    title: "Youth learning activities",
    category: "Education & culture",
    status: "completed",
    summary: "DYO Swat brings young people together for education, culture and public participation.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-06.jpg`,
    alt: "Young audience at a District Youth Office Swat event",
    officialSource: { label: "View Facebook record →", url: FB_POST },
  },
  {
    id: "leadership-wellbeing-digital-use",
    title: "Leadership, wellbeing and responsible digital use",
    category: "Youth awareness",
    status: "completed",
    summary: "A documented awareness program at Falcon College, Bahrain engaged approximately 170 young people.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-03.jpg`,
    alt: "Participants in a DYO Swat learning session",
    officialSource: {
      label: "Official event record →",
      url: "https://www.kpyouthaffairs.gov.pk/public/index.php/events/new/788",
    },
    detail: {
      facts: [
        { label: "Category", value: "Youth awareness" },
        { label: "Status", value: "Completed" },
        { label: "Venue", value: "Falcon College, Bahrain" },
        { label: "Participants", value: "Approximately 170" },
      ],
    },
  },
  {
    id: "21st-century-skills-constitution-session",
    title: "21st-Century Skills & Constitution Session",
    category: "Civic education",
    status: "completed",
    summary: "A one-day session at Iqra National University, Odigram, with 160 participants and collaboration from MEPA.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-04.jpg`,
    alt: "Speakers and young participants at a DYO Swat session",
    officialSource: {
      label: "Official event record →",
      url: "https://kpyouthaffairs.gov.pk/public/index.php/events/new/759",
    },
    detail: {
      facts: [
        { label: "Category", value: "Civic education" },
        { label: "Status", value: "Completed" },
        { label: "Venue", value: "Iqra National University, Odigram" },
        { label: "Participants", value: "160" },
        { label: "Collaboration", value: "MEPA" },
      ],
    },
  },
  {
    id: "mathematical-thinking-interactive-learning",
    title: "Mathematical Thinking Through Interactive Learning",
    category: "Education",
    status: "completed",
    summary: "A seminar at Government Degree College Kabal promoted curiosity, analytical skills and real-world mathematics.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-02.jpg`,
    alt: "Young people attending an interactive education session",
    officialSource: { label: "Official progress report →", url: JUNE_REPORT },
    detail: {
      facts: [
        { label: "Category", value: "Education" },
        { label: "Status", value: "Completed" },
        { label: "Venue", value: "Government Degree College Kabal" },
      ],
    },
  },
  {
    id: "drug-abuse-awareness-session",
    title: "Drug Abuse Awareness Session",
    category: "Public awareness",
    status: "completed",
    summary:
      "Experts addressed the legal, social and health consequences of addiction and encouraged collective youth action.",
    image: `${GALLERY_IMAGE_BASE}/dyo-activity-05.jpg`,
    alt: "Official event stage and presentation",
    officialSource: { label: "Official progress report →", url: JUNE_REPORT },
  },
];

export const findEvent = (id?: string) => EVENTS.find((e) => e.id === id);
