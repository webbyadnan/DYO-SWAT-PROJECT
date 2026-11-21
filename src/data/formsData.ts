export interface FormOption {
  value: string
  label: string
}

export const genderOptions: FormOption[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
]

export const talentCategoryOptions: FormOption[] = [
  { value: 'writers', label: 'Writers and authors' },
  { value: 'content', label: 'Content creators' },
  { value: 'poets', label: 'Poets' },
  { value: 'musicians', label: 'Musicians' },
  { value: 'artists', label: 'Artists and painters' },
  { value: 'social', label: 'Social workers' },
  { value: 'athletes', label: 'Athletes' },
  { value: 'entrepreneurs', label: 'Entrepreneurs' },
  { value: 'other', label: 'Other achievements' },
]

export const volunteerInterestOptions: FormOption[] = [
  { value: 'community-outreach', label: 'Community outreach' },
  { value: 'event-support', label: 'Event support' },
  { value: 'environmental-action', label: 'Environmental action' },
  { value: 'cultural-activities', label: 'Cultural activities' },
  { value: 'digital-awareness', label: 'Digital awareness' },
  { value: 'emergency-support', label: 'Emergency support' },
]

export const availabilityOptions: FormOption[] = [
  { value: 'weekdays', label: 'Weekdays' },
  { value: 'weekends', label: 'Weekends' },
  { value: 'evenings', label: 'Evenings' },
  { value: 'flexible', label: 'Flexible' },
]

export const preferredContactOptions: FormOption[] = [
  { value: 'sms', label: 'SMS' },
  { value: 'phone', label: 'Phone call' },
  { value: 'email', label: 'Email' },
]

export const eligibilityConfirmationOptions: FormOption[] = [
  { value: 'resident', label: 'I am a resident of District Swat.' },
  { value: 'age', label: 'I am within the stated age range.' },
  { value: 'schedule', label: 'I can attend the complete schedule.' },
  { value: 'documents', label: 'I have reviewed the required documents.' },
]

export const applicationConfirmationOptions: FormOption[] = [
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
  { value: 'both', label: 'Both SMS and email' },
]

export interface StatusStep {
  step: string
  title: string
  description: string
  status: string
}

export const mockApplicationStatusSteps: StatusStep[] = [
  {
    step: '1',
    title: 'Application received',
    description: 'Form and documents submitted.',
    status: 'Complete',
  },
  {
    step: '2',
    title: 'Eligibility review',
    description: 'DYO staff check criteria and documents.',
    status: 'In progress',
  },
  {
    step: '3',
    title: 'Final decision',
    description: 'Confirmation or next steps sent by SMS/email.',
    status: 'Pending',
  },
]
