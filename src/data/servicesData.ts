export const appointmentRequestTypes = [
  'Coworking space',
  'Career counselling',
  'Business incubation',
  'Psychosocial guidance',
  'Auditorium / workshop facility',
  'Ehsaas Naujawan guidance',
] as const

export type AppointmentRequestType = (typeof appointmentRequestTypes)[number]

export type ServiceAction =
  | { kind: 'link'; label: string; to: string }
  | { kind: 'appointment'; label: string; requestType: AppointmentRequestType }

export interface Service {
  id: string
  number: string
  title: string
  description: string
  action: ServiceAction
}

export const youthServices: Service[] = [
  {
    id: 'career-counselling',
    number: '01',
    title: 'Career counselling',
    description: 'Education choices, career planning, CV review, interview preparation and referrals.',
    action: { kind: 'appointment', label: 'Request counselling', requestType: 'Career counselling' },
  },
  {
    id: 'training-employability',
    number: '02',
    title: 'Training & employability',
    description: 'Skills courses, employability preparation and information about active training batches.',
    action: { kind: 'link', label: 'Find training', to: '/opportunities' },
  },
  {
    id: 'entrepreneurship-support',
    number: '03',
    title: 'Entrepreneurship support',
    description: 'Idea guidance, incubation pathways, coworking and finance information.',
    action: { kind: 'link', label: 'Explore support', to: '/jawan-markaz' },
  },
  {
    id: 'volunteer-registration',
    number: '04',
    title: 'Volunteer registration',
    description: 'Join district-level community, awareness, culture and emergency-support activities.',
    action: { kind: 'link', label: 'Register as volunteer', to: '/volunteer' },
  },
  {
    id: 'scholarship-guidance',
    number: '05',
    title: 'Scholarship guidance',
    description: 'Information support for understanding published scholarship criteria and applications.',
    action: { kind: 'link', label: 'Browse scholarships', to: '/opportunities' },
  },
  {
    id: 'youth-organization-support',
    number: '06',
    title: 'Youth organization support',
    description: 'Guidance for youth groups planning lawful community activities and partnerships.',
    action: { kind: 'link', label: 'Contact DYO', to: '/contact' },
  },
  {
    id: 'sponsorship-partnership',
    number: '07',
    title: 'Sponsorship & partnership',
    description: 'A formal route for partnership proposals, sponsorship requests and institutional collaboration.',
    action: { kind: 'link', label: 'Submit an inquiry', to: '/contact' },
  },
  {
    id: 'facility-booking',
    number: '08',
    title: 'Facility booking',
    description: 'Requests for approved use of coworking, workshop and auditorium facilities.',
    action: { kind: 'appointment', label: 'Request a facility', requestType: 'Auditorium / workshop facility' },
  },
  {
    id: 'complaints-suggestions',
    number: '09',
    title: 'Complaints & suggestions',
    description: 'Share feedback, report a service concern or suggest an improvement.',
    action: { kind: 'link', label: 'Send feedback', to: '/contact#feedback' },
  },
]

export const jawanMarkazServices: Service[] = [
  {
    id: 'coworking-space',
    number: '01',
    title: 'Coworking space',
    description: 'A shared environment for study, project work, teams and early-stage ideas.',
    action: { kind: 'appointment', label: 'Request access', requestType: 'Coworking space' },
  },
  {
    id: 'career-counselling',
    number: '02',
    title: 'Career counselling',
    description: 'Guidance on education, CVs, interviews, employment and career decisions.',
    action: { kind: 'appointment', label: 'Book guidance', requestType: 'Career counselling' },
  },
  {
    id: 'business-incubation',
    number: '03',
    title: 'Business incubation',
    description: 'Idea development, mentoring direction and connections to entrepreneurship support.',
    action: { kind: 'appointment', label: 'Discuss an idea', requestType: 'Business incubation' },
  },
  {
    id: 'psychosocial-guidance',
    number: '04',
    title: 'Psychosocial guidance',
    description: 'Confidential information, initial guidance and referral to appropriate support.',
    action: { kind: 'appointment', label: 'Request guidance', requestType: 'Psychosocial guidance' },
  },
  {
    id: 'auditorium-workshops',
    number: '05',
    title: 'Auditorium & workshops',
    description: 'Spaces for approved youth workshops, dialogues and community activities.',
    action: {
      kind: 'appointment',
      label: 'Request a facility',
      requestType: 'Auditorium / workshop facility',
    },
  },
  {
    id: 'ehsaas-naujawan',
    number: '06',
    title: 'Ehsaas Naujawan guidance',
    description: 'Information support for understanding relevant youth finance pathways and requirements.',
    action: {
      kind: 'appointment',
      label: 'Book information visit',
      requestType: 'Ehsaas Naujawan guidance',
    },
  },
]
