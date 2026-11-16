export type OpportunityCategory =
  | 'training'
  | 'scholarship'
  | 'entrepreneurship'
  | 'jobs'
  | 'competition'
  | 'volunteer'
  | 'finance'
  | 'talent'

export type OpportunityStatus = 'open' | 'closing' | 'sample' | 'closed'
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
  { value: 'sample', label: 'Sample listings' },
  { value: 'closed', label: 'Closed' },
]

export const opportunities: Opportunity[] = [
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
    id: 'digital-ai-skills-lab',
    category: 'training',
    categoryLabel: 'Sample course & training',
    status: 'sample',
    statusLabel: 'Sample listing',
    tone: 'default',
    title: 'Digital & AI Skills Lab',
    description: 'Foundational digital skills, responsible AI use and practical tools for learning and work.',
    facts: [
      { label: 'Eligibility', value: 'Basic literacy' },
      { label: 'Age', value: '18 to 29' },
      { label: 'Gender', value: 'All' },
      { label: 'Location', value: 'Saidu Sharif' },
      { label: 'Seats', value: '30' },
      { label: 'Organizer', value: 'DYO Swat' },
    ],
    actions: [
      { label: 'Details', to: '/opportunities/digital-ai-skills-lab', variant: 'default' },
      { label: 'Preview form', to: '/apply', variant: 'dark' },
    ],
    detail: {
      eyebrow: 'Courses & training',
      lead: 'A structured sample opportunity showing how DYO Swat will present eligibility, seats, venue, deadlines and the complete application journey.',
      note: {
        strong: 'Sample record',
        text: 'Program dates and capacity shown here are prototype content and must be confirmed before publication.',
      },
      about:
        'The Digital & AI Skills Lab introduces practical digital workflows, online safety, productivity tools, responsible AI use and pathways for continued learning. Sessions combine instruction with guided exercises.',
      learnings: [
        'Digital productivity and online collaboration',
        'Responsible use of AI-assisted tools',
        'Research, communication and presentation skills',
        'Online safety, privacy and misinformation awareness',
        'Next steps for freelancing, study and employment',
      ],
      eligibility: [
        'Resident of District Swat',
        '18 to 29 years old on the closing date',
        'Available for the full training schedule',
        'Basic reading and smartphone or computer familiarity',
        'Women and persons with disabilities are encouraged to apply',
      ],
      documents: [
        'CNIC or Form-B copy',
        'Recent photograph',
        'Proof of Swat residence if requested',
        'Education certificate where applicable',
      ],
      selectionSteps: [
        'Submit the online application before the deadline.',
        'Receive a reference number by email or SMS.',
        'DYO staff review eligibility and documents.',
        'Shortlisted applicants receive schedule confirmation.',
        'Track progress using reference number and phone number.',
      ],
      sidebarFacts: [
        { label: 'Age range', value: '18 to 29 years' },
        { label: 'Gender', value: 'All genders' },
        { label: 'Location', value: 'Jawan Markaz, Saidu Sharif' },
        { label: 'Seats', value: '30 participants' },
        { label: 'Organizer', value: 'District Youth Office Swat' },
        { label: 'Deadline', value: 'To be confirmed by admin' },
      ],
      applyAction: { label: 'Apply now', to: '/apply' },
    },
  },
  {
    id: 'beautician-course',
    category: 'training',
    categoryLabel: 'Official women’s training',
    status: 'closing',
    statusLabel: 'Deadline 18 Nov 2026',
    tone: 'blue',
    title: 'One-Month Free Professional Beautician Course',
    description: 'A free professional course for young women, announced by District Youth Affairs Swat.',
    facts: [
      { label: 'Eligibility', value: 'Young women' },
      { label: 'Start date', value: '20 Nov 2026' },
      { label: 'Gender', value: 'Female only' },
      { label: 'Venue', value: 'Lady Care Beauty Salon & Training Center' },
      { label: 'Area', value: 'College Colony, Saidu Sharif' },
      { label: 'Apply', value: 'WhatsApp 0340-5015979' },
    ],
    actions: [
      {
        label: 'Official post',
        href: 'https://www.facebook.com/dyoswat/posts/pfbid0Hk6JGmSrR1KFNhz65FimUkiwtjGgNUcyqGPzUuvnFYC5Pzbwg6eFDH8T7vsRPgoTl',
        variant: 'default',
      },
      { label: 'Apply', to: '/apply', variant: 'dark' },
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
        'Confirm the current deadline and seat availability with DYO Swat.',
        'Submit the application with the required documents.',
        'Receive a reference number and wait for confirmation.',
        'Track progress using the reference number and phone number.',
      ],
      sidebarFacts: [
        { label: 'Start date', value: '20 Nov 2026' },
        { label: 'Deadline', value: '18 Nov 2026' },
        { label: 'Gender', value: 'Female only' },
        { label: 'Venue', value: 'Lady Care Beauty Salon & Training Center' },
        { label: 'Area', value: 'College Colony, Saidu Sharif' },
        { label: 'Apply', value: 'WhatsApp 0340-5015979' },
      ],
      applyAction: { label: 'Apply now', to: '/apply' },
    },
  },
  {
    id: 'business-idea-clinic',
    category: 'entrepreneurship',
    categoryLabel: 'Sample entrepreneurship',
    status: 'sample',
    statusLabel: 'Sample listing',
    tone: 'default',
    title: 'Business Idea Clinic',
    description: 'Guidance for refining an idea, understanding customers and planning the first steps.',
    facts: [
      { label: 'Eligibility', value: 'Idea-stage founders' },
      { label: 'Age', value: '18 to 29' },
      { label: 'Gender', value: 'All' },
      { label: 'Location', value: 'Jawan Markaz' },
      { label: 'Seats', value: '20' },
      { label: 'Organizer', value: 'DYO Swat' },
    ],
    actions: [
      { label: 'Details', to: '/opportunities/business-idea-clinic', variant: 'default' },
      { label: 'Preview form', to: '/apply', variant: 'dark' },
    ],
    detail: {
      eyebrow: 'Entrepreneurship',
      lead: 'Guidance for refining an idea, understanding customers and planning the first steps.',
      note: {
        strong: 'Sample record',
        text: 'Session dates, trainers and capacity are prototype content and must be confirmed before publication.',
      },
      about:
        'The Business Idea Clinic supports idea-stage founders with practical guidance on refining a concept, understanding customers and planning a first set of actions.',
      eligibility: [
        'Idea-stage founders',
        '18 to 29 years old',
        'Resident of District Swat',
        'Available for the clinic schedule',
      ],
      documents: [
        'CNIC or Form-B copy',
        'Recent photograph',
        'Proof of Swat residence if requested',
      ],
      selectionSteps: [
        'Submit the online application before the deadline.',
        'Receive a reference number by email or SMS.',
        'DYO staff review eligibility and the submitted idea summary.',
        'Shortlisted applicants receive schedule confirmation.',
        'Track progress using reference number and phone number.',
      ],
      sidebarFacts: [
        { label: 'Age range', value: '18 to 29 years' },
        { label: 'Gender', value: 'All genders' },
        { label: 'Location', value: 'Jawan Markaz' },
        { label: 'Seats', value: '20 participants' },
        { label: 'Organizer', value: 'District Youth Office Swat' },
        { label: 'Deadline', value: 'To be confirmed by admin' },
      ],
      applyAction: { label: 'Apply now', to: '/apply' },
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

export const defaultApplyOpportunityId = 'digital-ai-skills-lab'

export function getApplyOpportunity(opportunityId?: string | null): Opportunity | undefined {
  return (
    opportunities.find((opportunity) => opportunity.id === opportunityId) ??
    opportunities.find((opportunity) => opportunity.id === defaultApplyOpportunityId)
  )
}
