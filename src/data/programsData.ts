import type { Fact } from './opportunitiesData'

export interface ProgramBatch {
  batch: string
  period: string
  trainer: string
  venue: string
  reportLabel: string
  reportTo?: string
}

export interface ProgramDetail {
  title: string
  eyebrow: string
  lead: string
  objectives: string
  components: string[]
  batches: ProgramBatch[]
  partnersText: string
  sidebarFacts: Fact[]
  action: {
    label: string
    to: string
  }
}

export interface Program {
  id: string
  number: string
  title: string
  summary: string
  detail?: ProgramDetail
}

export const programs: Program[] = [
  {
    id: 'digital-ai-skills',
    number: '01',
    title: 'Digital & vocational skills',
    summary:
      'Documented work includes web development, advanced MS Office, artificial intelligence workshops and women’s vocational training.',
    detail: {
      title: 'Digital & AI Skills',
      eyebrow: 'Program area',
      lead: 'A long-term DYO program area for building practical digital capability, safe technology use and pathways into further learning and work.',
      objectives:
        'Build practical digital confidence among young people in District Swat through structured learning, guided practice and connections to additional training.',
      components: [
        'Foundational digital literacy',
        'Responsible AI awareness and practical use',
        'Online safety and information literacy',
        'Productivity, communication and collaboration',
        'Freelancing and employability orientation',
      ],
      batches: [
        {
          batch: 'Foundation batch',
          period: 'To be scheduled',
          trainer: 'Assigned by admin',
          venue: 'Jawan Markaz',
          reportLabel: 'Pending',
        },
        {
          batch: 'Introductory workshop',
          period: 'Archive example',
          trainer: 'Program team',
          venue: 'DYO Swat',
          reportLabel: 'View report',
          reportTo: '/news',
        },
      ],
      partnersText:
        'Verified trainer profiles and partner acknowledgements will be published for each approved batch.',
      sidebarFacts: [
        { label: 'Audience', value: 'Youth in District Swat' },
        { label: 'Delivery', value: 'Workshops and structured batches' },
        { label: 'Primary venue', value: 'Jawan Markaz / DYO facilities' },
      ],
      action: { label: 'View active batches', to: '/opportunities' },
    },
  },
  {
    id: 'career-development',
    number: '02',
    title: 'Career development',
    summary: 'Career direction, CV support, interviews and employability.',
  },
  {
    id: 'women-empowerment',
    number: '03',
    title: 'Women empowerment',
    summary: 'Skills, enterprise support and participation opportunities.',
  },
  {
    id: 'entrepreneurship',
    number: '04',
    title: 'Entrepreneurship',
    summary:
      'Entrepreneurship orientations, business incubation, coworking and Ehsaas Naujawan finance guidance.',
  },
  {
    id: 'leadership-community',
    number: '05',
    title: 'Leadership & community',
    summary:
      'Youth parliamentary sessions, peace leadership, constitutional awareness, dialogue and volunteer action.',
  },
  {
    id: 'creative-arts-wellbeing',
    number: '06',
    title: 'Creative arts & wellbeing',
    summary: 'Talent development, expression and social support pathways.',
  },
]
