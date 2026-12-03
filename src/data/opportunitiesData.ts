export type OpportunityCategory =
  | 'training'
  | 'scholarship'
  | 'entrepreneurship'
  | 'jobs'
  | 'competition'
  | 'volunteer'
  | 'finance'
  | 'talent'

export type OpportunityStatus = 'open' | 'closing' | 'closed'
export type OpportunityTone = 'default' | 'lime' | 'blue'
export type OpportunityActionVariant = 'default' | 'dark'

export interface Fact {
  label: string
  value: string
}

export interface OpportunityAction {
  label: string
  to?: string
  href?: string
  variant?: OpportunityActionVariant
}

export interface OpportunityDetail {
  eyebrow: string
  lead: string
  note?: {
    strong: string
    text: string
  }
  about: string
  learnings?: string[]
  eligibility?: string[]
  documents?: string[]
  selectionSteps?: string[]
  sidebarFacts: Fact[]
  applyAction?: {
    label: string
    to: string
  }
}

export interface Opportunity {
  id: string
  category: OpportunityCategory
  categoryLabel: string
  status: OpportunityStatus
  statusLabel: string
  tone: OpportunityTone
  title: string
  description: string
  image?: { src: string; alt: string }
  facts: Fact[]
  actions: OpportunityAction[]
  detail: OpportunityDetail
}

export interface FilterOption<Value extends string> {
  value: Value
  label: string
}

export const opportunityCategoryOptions: Array<FilterOption<OpportunityCategory | 'all'>> = [
  { value: 'all', label: 'All categories' },
  { value: 'training', label: 'Courses & training' },
  { value: 'scholarship', label: 'Scholarships' },
  { value: 'entrepreneurship', label: 'Entrepreneurship' },
  { value: 'jobs', label: 'Internships & jobs' },
  { value: 'competition', label: 'Competitions' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'finance', label: 'Grants & loans' },
  { value: 'talent', label: 'Talent programs' },
]

export const opportunityStatusOptions: Array<FilterOption<OpportunityStatus | 'all'>> = [
  { value: 'all', label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'closing', label: 'Closing soon' },
  { value: 'closed', label: 'Closed' },
]

