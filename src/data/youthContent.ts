export interface YouthProfile {
  id?: string;
  number: string;
  category: string;
  title: string;
  text: string;
  link?: { to: string; label: string };
}

export interface PublicationStep {
  number: string;
  title: string;
  text: string;
}

// All copy below is taken word-for-word from the static HTML pages.
// Do not reword the consent / review text without DYO approval.

export const DEMO_NOTES = {
  emerging: {
    title: "Demonstration content",
    text: "These examples show the future profile format and do not represent real youth identities.",
  },
  talented: {
    title: "Demonstration content",
    text: "These cards demonstrate approved profile categories; they do not represent real youth identities.",
  },
  profiles: {
    title: "Demonstration content",
    text: "The profiles below show the publishing format; no real youth identity is represented.",
  },
};

export const EMERGING_PROFILES: YouthProfile[] = [
  {
    number: "01",
    category: "Skills learner",
    title: "Learning with direction",
    text: "New technical, vocational or creative skills supported by clear goals and consistent participation.",
  },
  {
    number: "02",
    category: "Early-stage creator",
    title: "An idea taking shape",
    text: "Writing, content, art, enterprise or a personal project moving from interest into practice.",
  },
  {
    number: "03",
    category: "Community participant",
    title: "Starting to serve",
    text: "Early volunteering, youth dialogue and local participation that demonstrate responsibility and initiative.",
  },
];

export const TALENTED_PROFILES: YouthProfile[] = [
  {
    number: "01",
    category: "Creative & media",
    title: "Original work with a voice",
    text: "Writers, poets, artists, musicians, filmmakers and responsible content creators with reviewed work.",
  },
  {
    number: "02",
    category: "Sport & performance",
    title: "Discipline in action",
    text: "Athletes and performers whose participation, awards or competitive results have been verified.",
  },
  {
    number: "03",
    category: "Enterprise & impact",
    title: "Ideas creating value",
    text: "Young entrepreneurs, innovators and social contributors building useful work for their communities.",
  },
];

export const ACTIVE_PATHS: YouthProfile[] = [
  {
    number: "01",
    category: "Emerging youth",
    title: "Potential in progress",
    text: "Young people beginning to build skills, community experience and a public contribution.",
    link: { to: "/emerging-youth", label: "Explore emerging youth →" },
  },
  {
    number: "02",
    category: "Talented youth",
    title: "Achievement worth recognising",
    text: "Reviewed profiles in arts, sport, enterprise, media, writing and social impact.",
    link: { to: "/talented-youth", label: "Explore talented youth →" },
  },
  {
    number: "03",
    category: "Training programs",
    title: "Skills for the next step",
    text: "Longer learning areas and their currently open registration batches.",
    link: { to: "/opportunities#programs", label: "Explore training programs →" },
  },
];

export const FEATURED_PROFILES: YouthProfile[] = [
  {
    id: "emerging",
    number: "01",
    category: "Emerging youth",
    title: "Potential in progress",
    text: "A reviewed introduction can show developing skills, community participation and future goals.",
    link: { to: "/youth-register", label: "Register your profile →" },
  },
  {
    id: "talented",
    number: "02",
    category: "Talented youth",
    title: "Achievement worth recognising",
    text: "Verified creative, athletic, enterprise or social-impact achievements can appear with consent.",
    link: { to: "/youth-register", label: "Register your talent →" },
  },
  {
    number: "03",
    category: "Community contribution",
    title: "Active youth profile",
    text: "Approved volunteer work and youth-led community participation can be presented here.",
    link: { to: "/volunteer", label: "Join as a volunteer →" },
  },
];

export const PUBLICATION_STEPS: PublicationStep[] = [
  { number: "01", title: "Submit privately", text: "A young person registers talent, volunteering or program participation." },
  { number: "02", title: "Administrative review", text: "DYO verifies the information and checks appropriate supporting material." },
  { number: "03", title: "Confirm consent", text: "The applicant chooses whether approved profile information may be public." },
  { number: "04", title: "Publish or withdraw", text: "Administrators publish selected details and can hide a profile when requested." },
];
