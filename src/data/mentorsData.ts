export type MentorTone = 'default' | 'blue' | 'orange'

export interface Mentor {
  id: string
  initials: string
  name: string
  role: string
  summary: string
  format: string
  availability: string
  session: string
  tone: MentorTone
  isDemo?: boolean
}

export const mentors: Mentor[] = [
  {
    id: 'career',
    initials: 'AK',
    name: 'Ayesha Khan',
    role: 'Career & Education Mentor',
    summary: 'Guidance on study choices, scholarships, CV preparation and early-career planning.',
    format: 'Jawan Markaz / Online',
    availability: 'Tuesday & Thursday',
    session: '30 minutes',
    tone: 'default',
  },
  {
    id: 'digital',
    initials: 'BA',
    name: 'Bilal Ahmad',
    role: 'Digital & AI Skills Mentor',
    summary:
      'Practical direction for digital skills, responsible AI, portfolios and technology career routes.',
    format: 'Online / Skills Lab',
    availability: 'Monday & Wednesday',
    session: '30 minutes',
    tone: 'blue',
  },
  {
    id: 'enterprise',
    initials: 'SR',
    name: 'Sana Rahman',
    role: 'Enterprise & Leadership Mentor',
    summary:
      'Support with idea validation, basic business planning, confidence and community project leadership.',
    format: 'Jawan Markaz',
    availability: 'Friday & Saturday',
    session: '30 minutes',
    tone: 'orange',
  },
]

export const mentorById = (id: string | null | undefined): Mentor | undefined =>
  mentors.find((mentor) => mentor.id === id)