const opportunityRecords: Opportunity[] = [
  {
    id: 'youth-talent-registry',
    category: 'talent',
    categoryLabel: 'Talent program',
    status: 'open',
    statusLabel: 'Open',
    tone: 'lime',
    title: 'Youth Talent Registry',
    description: 'Register creative, athletic, social and entrepreneurial talent from across District Swat.',
    facts: [
      { label: 'Eligibility', value: 'Swat residents' },
      { label: 'Age', value: '15 to 29' },
      { label: 'Gender', value: 'All' },
      { label: 'Location', value: 'District Swat' },
      { label: 'Seats', value: 'Open registry' },
      { label: 'Organizer', value: 'DYO Swat' },
    ],
    actions: [
      { label: 'Details', to: '/opportunities/youth-talent-registry', variant: 'default' },
      { label: 'Register', to: '/register', variant: 'dark' },
    ],
    detail: {
      eyebrow: 'Talent program',
      lead: 'Register creative, athletic, social and entrepreneurial talent from across District Swat.',
      note: {
        strong: 'Official registry',
        text: 'Registration is open. Submitted profiles remain private until DYO review and explicit consent.',
      },
      about:
        'The Youth Talent Registry helps DYO Swat understand the skills, achievements and ambitions of young people across the district. Registration does not publish a profile automatically.',
      eligibility: [
        'Resident of District Swat',
        '15 to 29 years old',
        'All genders',
        'Creative, athletic, social or entrepreneurial talent',
      ],
      sidebarFacts: [
        { label: 'Age range', value: '15 to 29 years' },
        { label: 'Gender', value: 'All genders' },
        { label: 'Location', value: 'District Swat' },
        { label: 'Seats', value: 'Open registry' },
        { label: 'Organizer', value: 'District Youth Office Swat' },
        { label: 'Publication', value: 'Review and consent required' },
      ],
      applyAction: { label: 'Register talent', to: '/register' },
    },
  },
  {
    id: 'beautician-course',
    category: 'training',
    categoryLabel: 'Official women’s training',
    status: 'closed',
    statusLabel: 'Registration closed',
    tone: 'blue',
    title: 'One-Month Free Professional Beautician Course',
    description: 'A free professional course for young women, announced by District Youth Affairs Swat.',
    facts: [
      { label: 'Eligibility', value: 'Young women' },
      { label: 'Start date', value: '20 Nov 2026' },
      { label: 'Gender', value: 'Female only' },
      { label: 'Venue', value: 'Lady Care Beauty Salon & Training Center' },
      { label: 'Area', value: 'College Colony, Saidu Sharif' },
      { label: 'Registration', value: 'Closed 18 Nov 2026' },
    ],
    actions: [
      {
        label: 'Official post',
        href: 'https://www.facebook.com/dyoswat/posts/pfbid0Hk6JGmSrR1KFNhz65FimUkiwtjGgNUcyqGPzUuvnFYC5Pzbwg6eFDH8T7vsRPgoTl',
        variant: 'default',
      },
    ],
    detail: {
      eyebrow: 'Official women’s training',
      lead: 'A free professional course for young women, announced by District Youth Affairs Swat.',
      note: {
        strong: 'Official announcement',
        text: 'Confirm dates, seats and venue details with DYO Swat before travelling or applying.',
      },
      about:
        'The one-month professional beautician course is delivered at Lady Care Beauty Salon & Training Center in College Colony, Saidu Sharif. The announcement was published by District Youth Affairs Swat.',
      eligibility: [
        'Young women',
        'Available for the one-month course starting 20 November 2026',
        'Able to attend at Lady Care Beauty Salon & Training Center, College Colony, Saidu Sharif',
      ],
      documents: [
        'CNIC or Form-B copy',
        'Recent photograph',
        'Proof of Swat residence if requested',
      ],
      selectionSteps: [
        'Registration closed on 18 November 2026.',
        'Use the official post to review the published announcement.',
        'Contact DYO Swat for information about future training batches.',
      ],
      sidebarFacts: [
        { label: 'Start date', value: '20 Nov 2026' },
        { label: 'Deadline', value: '18 Nov 2026' },
        { label: 'Gender', value: 'Female only' },
        { label: 'Venue', value: 'Lady Care Beauty Salon & Training Center' },
        { label: 'Area', value: 'College Colony, Saidu Sharif' },
        { label: 'Registration', value: 'Closed' },
      ],
    },
  },
  {
    id: 'district-youth-volunteer-pool',
    category: 'volunteer',
    categoryLabel: 'Volunteer',
    status: 'open',
    statusLabel: 'Open',
    tone: 'default',
    title: 'District Youth Volunteer Pool',
    description: 'Join a verified pool for community, cultural, awareness and emergency-support activities.',
    facts: [
      { label: 'Eligibility', value: 'Swat residents' },
      { label: 'Age', value: '15 to 29' },
      { label: 'Gender', value: 'All' },
      { label: 'Location', value: 'District-wide' },
      { label: 'Seats', value: 'Open registry' },
      { label: 'Organizer', value: 'DYO Swat' },
    ],
    actions: [
      { label: 'Details', to: '/opportunities/district-youth-volunteer-pool', variant: 'default' },
      { label: 'Volunteer', to: '/volunteer', variant: 'dark' },
    ],
    detail: {
      eyebrow: 'Volunteer',
      lead: 'Join a verified youth volunteer pool for community, culture, awareness and emergency-support activities coordinated by DYO Swat.',
      note: {
        strong: 'Registration does not guarantee deployment',
        text: 'DYO staff match volunteers to approved activities based on location, availability, skills and safeguarding requirements.',
      },
      about:
        'The District Youth Volunteer Pool connects young people with approved community, cultural, awareness and emergency-support activities across Swat.',
      eligibility: [
        'Resident of District Swat',
        '15 to 29 years old',
        'All genders',
        'Available for approved volunteer activities',
      ],
      sidebarFacts: [
        { label: 'Age range', value: '15 to 29 years' },
        { label: 'Gender', value: 'All genders' },
        { label: 'Location', value: 'District-wide' },
        { label: 'Seats', value: 'Open registry' },
        { label: 'Organizer', value: 'District Youth Office Swat' },
        { label: 'Deployment', value: 'Matched by DYO staff' },
      ],
      applyAction: { label: 'Join volunteer pool', to: '/volunteer' },
    },
  },
]

export const opportunities: Opportunity[] = opportunityRecords

export const defaultApplyOpportunityId = 'youth-talent-registry'

export function getApplyOpportunity(opportunityId?: string | null): Opportunity | undefined {
  return (
    opportunities.find((opportunity) => opportunity.id === opportunityId) ??
    opportunities.find((opportunity) => opportunity.id === defaultApplyOpportunityId)
  )
}
