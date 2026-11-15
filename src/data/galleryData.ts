import { GALLERY_IMAGE_BASE } from "./eventsData";

export interface GalleryPhoto {
  src: string;
  alt: string;
  category: string;
  title: string;
  variant?: "tall" | "wide";
  sourceUrl: string;
}

const SOURCE_POST =
  "https://www.facebook.com/dyoswat/posts/pfbid0VG2BWHQUKgacooERT52hYRdWGMZk99dqeXeinsxksLWKK9FYWKgmSzm4dG7hKuMbl";

export const GALLERY_PHOTOS: GalleryPhoto[] = [
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-01.jpg`,
    alt: "DYO Swat activity presentation and stage setup",
    category: "Official activity",
    title: "Learning and public engagement",
    variant: "tall",
    sourceUrl: SOURCE_POST,
  },
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-02.jpg`,
    alt: "Young people taking part in a DYO Swat learning session",
    category: "Youth participation",
    title: "Skills and knowledge session",
    sourceUrl: SOURCE_POST,
  },
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-03.jpg`,
    alt: "Participants at an official DYO Swat youth activity",
    category: "Education",
    title: "Interactive youth session",
    sourceUrl: SOURCE_POST,
  },
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-04.jpg`,
    alt: "DYO Swat youth program with participants and speakers",
    category: "Community learning",
    title: "Ideas shared with young people",
    sourceUrl: SOURCE_POST,
  },
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-05.jpg`,
    alt: "Stage and presentation at a District Youth Office Swat event",
    category: "Public event",
    title: "Program presentation",
    sourceUrl: SOURCE_POST,
  },
  {
    src: `${GALLERY_IMAGE_BASE}/dyo-activity-06.jpg`,
    alt: "Audience participating in a DYO Swat public activity",
    category: "Youth audience",
    title: "Participation across the district",
    variant: "wide",
    sourceUrl: SOURCE_POST,
  },
];
