export interface Registration {
  id: string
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
    title: 'Youth Talent Registry', image: '/assets/images/gallery/dyo-activity-06.jpg',
    imageAlt: 'Young people participating in a DYO Swat district activity',
    description: 'Register creative, athletic, social and entrepreneurial talent from across District Swat.',
    facts: [['Age', '15 to 29'], ['Location', 'District Swat'], ['Gender', 'All'], ['Deadline', 'Admin managed']],
    caption: 'For young people across Swat', action: 'Register', to: '/register',
  },
  {
    id: '02', tone: 'digital', status: 'Deadline 18 Nov', category: 'Official women’s training',
    title: 'Free Professional Beautician Course', image: '/assets/images/gallery/dyo-activity-02.jpg',
    imageAlt: 'Young people taking part in a practical DYO Swat learning session',
    description: 'A one-month professional course for young women at Lady Care Beauty Salon & Training Center.',
    facts: [['Gender', 'Female only'], ['Location', 'Saidu Sharif'], ['Starts', '20 Nov 2026'], ['Apply by', '18 Nov 2026']],
    caption: 'Official DYO program', action: 'Apply', to: '/apply',
  },
  {
    id: '03', tone: 'women', status: 'Ongoing service', category: 'Jawan Markaz',
    title: 'Career & Enterprise Support', image: '/assets/images/gallery/dyo-activity-05.jpg',
    imageAlt: 'Presentation during an official District Youth Office Swat program',
    description: 'Career counselling, coworking, incubation, IT and vocational guidance for young people.',
    facts: [['Officer', 'Haider Ali'], ['Location', 'Saidu Sharif'], ['Phone', '0946-728395'], ['Access', 'Contact office']],
    caption: 'Official facility service', action: 'Explore', to: '/jawan-markaz',
  },
]

export const homeEvents: HomeEvent[] = [
  { state: 'Upcoming', date: '20 Nov 2026', title: 'Professional Beautician Course', text: 'Lady Care Beauty Salon & Training Center · Apply by 18 November.', image: 'dyo-activity-01.jpg' },
  { state: 'Recent', date: '07 Nov 2026', title: 'Entrepreneurship Orientation', text: 'Practical enterprise learning through District Youth Affairs Swat.', image: 'dyo-activity-03.jpg' },
  { state: 'Completed', date: 'District activity', title: 'Skills and Youth Participation', text: 'Sessions connecting learning, leadership and community participation.', image: 'dyo-activity-04.jpg' },
]
