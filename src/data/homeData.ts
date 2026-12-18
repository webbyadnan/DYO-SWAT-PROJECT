import {
  DEFAULT_YNDSEDP_CONTENT,
  YNDSEDP_PROGRAM_SLUG,
  YNDSEDP_PROGRAM_TITLE,
} from '../../shared/yndsedp'

export interface Registration {
  id: string
  kind?: 'yndsedp'
  programSlug?: string
  tone: 'talent' | 'digital' | 'women'
  status: string
  category: string
  title: string
  image: string
  imageAlt: string
  description: string
  facts: Array<[term: string, detail: string]>
  caption: string
  action: string
  to: string
}

export interface HomeEvent {
  state: 'Upcoming' | 'Recent' | 'Completed'
  date: string
  title: string
  text: string
  image: string
}

export const registrations: Registration[] = [
  {
    id: '01', tone: 'talent', status: 'Open', category: 'Talent program',
    title: 'Youth Talent Registry', image: '/assets/images/programs/youth-talent-registry.jpg',
    imageAlt: 'Young men from Swat presenting talents in art, music, sport, writing and content creation',
    description: 'Register creative, athletic, social and entrepreneurial talent from across District Swat.',
    facts: [['Age', '15 to 29'], ['Location', 'District Swat'], ['Gender', 'All'], ['Deadline', 'Admin managed']],
    caption: 'For young people across Swat', action: 'Register', to: '/register',
  },
  {
    id: 'YN', kind: 'yndsedp', programSlug: YNDSEDP_PROGRAM_SLUG,
    tone: 'digital', status: 'Open', category: 'Courses & training',
    title: YNDSEDP_PROGRAM_TITLE,
    image: DEFAULT_YNDSEDP_CONTENT.cardImageUrl ?? '/assets/images/programs/digital-skills-in-practice.jpg',
    imageAlt: DEFAULT_YNDSEDP_CONTENT.cardImageAlt ?? 'Young people learning practical digital skills with a trainer in Swat',
    description:
      'A free digital skills and entrepreneurship program for the youth and entrepreneurs of District Swat.',
    facts: [
      ['Eligibility', 'Youth & entrepreneurs of District Swat'],
      ['Gender', 'Male & Female'],
      ['Location', 'Near Grassy Ground, DYO Office, Swat'],
      ['Organizer', 'District Administration & District Youth Affairs Swat'],
    ],
    caption: 'District Administration & District Youth Affairs Swat',
    action: 'Apply',
    to: `/opportunities?program=${YNDSEDP_PROGRAM_SLUG}`,
  },
  {
    id: '03', tone: 'women', status: 'Ongoing service', category: 'Jawan Markaz',
    title: 'Career & Enterprise Support', image: '/assets/images/programs/career-enterprise-support.jpg',
    imageAlt: 'Career counsellor guiding two young men through a business and career plan',
    description: 'Career counselling, coworking, incubation, IT and vocational guidance for young people.',
    facts: [['Officer', 'Haider Ali'], ['Location', 'Saidu Sharif'], ['Phone', '0946-728395'], ['Access', 'Contact office']],
    caption: 'Official facility service', action: 'Explore', to: '/jawan-markaz',
  },
]

export const homeEvents: HomeEvent[] = [
  { state: 'Recent', date: 'Started 20 Nov 2026', title: 'Professional Beautician Course', text: 'Lady Care Beauty Salon & Training Center · Registration closed 18 November.', image: 'dyo-activity-01.jpg' },
  { state: 'Recent', date: '07 Nov 2026', title: 'Entrepreneurship Orientation', text: 'Practical enterprise learning through District Youth Affairs Swat.', image: 'dyo-activity-03.jpg' },
  { state: 'Completed', date: 'District activity', title: 'Skills and Youth Participation', text: 'Sessions connecting learning, leadership and community participation.', image: 'dyo-activity-04.jpg' },
]
