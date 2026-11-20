export type DeliveryKind = 'opportunities' | 'programs' | 'batches' | 'events'
export type Publication = 'draft' | 'published' | 'archived'

type FieldsByKind = {
  opportunities: 'category' | 'organizer' | 'eligibility' | 'minAge' | 'maxAge'
    | 'gender' | 'location' | 'seats' | 'deadline' | 'applicationState' | 'requirements'
  programs: 'category' | 'organizer' | 'completionReport'
  batches: 'programId' | 'trainer' | 'venue' | 'start' | 'end' | 'opens'
    | 'closes' | 'capacity' | 'completionReport'
  events: 'venue' | 'map' | 'start' | 'end' | 'capacity' | 'registration'
    | 'partners' | 'attendance' | 'report' | 'gallery'
}

export type DeliveryRecord<K extends DeliveryKind> = {
  id: string
  title: string
  description: string
  publication: Publication
  updatedAt: string
  fields: Partial<Record<FieldsByKind[K], string>>
}

export interface DeliveryAdapter<K extends DeliveryKind> {
  list(): Promise<DeliveryRecord<K>[]>
  save(record: DeliveryRecord<K>): Promise<DeliveryRecord<K>>
}

type Field<K extends DeliveryKind> = {
  name: FieldsByKind[K]
  label: string
  type?: 'number' | 'datetime-local' | 'textarea' | 'url'
  required?: boolean
  options?: readonly string[]
}

export const deliveryKinds: DeliveryKind[] = ['opportunities', 'programs', 'batches', 'events']

export const publicationLabels: Record<Publication, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}

export const deliveryConfig: {
  [K in DeliveryKind]: { label: string; singular: string; fields: Field<K>[] }
} = {
  opportunities: { label: 'Opportunities', singular: 'opportunity', fields: [
    { name: 'category', label: 'Category', required: true },
    { name: 'organizer', label: 'Organizer', required: true },
    { name: 'eligibility', label: 'Eligibility', type: 'textarea', required: true },
    { name: 'minAge', label: 'Minimum age', type: 'number' },
    { name: 'maxAge', label: 'Maximum age', type: 'number' },
    { name: 'gender', label: 'Gender eligibility', options: ['All genders', 'Women', 'Men', 'See eligibility'] },
    { name: 'location', label: 'Location', required: true },
    { name: 'seats', label: 'Seats', type: 'number', required: true },
    { name: 'deadline', label: 'Application deadline', type: 'datetime-local', required: true },
    { name: 'applicationState', label: 'Application status', options: ['Planned', 'Open', 'Closed'], required: true },
    { name: 'requirements', label: 'Application requirements', type: 'textarea' },
  ] },
  programs: { label: 'Training programs', singular: 'training program', fields: [
    { name: 'category', label: 'Category', required: true },
    { name: 'organizer', label: 'Organizer', required: true },
    { name: 'completionReport', label: 'Program completion report', type: 'textarea' },
  ] },
  batches: { label: 'Program batches', singular: 'program batch', fields: [
    { name: 'programId', label: 'Training program', required: true },
    { name: 'trainer', label: 'Trainers', required: true },
    { name: 'venue', label: 'Venue', required: true },
    { name: 'start', label: 'Batch starts', type: 'datetime-local', required: true },
    { name: 'end', label: 'Batch ends', type: 'datetime-local', required: true },
    { name: 'opens', label: 'Registration opens', type: 'datetime-local', required: true },
    { name: 'closes', label: 'Registration closes', type: 'datetime-local', required: true },
    { name: 'capacity', label: 'Capacity', type: 'number', required: true },
    { name: 'completionReport', label: 'Batch completion report', type: 'textarea' },
  ] },
  events: { label: 'Events', singular: 'event', fields: [
    { name: 'venue', label: 'Venue', required: true },
    { name: 'map', label: 'Venue map URL', type: 'url' },
    { name: 'start', label: 'Event starts', type: 'datetime-local', required: true },
    { name: 'end', label: 'Event ends', type: 'datetime-local', required: true },
    { name: 'capacity', label: 'Capacity', type: 'number', required: true },
    { name: 'registration', label: 'Registration status', options: ['Planned', 'Open', 'Closed'], required: true },
    { name: 'partners', label: 'Partners' },
    { name: 'attendance', label: 'Attendance', type: 'number' },
    { name: 'report', label: 'Post-event report', type: 'textarea' },
    { name: 'gallery', label: 'Gallery album', options: ['Youth dialogue', 'Training activities', 'Community events'] },
  ] },
}

function seed<K extends DeliveryKind>(
  id: string,
  title: string,
  description: string,
  fields: DeliveryRecord<K>['fields'],
  publication: Publication = 'published',
): DeliveryRecord<K> {
  return { id, title, description, fields, publication, updatedAt: '2026-11-17T11:00:00.000Z' }
}

function demoAdapter<K extends DeliveryKind>(initial: DeliveryRecord<K>[]): DeliveryAdapter<K> {
  const records = new Map(initial.map(record => [record.id, record]))
  return {
    async list() {
      return structuredClone([...records.values()])
    },
    async save(record) {
      if (record.id && !records.has(record.id)) throw new Error('Record no longer exists')
      const saved = { ...record, id: record.id || crypto.randomUUID(), updatedAt: new Date().toISOString() }
      records.set(saved.id, structuredClone(saved))
      return saved
    },
  }
}

export const deliveryAdapters: { [K in DeliveryKind]: DeliveryAdapter<K> } = {
  opportunities: demoAdapter([
    seed<'opportunities'>('skills-grant', 'Digital skills grant', 'Support for youth pursuing digital skills courses.', {
      category: 'Skills', organizer: 'DYO Swat', eligibility: 'Youth residing in Swat',
      minAge: '18', maxAge: '29', gender: 'All genders', location: 'Swat', seats: '30',
      deadline: '2026-12-15T17:00', applicationState: 'Open', requirements: 'Proof of residence',
    }),
    seed<'opportunities'>('career-clinic', 'Career clinic', 'One-to-one career guidance for local youth.', {
      category: 'Careers', organizer: 'DYO Swat', eligibility: 'Open to local youth',
      location: 'Mingora', seats: '20', deadline: '2026-12-19T17:00', applicationState: 'Planned',
    }, 'draft'),
  ]),
  programs: demoAdapter([
    seed<'programs'>('digital-skills', 'Digital & AI skills', 'A practical introduction to digital tools and responsible AI use.', {
      category: 'Skills', organizer: 'DYO Swat',
    }),
  ]),
  batches: demoAdapter([
    seed<'batches'>('digital-skills-winter', 'Digital skills winter batch', 'Hands-on training in Mingora.', {
      programId: 'digital-skills', trainer: 'Demo training team', venue: 'Jawan Markaz',
      start: '2026-12-21T09:00', end: '2026-12-23T16:00',
      opens: '2026-11-20T09:00', closes: '2026-12-19T17:00', capacity: '24',
    }),
  ]),
  events: demoAdapter([
    seed<'events'>('youth-dialogue', 'Youth dialogue', 'A facilitated discussion on youth services in Swat.', {
      venue: 'Jawan Markaz', start: '2026-12-12T09:00', end: '2026-12-12T12:00',
      capacity: '60', registration: 'Open', partners: 'Demo youth council',
    }),
  ]),
}

