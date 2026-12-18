import { listAdminContent, saveAdminContent ,deleteAdminContent} from '../contentApi'

export type DeliveryKind = 'opportunities' | 'programs' | 'batches' | 'events'
export type Publication = 'draft' | 'published' | 'archived'

type FieldsByKind = {
  opportunities: 'category' | 'organizer' | 'eligibility' | 'minAge' | 'maxAge'
    | 'gender' | 'location' | 'seats' | 'deadline' | 'applicationState' | 'requirements' | 'coverMediaId'
    | 'applicationsReceived' | 'activeApplications' | 'approvedApplications' | 'remainingSeats' | 'coverPosition' | 'mediaIds'
  programs: 'category' | 'organizer' | 'completionReport' | 'coverMediaId' | 'coverPosition' | 'mediaIds'
  batches: 'programId' | 'trainer' | 'venue' | 'start' | 'end' | 'opens'
    | 'closes' | 'capacity' | 'completionReport'
  events: 'venue' | 'map' | 'start' | 'end' | 'capacity' | 'registration'
    | 'partners' | 'attendance' | 'report' | 'gallery' | 'coverMediaId' | 'mediaIds' | 'coverPosition'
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
  delete(id: string): Promise<void>
}

type Field<K extends DeliveryKind> = {
  name: FieldsByKind[K]
  label: string
  type?: 'number' | 'datetime-local' | 'textarea' | 'url' | 'asset'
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
    { name: 'seats', label: 'Seat limit (blank means unlimited)', type: 'number' },
    { name: 'deadline', label: 'Application deadline (optional)', type: 'datetime-local' },
    { name: 'applicationState', label: 'Application status', options: ['Planned', 'Open', 'Closed'], required: true },
    { name: 'requirements', label: 'Additional application requirements (optional)', type: 'textarea' },
    { name: 'coverMediaId', label: 'Public images (first image is the cover)', type: 'asset' },
  ] },
  programs: { label: 'Training programs', singular: 'training program', fields: [
    { name: 'category', label: 'Category', required: true },
    { name: 'organizer', label: 'Organizer', required: true },
    { name: 'completionReport', label: 'Program completion report', type: 'textarea' },
    { name: 'coverMediaId', label: 'Program images (first image is the cover)', type: 'asset' },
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
    { name: 'venue', label: 'Venue' },
    { name: 'map', label: 'Venue map URL', type: 'url' },
    { name: 'start', label: 'Event starts', type: 'datetime-local' },
    { name: 'end', label: 'Event ends', type: 'datetime-local' },
    { name: 'capacity', label: 'Capacity', type: 'number' },
    { name: 'registration', label: 'Registration status', options: ['Planned', 'Open', 'Closed'], required: true },
    { name: 'partners', label: 'Partners' },
    { name: 'attendance', label: 'Attendance', type: 'number' },
    { name: 'report', label: 'Post-event report', type: 'textarea', required: true },
    { name: 'gallery', label: 'Gallery album', options: ['Youth dialogue', 'Training activities', 'Community events'] },
    { name: 'coverMediaId', label: 'Event images (first image is the cover)', type: 'asset', required: true },
  ] },
}

function apiAdapter<K extends DeliveryKind>(kind: K): DeliveryAdapter<K> {
  return {
    async list() {
      const records = await listAdminContent(kind)
      return records.map(record => {
        const { description = '', ...fields } = record.values
        return {
          id: record.id,
          title: record.title,
          description,
          publication: record.publication === 'ready' ? 'draft' : record.publication,
          updatedAt: record.updatedAt,
          fields: fields as DeliveryRecord<K>['fields'],
        }
      })
    },
    async save(record) {
      const saved = await saveAdminContent({
        ...(record.id ? { id: record.id } : {}),
        kind,
        title: record.title,
        publication: record.publication,
        order: 0,
        values: { description: record.description, ...record.fields },
      })
      const { description = '', ...fields } = saved.values
      return {
        id: saved.id,
        title: saved.title,
        description,
        publication: saved.publication === 'ready' ? 'draft' : saved.publication,
        updatedAt: saved.updatedAt,
        fields: fields as DeliveryRecord<K>['fields'],
      }
    },
    async delete(id: string) {
  await deleteAdminContent(kind, id)
},
  }
}

export const deliveryAdapters: { [K in DeliveryKind]: DeliveryAdapter<K> } = {
  opportunities: apiAdapter('opportunities'),
  programs: apiAdapter('programs'),
  batches: apiAdapter('batches'),
  events: apiAdapter('events'),
}
