export interface YouthProfile {
  id?: string;
  number: string;
  category: string;
  title: string;
  text: string;
  portrait?: { url: string; altText: string } | null;
  publicDetails?: { biography: string; achievements: string; talents: Array<{ category: string; details: string | null }> };
  link?: { to: string; label: string };
}

export interface PublicationStep {
  number: string;
  title: string;
  text: string;
}

// All copy below is taken word-for-word from the static HTML pages.
// Do not reword the consent / review text without DYO approval.

export const ACTIVE_PATHS: YouthProfile[] = [
  {
    number: "01",
    category: "Emerging youth",
    title: "Potential in progress",
    text: "Young people beginning to build skills, community experience and a public contribution.",
    link: { to: "/emerging-youth", label: "Explore emerging youth" },
  },
  {
    number: "02",
    category: "Talented youth",
    title: "Achievement worth recognising",
    text: "Reviewed profiles in arts, sport, enterprise, media, writing and social impact.",
    link: { to: "/talented-youth", label: "Explore talented youth" },
  },
  {
    number: "03",
    category: "Training programs",
    title: "Skills for the next step",
    text: "Longer learning areas and their currently open registration batches.",
    link: { to: "/opportunities#programs", label: "Explore training programs" },
  },
];

export const PUBLICATION_STEPS: PublicationStep[] = [
  { number: "01", title: "Submit privately", text: "A young person registers talent, volunteering or program participation." },
  { number: "02", title: "Administrative review", text: "DYO verifies the information and checks appropriate supporting material." },
  { number: "03", title: "Confirm consent", text: "The applicant chooses whether approved profile information may be public." },
  { number: "04", title: "Publish or withdraw", text: "Administrators publish selected details and can hide a profile when requested." },
];
