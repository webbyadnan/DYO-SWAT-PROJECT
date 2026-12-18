
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ImagePlus, UploadCloud } from 'lucide-react'
import {
  deliveryAdapters, deliveryConfig, deliveryKinds, publicationLabels,
  type DeliveryKind, type DeliveryRecord, type Publication,
} from './deliveryData'
import AdminPageSkeleton from '../components/AdminPageSkeleton'
import AdminMediaPicker from '../components/AdminMediaPicker'
import AdminFormField, { AdminFieldLabel } from '../components/AdminFormField'
import ModalDialog from '../../components/ui/ModalDialog'
import { useAdminConfirm } from '../components/useAdminConfirm'
import { listAdminContent, saveAdminContent, uploadImageKitFile } from '../contentApi'
import { OpsStatePanel } from '../operations/OperationsParts'
import './DeliveryPage.css'

type RecordData = DeliveryRecord<DeliveryKind>
type DeliveryAsset = { id: string; title: string; url: string; updatedAt?: string }

type WorkspaceData = {
  records: RecordData[]
  programs: DeliveryRecord<'programs'>[]
  batches: DeliveryRecord<'batches'>[]
  assets: DeliveryAsset[]
}

type LoadState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; data: WorkspaceData }

const opportunityCategories = [
  'Courses and training',
  'Scholarships',
  'Entrepreneurship',
  'Internships and jobs',
  'Competitions',
  'Volunteer opportunities',
  'Grants and loans',
  'Talent programs',
]

function toDateTimeLocalValue(value: string | undefined): string | undefined {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value.slice(0, 16)
  const localTime = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localTime.toISOString().slice(0, 16)
}

function toStoredDateTime(value: string): string {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toISOString()
}

function Status({ publication }: { publication: Publication }) {
  return (
    <span className="ops-status delivery-status" data-status={publication}>
      {publicationLabels[publication]}
    </span>
  )
}

function RecordList({
  kind,
  data,
  root,
  modal,
  onOpen,
  onEdit,
  onDelete,
  deletingId,
}: {
  kind: DeliveryKind
  data: WorkspaceData
  root: string
  modal?: boolean
  onOpen?: (record: RecordData) => void
  onEdit?: (record: RecordData) => void
  onDelete?: (record: RecordData) => void
  deletingId?: string | null
}) {
  const [query, setQuery] = useState('')
  const [publication, setPublication] = useState('')
  const [filter, setFilter] = useState('')
  const [sort, setSort] = useState('recent')

  function resetFilters() {
    setQuery('')
    setPublication('')
    setFilter('')
    setSort('recent')
  }

  const filterKey = {
    opportunities: 'category',
    programs: 'category',
    batches: 'programId',
    events: 'registration',
  } as const

  const filterLabel = {
    opportunities: 'Category',
    programs: 'Category',
    batches: 'Training program',
    events: 'Registration status',
  }

  const key = filterKey[kind]

  const programName = (id: string) =>
    data.programs.find(program => program.id === id)?.title ?? id

  const options = [
    ...new Set(
      data.records
        .map(record => record.fields[key])
        .filter((value): value is string => !!value),
    ),
  ].sort()

  const records = data.records
    .filter(record => {
      const searchable = [
        record.title,
        record.description,
        ...Object.values(record.fields),
        programName(record.fields.programId ?? ''),
      ]

      return (
        searchable.some(value =>
          value?.toLowerCase().includes(query.trim().toLowerCase()),
        ) &&
        (!publication || publication === record.publication) &&
        (!filter || filter === record.fields[key])
      )
    })
    .sort((first, second) =>
      sort === 'title'
        ? first.title.localeCompare(second.title)
        : second.updatedAt.localeCompare(first.updatedAt),
    )

  const totalRecords = records
  const publishedCount = totalRecords.filter(
    record => record.publication === 'published',
  ).length
  const archivedCount = totalRecords.filter(
    record => record.publication === 'archived',
  ).length
  const unpublishedCount = totalRecords.length - publishedCount - archivedCount

  return (
    <>
      <section
        className="ops-section-stats ops-review-summary"
        aria-label="Record summary"
      >
        <article>
          <span>Total records</span>
          <strong>{totalRecords.length}</strong>
          <small>Matching current filters</small>
        </article>
        <article>
          <span>Published</span>
          <strong>{publishedCount}</strong>
          <small>Live on the website</small>
        </article>
        <article>
          <span>Unpublished</span>
          <strong>{unpublishedCount}</strong>
          <small>Draft or awaiting publication</small>
        </article>
        <article>
          <span>Archived</span>
          <strong>{archivedCount}</strong>
          <small>Kept for records</small>
        </article>
      </section>

      <section className="ops-panel delivery-panel" aria-label="Records">
        <div className="delivery-filters">
          <label>
            Search
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search records"
            />
          </label>

          <label>
            Publication
            <select
              value={publication}
              onChange={event => setPublication(event.target.value)}
            >
              <option value="">All statuses</option>
              {Object.entries(publicationLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>

          <label>
            {filterLabel[kind]}
            <select
              value={filter}
              onChange={event => setFilter(event.target.value)}
            >
              <option value="">All</option>
              {options.map(value => (
                <option key={value} value={value}>
                  {kind === 'batches'
                    ? programName(value)
                    : value.charAt(0).toUpperCase() + value.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Sort
            <select
              value={sort}
              onChange={event => setSort(event.target.value)}
            >
              <option value="recent">Recently updated</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </label>
        </div>

        {records.length ? (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th scope="col">Title</th>
                  <th scope="col">{filterLabel[kind]}</th>
                  {kind === 'opportunities' ? (
                    <>
                      <th scope="col">Applicants</th>
                      <th scope="col">Seats</th>
                    </>
                  ) : null}
                  <th scope="col">Publication</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {records.map(record => (
                  <tr key={record.id}>
                    <td data-label="Title">
                      {modal ? (
                        <button
                          className="delivery-record-link"
                          type="button"
                          onClick={() => onOpen?.(record)}
                        >
                          {record.title}
                        </button>
                      ) : (
                        <Link to={`${root}/${record.id}`}>
                          {record.title}
                        </Link>
                      )}
                    </td>

                    <td data-label={filterLabel[kind]}>
                      {(kind === 'batches'
                        ? programName(record.fields[key] ?? '')
                        : record.fields[key]) || '—'}
                    </td>

                    {kind === 'opportunities' ? (
                      <>
                        <td data-label="Applicants">
                          <strong>
                            {record.fields.applicationsReceived ?? '0'}
                          </strong>{' '}
                          received
                        </td>
                        <td data-label="Seats">
                          <span className="delivery-capacity-badge">
                            {record.fields.seats
                              ? `${record.fields.activeApplications ?? '0'} / ${record.fields.seats}`
                              : 'Unlimited'}
                          </span>
                        </td>
                      </>
                    ) : null}

                    <td data-label="Publication">
                      <Status publication={record.publication} />
                    </td>

                    <td data-label="Actions">
                      <div className="delivery-record-actions">
                        {modal ? (
                          <button
                            className="delivery-record-link"
                            type="button"
                            aria-label={`Edit ${record.title}`}
                            onClick={() => onEdit?.(record)}
                          >
                            Edit
                          </button>
                        ) : (
                          <Link
                            aria-label={`Edit ${record.title}`}
                            to={`${root}/${record.id}/edit`}
                          >
                            Edit
                          </Link>
                        )}

                        {kind !== 'batches' && (
                          <button
                            className="delivery-record-link delivery-delete-button"
                            type="button"
                            aria-label={`Delete ${record.title}`}
                            disabled={deletingId === record.id}
                            onClick={() => onDelete?.(record)}
                          >
                            {deletingId === record.id ? 'Deleting…' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <OpsStatePanel
            variant="empty"
            title={data.records.length === 0 ? `No ${deliveryConfig[kind].label.toLowerCase()} yet` : 'No records match these filters'}
            message={data.records.length === 0
              ? `Create the first ${deliveryConfig[kind].singular.toLowerCase()} when its information is ready.`
              : 'Adjust or clear the search and filters to see more records.'}
            onReset={data.records.length === 0 ? undefined : resetFilters}
          />
        )}
      </section>
    </>
  )
}

const modalKinds: DeliveryKind[] = [
  'opportunities',
  'programs',
  'events',
]

function editorStepFor(kind: DeliveryKind, name: string): number {
  if (kind === 'opportunities') {
    if (
      ['title', 'publication', 'description', 'category', 'organizer'].includes(name)
    ) return 0

    if (
      [
        'eligibility',
        'minAge',
        'maxAge',
        'gender',
        'location',
        'seats',
        'deadline',
        'applicationState',
      ].includes(name)
    ) return 1

    return 2
  }

  if (kind === 'programs') {
    if (
      ['title', 'publication', 'description', 'category', 'organizer'].includes(name)
    ) return 0

    if (name === 'completionReport') return 1

    return 2
  }

  if (kind === 'events') {
    if (
      ['title', 'publication', 'description', 'venue', 'map', 'start', 'end'].includes(name)
    ) return 0

    if (
      ['capacity', 'registration', 'partners', 'attendance'].includes(name)
    ) return 1

    return 2
  }

  return 0
}

const editorStepCopy = {
  opportunities: [
    ['Basic information', 'Add the public title, description and organizer.'],
    ['Eligibility & availability', 'Set who can apply, location, seats and deadline.'],
    ['Application & image', 'Add requirements and choose the public card cover.'],
  ],
  programs: [
    ['Program information', 'Add the training program title, description, category and organizer.'],
    ['Program details', 'Add program notes or completion report details.'],
    ['Cover & preview', 'Choose a cover image and preview the public card.'],
  ],
  events: [
    ['Event information', 'Add the public description, venue and schedule.'],
    ['Registration & attendance', 'Set capacity, registration and partner information.'],
    ['Report & image', 'Add the report, gallery and public cover image.'],
  ],
} as const

function MediaPicker({
  label,
  assets,
  selectedIds,
  position,
  onChange,
  onPositionChange,
  onCreated,
  required = false,
  multiple = false,
}: {
  label: string
  assets: DeliveryAsset[]
  selectedIds: string[]
  position: string
  onChange: (ids: string[]) => void
  onPositionChange: (value: string) => void
  onCreated: (asset: DeliveryAsset) => void
  required?: boolean
  multiple?: boolean
}) {
  const [showUpload, setShowUpload] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [alt, setAlt] = useState('')
  const [credit, setCredit] = useState('District Youth Office Swat')

  async function upload() {
    if (uploading) return

    if (!file?.size || !file.type.startsWith('image/')) {
      setError('Choose an image file.')
      return
    }

    if (file.size > 15 * 1024 * 1024) {
      setError('Choose an image smaller than 15 MB.')
      return
    }

    if (!title.trim()) {
      setError('Add the image name before uploading.')
      return
    }

    setUploading(true)
    setProgress(0)
    setError('')

    try {
      const result = await uploadImageKitFile(file, setProgress)

      const saved = await saveAdminContent({
        kind: 'assets',
        title: title.trim(),
        publication: 'published',
        order: 0,
        values: {
          album: '',
          caption: '',
          credit: credit.trim(),
          alt: alt.trim(),
          usage: 'Public opportunity or event card',
          url: result.url,
          fileId: result.fileId,
          filePath: result.filePath,
          contentHash: result.contentHash ?? '',
          originalName: result.name,
          mimeType: file.type || result.fileType || 'image/jpeg',
          size: String(result.size ?? file.size),
          width: result.width ? String(result.width) : '',
          height: result.height ? String(result.height) : '',
        },
      })

      const asset = {
        id: saved.id,
        title: saved.title,
        url: saved.values.url,
        updatedAt: saved.updatedAt,
      }

      onCreated(asset)
      onChange(multiple ? [...selectedIds, asset.id].slice(0, 5) : [asset.id])
      setShowUpload(false)
      setProgress(null)
      setFile(null)
      setTitle('')
      setAlt('')
      setCredit('District Youth Office Swat')
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'The image could not be uploaded.',
      )
      setProgress(null)
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="delivery-media-picker" aria-label="Public card cover image">
      <div className="delivery-media-picker__head">
        <div>
          <strong>
            <AdminFieldLabel label={label} required={required} />
          </strong>
          <small>{multiple ? 'Select up to five images. The first image is the public cover.' : 'Select from Media Library or upload a new image.'}</small>
        </div>

        <button
          type="button"
          onClick={() => setShowUpload(current => !current)}
        >
          <UploadCloud size={16} />
          {showUpload ? 'Cancel upload' : 'Upload new'}
        </button>
      </div>

      {showUpload && (
        <div className="delivery-inline-upload">
          <label>
            Image file
            <input
              type="file"
              accept="image/*"
              required
              onChange={event => setFile(event.target.files?.[0] ?? null)}
            />
          </label>

          <label>
            Image name
            <input
              value={title}
              onChange={event => setTitle(event.target.value)}
              placeholder="Example: Digital skills session"
              required
            />
          </label>

          <label>
            Alt text (optional)
            <input
              value={alt}
              onChange={event => setAlt(event.target.value)}
              placeholder="Describe what is visible"
            />
          </label>

          <label>
            Credit (optional)
            <input
              value={credit}
              onChange={event => setCredit(event.target.value)}
            />
          </label>

          {error && <p className="delivery-error" role="alert">{error}</p>}

          {progress !== null && (
            <div className="delivery-upload-progress" role="status">
              <span style={{ width: `${progress}%` }} />
              <strong>{progress}% uploaded</strong>
            </div>
          )}

          <button
            className="ops-button ops-button--primary"
            type="button"
            disabled={uploading}
            onClick={() => void upload()}
          >
            {uploading ? 'Uploading…' : 'Upload and use image'}
          </button>
        </div>
      )}

      <AdminMediaPicker
        assets={assets}
        label={label}
        name="coverMediaId"
        selectedIds={selectedIds}
        onSelectionChange={ids => onChange(ids.slice(0, multiple ? 5 : 1))}
        multiple={multiple}
        maxSelections={multiple ? 5 : undefined}
        positionName="coverPosition"
        positionValue={position}
        onPositionChange={onPositionChange}
      />
    </section>
  )
}

function validate(
  kind: DeliveryKind,
  record: RecordData,
  programs: WorkspaceData['programs'],
) {
  const errors: Record<string, string> = {}

  if (!record.title) errors.title = 'Enter a title.'
  if (!record.description) errors.description = 'Enter a description.'

  for (const field of deliveryConfig[kind].fields) {
    const value = record.fields[field.name]

    if (!value && field.required) {
      errors[field.name] = `Enter ${field.label.toLowerCase()}.`
    }

    if (
      value &&
      field.type === 'number' &&
      (!Number.isSafeInteger(Number(value)) || Number(value) < 0)
    ) {
      errors[field.name] = 'Enter a whole number of zero or more.'
    }

    if (value && field.type === 'url') {
      const url = URL.canParse(value) ? new URL(value) : null

      if (!url || !['http:', 'https:'].includes(url.protocol)) {
        errors[field.name] = 'Enter an HTTP or HTTPS URL.'
      }
    }
  }

  const {
    minAge,
    maxAge,
    start,
    end,
    opens,
    closes,
    programId,
    capacity,
    attendance,
  } = record.fields

  if (minAge && maxAge && Number(minAge) > Number(maxAge)) {
    errors.maxAge = 'Maximum age must be at least the minimum age.'
  }

  if (start && end && end <= start) {
    errors.end = 'End must be after the start.'
  }

  if (opens && closes && closes <= opens) {
    errors.closes = 'Registration must close after it opens.'
  }

  if (start && closes && closes > start) {
    errors.closes = 'Registration must close by the batch start.'
  }

  if (programId && !programs.some(program => program.id === programId)) {
    errors.programId = 'Select an existing training program.'
  }

  if (attendance && capacity && Number(attendance) > Number(capacity)) {
    errors.attendance = 'Attendance must fit within capacity.'
  }

  return errors
}

function Editor({
  kind,
  record,
  data,
  root,
  onSave,
  onCancel,
  onAssetCreated,
  embedded = false,
}: {
  kind: DeliveryKind
  record?: RecordData
  data: WorkspaceData
  root: string
  onSave: (record: RecordData) => void
  onCancel?: () => void
  onAssetCreated?: (asset: DeliveryAsset) => void
  embedded?: boolean
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState('')
  const [step, setStep] = useState(0)
  const submitIntent = useRef(false)
  const supportsImageSet = kind === 'opportunities' || kind === 'programs' || kind === 'events'
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>(() => {
    if (supportsImageSet && record?.fields.mediaIds) {
      try {
        const ids = JSON.parse(record.fields.mediaIds) as unknown
        if (Array.isArray(ids)) return ids.filter((id): id is string => typeof id === 'string').slice(0, 5)
      } catch {
        // Older event records use only coverMediaId.
      }
    }
    return record?.fields.coverMediaId ? [record.fields.coverMediaId] : []
  })
  const [coverPosition, setCoverPosition] = useState(
    record?.fields.coverPosition ?? '50% 50%',
  )
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({
    title: record?.title ?? '',
    description: record?.description ?? '',
    ...record?.fields,
  })
  const { confirm: confirmAction, confirmDialog } = useAdminConfirm()

  const config = deliveryConfig[kind]
  const [searchParams] = useSearchParams()
  const isStepped = modalKinds.includes(kind)

  const steps =
    kind === 'opportunities' || kind === 'programs' || kind === 'events'
      ? editorStepCopy[kind]
      : null

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Only the save action may persist a record. Step navigation and the
    // browser's implicit submit must never reach the API.
    if (!submitIntent.current) return

    submitIntent.current = false

    if (saving) return

    const form = event.currentTarget
    const values = new FormData(form)
    const read = (name: string) => String(values.get(name) ?? '').trim()

    const next: RecordData = {
      id: record?.id ?? '',
      updatedAt: record?.updatedAt ?? '',
      title: read('title'),
      description: read('description'),
      publication: read('publication') as Publication,
      fields: {
        ...Object.fromEntries(
          config.fields.map(field => [
            field.name,
            field.type === 'asset'
              ? selectedAssetIds[0] ?? ''
              : field.type === 'datetime-local'
                ? toStoredDateTime(read(field.name))
                : read(field.name),
          ]),
        ),
        ...(supportsImageSet ? { mediaIds: JSON.stringify(selectedAssetIds) } : {}),
        coverPosition,
      },
    }

    const problems = validate(kind, next, data.programs)

    setErrors(problems)
    setFailed('')

    const first = Object.keys(problems)[0]

    if (first) {
      if (isStepped) setStep(editorStepFor(kind, first))

      const control = form.elements.namedItem(first)

      if (control instanceof HTMLElement) {
        window.requestAnimationFrame(() => control.focus())
      }

      return
    }

    if (
      next.publication === 'archived' &&
      record?.publication !== 'archived'
    ) {
      const confirmed = await confirmAction({
        title: 'Archive this record?',
        lead: 'Archiving removes the record from publication.',
        body: 'It will no longer be available for publication on the website.',
        confirmLabel: 'Archive record',
      })

      if (!confirmed) return
    }

    setSaving(true)

    try {
      onSave(await deliveryAdapters[kind].save(next))
    } catch (cause) {
      setFailed(
        cause instanceof Error
          ? cause.message
          : 'The record could not be saved. Try again.',
      )
      setSaving(false)
    }
  }

  function inputProps(
    name: string,
    defaultValue: string | undefined,
    required?: boolean,
  ) {
    return {
      name,
      defaultValue,
      required,
      'aria-invalid': !!errors[name],
      'aria-describedby': errors[name]
        ? `delivery-error-${name}`
        : undefined,
      onChange: (
        event: ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => {
        setPreviewValues(current => ({
          ...current,
          [name]: event.target.value,
        }))
      },
    }
  }

  function issue(name: string) {
    return (
      errors[name] && (
        <small className="delivery-error" id={`delivery-error-${name}`}>
          {errors[name]}
        </small>
      )
    )
  }

  const fieldControl = (field: (typeof config.fields)[number]) => {
    const storedDefaultValue =
      record?.fields[field.name] ??
      (!record && field.name === 'programId'
        ? searchParams.get('program') ?? undefined
        : undefined)

    const defaultValue = field.type === 'datetime-local'
      ? toDateTimeLocalValue(storedDefaultValue)
      : storedDefaultValue

    const props = inputProps(field.name, defaultValue, field.required)
    const hidden = isStepped && editorStepFor(kind, field.name) !== step

    if (field.type === 'asset') {
      const onChange = (ids: string[]) => {
        setSelectedAssetIds(ids)
        setPreviewValues(current => ({
          ...current,
          [field.name]: ids[0] ?? '',
        }))
      }

      return (
        <AdminFormField
          key={field.name}
          wide
          className={hidden ? 'delivery-step-hidden' : undefined}
          error={issue(field.name)}
        >
          {isStepped ? (
            <MediaPicker
              label={field.label}
              assets={data.assets}
              selectedIds={selectedAssetIds}
              position={coverPosition}
              onChange={onChange}
              onPositionChange={setCoverPosition}
              onCreated={asset => onAssetCreated?.(asset)}
              required={field.required}
              multiple={supportsImageSet}
            />
          ) : (
            <AdminMediaPicker
              assets={data.assets}
              label={field.label}
              name={field.name}
              selectedIds={selectedAssetIds}
              onSelectionChange={onChange}
              multiple={supportsImageSet}
              maxSelections={5}
              positionName="coverPosition"
              positionValue={coverPosition}
              onPositionChange={setCoverPosition}
              required={field.required}
            />
          )}
        </AdminFormField>
      )
    }

    const options =
      field.name === 'programId'
        ? data.programs.map(program => ({
            value: program.id,
            label: program.title,
          }))
        : field.options?.map(value => ({ value, label: value }))

    const isCategory = kind === 'opportunities' && field.name === 'category'
    const categoryOptions = isCategory
      ? [
          ...new Set([
            ...opportunityCategories,
            ...data.records
              .map(item => item.fields.category ?? '')
              .filter(Boolean),
          ]),
        ]
      : []

    return (
      <AdminFormField
        key={field.name}
        label={field.label}
        required={field.required}
        wide={field.type === 'textarea'}
        className={hidden ? 'delivery-step-hidden' : undefined}
        hint={
          isCategory
            ? 'Choose a common category or type a new one. New categories become available after saving.'
            : undefined
        }
        error={issue(field.name)}
      >
        {isCategory ? (
          <>
            <input
              {...props}
              list="opportunity-category-options"
              placeholder="Choose or type a category"
            />
            <datalist id="opportunity-category-options">
              {categoryOptions.map(option => (
                <option key={option} value={option} />
              ))}
            </datalist>
          </>
        ) : options ? (
          <select {...props} onChange={props.onChange}>
            <option value="">Select</option>
            {options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : field.type === 'textarea' ? (
          <textarea {...props} />
        ) : (
          <input
            {...props}
            type={field.type ?? 'text'}
            min={field.type === 'number' ? 0 : undefined}
          />
        )}
      </AdminFormField>
    )
  }

  const previewAsset = data.assets.find(
    asset => asset.id === selectedAssetIds[0],
  )

  const previewTitle = previewValues.title || `New ${config.singular}`
  const previewDescription =
    previewValues.description || 'Your public description will appear here.'

  const descriptionField = (
    <AdminFormField
      label="Description"
      required
      wide
      className={isStepped && step !== 0 ? 'delivery-step-hidden' : undefined}
      error={issue('description')}
    >
      <textarea {...inputProps('description', record?.description, true)} />
    </AdminFormField>
  )

  return (
    <form
      className={`ops-panel delivery-panel${isStepped ? ' delivery-panel--stepped' : ''}`}
      onSubmit={submit}
      noValidate
    >
      <header className="delivery-editor-head">
        <div>
          {!embedded && (
            <>
              <p className="ops-eyebrow">{record ? 'Edit record' : 'New record'}</p>
              <h2>
                {record ? 'Edit' : 'Create'} {config.singular}
              </h2>
            </>
          )}
          <small className="delivery-required-note"><span aria-hidden="true">*</span> Required information</small>
        </div>

        {isStepped && <span>Step {step + 1} of 3</span>}
      </header>

      {steps && (
        <div className="delivery-stepper" aria-label="Form progress">
          {steps.map(([title], index) => (
            <button
              key={title}
              type="button"
              data-active={index === step || undefined}
              data-complete={index < step || undefined}
              aria-current={index === step ? 'step' : undefined}
              onClick={() => setStep(index)}
            >
              <span>{index + 1}</span>
              {title}
            </button>
          ))}
        </div>
      )}

      {steps && (
        <div className="delivery-step-intro">
          <strong>{steps[step]?.[0]}</strong>
          <p>{steps[step]?.[1]}</p>
        </div>
      )}

      {Object.keys(errors).length > 0 && (
        <p role="alert" className="delivery-error">
          Correct the highlighted fields before saving.
        </p>
      )}

      {failed && (
        <p role="alert" className="delivery-error">
          {failed}
        </p>
      )}

      {kind === 'batches' && data.programs.length === 0 && (
        <p>Create a training program before adding a batch.</p>
      )}

      <fieldset
        disabled={saving}
        className="delivery-form"
        aria-label="Record details"
      >
        {/* Keep these controls mounted across wizard steps.
            display:none hides them visually without removing them from FormData. */}
        <AdminFormField
          label="Title"
          required
          className={isStepped && step !== 0 ? 'delivery-step-hidden' : undefined}
          error={issue('title')}
        >
          <input {...inputProps('title', record?.title, true)} />
        </AdminFormField>

        <AdminFormField
          label="Publication"
          required
          className={isStepped && step !== 0 ? 'delivery-step-hidden' : undefined}
        >
          <select
            name="publication"
            defaultValue={record?.publication ?? 'draft'}
            required
          >
            {Object.entries(publicationLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </AdminFormField>

        {!isStepped && descriptionField}

        {config.fields.map(field => fieldControl(field))}

        {isStepped && descriptionField}
      </fieldset>

      {isStepped && step === 2 && (
        <section
          className="delivery-public-preview"
          aria-label="Public card preview"
        >
          <div className="delivery-public-preview__label">
            <ImagePlus size={16} />
            <span>
              <strong>Public card preview</strong>
              <small>
                Preview of how this record may appear to visitors.
              </small>
            </span>
          </div>

          <article>
            {previewAsset ? (
              <img
                src={previewAsset.url}
                alt=""
                style={{ objectPosition: coverPosition }}
              />
            ) : (
              <img
                src="/assets/images/gallery/dyo-activity-04.jpg"
                alt=""
                style={{ objectPosition: coverPosition }}
              />
            )}

            <div>
              <span>
                {kind === 'opportunities' || kind === 'programs'
                  ? previewValues.category || 'Program'
                  : previewValues.registration || 'Event'}
              </span>
              <h3>{previewTitle}</h3>
              <p>{previewDescription}</p>
              <small>
                {kind === 'opportunities'
                  ? previewValues.location || 'District Swat'
                  : kind === 'programs'
                    ? previewValues.organizer || 'District Youth Office Swat'
                    : previewValues.venue || 'Venue to be confirmed'}
              </small>
              {!previewAsset && (
                <small className="delivery-public-preview__fallback">
                  Website fallback image — choose a Media Library cover to replace it.
                </small>
              )}
            </div>
          </article>
        </section>
      )}

      <div className="ops-actions delivery-actions">
        {isStepped && step > 0 && (
          <button
            key="back"
            className="ops-button ops-button--secondary"
            type="button"
            disabled={saving}
            onClick={() => setStep(current => current - 1)}
          >
            Back
          </button>
        )}

        {isStepped && step < 2 ? (
          <button
            key="continue"
            className="ops-button ops-button--primary"
            type="button"
            disabled={saving}
            onClick={() => setStep(current => current + 1)}
          >
            Continue
          </button>
        ) : (
          <button
            key="save"
            className="ops-button ops-button--primary"
            type="submit"
            disabled={saving || (kind === 'batches' && !data.programs.length)}
            onClick={() => {
              submitIntent.current = true
            }}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        )}

        {onCancel ? (
          <button
            className="delivery-cancel"
            type="button"
            disabled={saving}
            onClick={onCancel}
          >
            Cancel
          </button>
        ) : (
          <Link to={record ? `${root}/${record.id}` : root}>Cancel</Link>
        )}
      </div>
      {confirmDialog}
    </form>
  )
}

function RecordRoute({
  kind,
  data,
  root,
  canEdit,
  onSave,
}: {
  kind: DeliveryKind
  data: WorkspaceData
  root: string
  canEdit?: boolean
  onSave: (record: RecordData) => void
}) {
  const { id } = useParams()
  const record = data.records.find(item => item.id === id)

  if (!record) {
    return (
      <section className="ops-panel delivery-panel">
        <h2>Record not found</h2>
        <Link to={root}>Return to records</Link>
      </section>
    )
  }

  if (canEdit) {
    return (
      <Editor
        key={record.id}
        kind={kind}
        data={data}
        record={record}
        root={root}
        onSave={onSave}
      />
    )
  }

  return <RecordDetail kind={kind} data={data} record={record} root={root} />
}

function RecordDetail({
  kind,
  data,
  record,
  root,
  onEdit,
  onClose,
}: {
  kind: DeliveryKind
  data: WorkspaceData
  record: RecordData
  root: string
  onEdit?: () => void
  onClose?: () => void
}) {
  const related = data.batches.filter(
    batch => batch.fields.programId === record.id,
  )

  const deliveryRoot = root.slice(0, root.lastIndexOf('/'))

  return (
    <section className="ops-panel delivery-panel">
      <div className="delivery-heading">
        <h2>{record.title}</h2>
        {onEdit ? (
          <button
            className="delivery-record-link"
            type="button"
            onClick={onEdit}
          >
            Edit record
          </button>
        ) : (
          <Link to={`${root}/${record.id}/edit`}>Edit record</Link>
        )}
      </div>

      <Status publication={record.publication} />

      <p className="delivery-value">{record.description}</p>

      <dl className="delivery-details">
        {deliveryConfig[kind].fields.map(field => {
          const value = record.fields[field.name]

          const assetName =
            field.type === 'asset' && value
              ? data.assets.find(asset => asset.id === value)?.title
              : undefined

          return (
            <div key={field.name}>
              <dt>{field.label}</dt>
              <dd>
                {field.name === 'programId' && value ? (
                  <Link to={`${deliveryRoot}/programs/${value}`}>
                    {data.programs.find(program => program.id === value)?.title ??
                      value}
                  </Link>
                ) : (
                  assetName ||
                  value?.replace(/^(\d{4}-\d{2}-\d{2})T/, '$1 ') ||
                  '—'
                )}
              </dd>
            </div>
          )
        })}
      </dl>

      {kind === 'programs' && (
        <section>
          <h3>Program batches</h3>

          {related.length ? (
            <ul>
              {related.map(batch => (
                <li key={batch.id}>
                  <Link to={`${deliveryRoot}/batches/${batch.id}`}>
                    {batch.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>No batches assigned.</p>
          )}

          <Link
            to={`${deliveryRoot}/batches/new?program=${encodeURIComponent(record.id)}`}
          >
            Create a batch
          </Link>
        </section>
      )}

      <p>
        {onClose ? (
          <button
            className="delivery-record-link"
            type="button"
            onClick={onClose}
          >
            Return to records
          </button>
        ) : (
          <Link to={root}>Return to records</Link>
        )}
      </p>
    </section>
  )
}

function Workspace({ kind, base }: { kind: DeliveryKind; base: string }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [modal, setModal] = useState<{
    mode: 'create' | 'detail' | 'edit'
    record?: RecordData
  } | null>(null)

  const navigate = useNavigate()
  const root = `${base}/${kind}`
  const usesModal = modalKinds.includes(kind)
  const { confirm: confirmAction, confirmDialog } = useAdminConfirm()

  useEffect(() => {
    let active = true

    void Promise.all([
      deliveryAdapters[kind].list(),
      deliveryAdapters.programs.list(),
      deliveryAdapters.batches.list(),
      listAdminContent('assets'),
    ])
      .then(([records, programs, batches, media]) => {
        const assets = media
          .filter(
            asset =>
              asset.publication === 'published' &&
              asset.values.mimeType.startsWith('image/'),
          )
          .map(asset => ({
            id: asset.id,
            title: asset.title,
            url: asset.values.url,
            updatedAt: asset.updatedAt,
          }))

        if (active) {
          setLoad({
            status: 'ready',
            data: { records, programs, batches, assets },
          })
        }
      })
      .catch(() => {
        if (active) setLoad({ status: 'error' })
      })

    return () => {
      active = false
    }
  }, [kind, attempt])

  function onSave(record: RecordData) {
    setLoad(previous => {
      if (previous.status !== 'ready') return previous

      return {
        status: 'ready',
        data: {
          ...previous.data,
          records: [
            ...previous.data.records.filter(item => item.id !== record.id),
            record,
          ],
        },
      }
    })

    setNotice(`${record.title} was saved.`)

    if (usesModal) {
      setModal(null)
    } else {
      void navigate(`${root}/${record.id}`, { replace: true })
    }
  }

  function onAssetCreated(asset: DeliveryAsset) {
    setLoad(previous =>
      previous.status === 'ready'
        ? {
            status: 'ready',
            data: {
              ...previous.data,
              assets: [
                asset,
                ...previous.data.assets.filter(item => item.id !== asset.id),
              ],
            },
          }
        : previous,
    )
  }

  async function handleDelete(record: RecordData) {
    if (deletingId || kind === 'batches') return

    const confirmed = await confirmAction({
      title: `Delete “${record.title}”?`,
      lead: 'This action cannot be undone.',
      body: `The ${deliveryConfig[kind].singular} will be removed from the website.`,
      confirmLabel: 'Delete record',
    })

    if (!confirmed) return

    setDeletingId(record.id)
    setNotice('')

    try {
      await deliveryAdapters[kind].delete(record.id)

      setLoad(previous => {
        if (previous.status !== 'ready') return previous

        return {
          status: 'ready',
          data: {
            ...previous.data,
            records: previous.data.records.filter(
              item => item.id !== record.id,
            ),
          },
        }
      })

      if (modal?.record?.id === record.id) {
        setModal(null)
      }

      setNotice(`${record.title} was deleted successfully.`)
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : `Could not delete ${record.title}. Please try again.`,
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <header className="ops-section-head delivery-heading">
        <div>
          <h1>{deliveryConfig[kind].label}</h1>
          <p>
            Create and edit the public cards, details, publication state and
            images shown on the website.
          </p>
        </div>

        {usesModal ? (
          <button
            className="ops-button ops-button--primary"
            type="button"
            onClick={() => {
              setNotice('')
              setModal({ mode: 'create' })
            }}
          >
            Create {deliveryConfig[kind].singular}
          </button>
        ) : (
          <Link
            className="ops-button ops-button--primary"
            to={`${root}/new`}
            onClick={() => setNotice('')}
          >
            Create {deliveryConfig[kind].singular}
          </Link>
        )}
      </header>

      {(kind === 'opportunities' || kind === 'programs') && (
        <aside className="delivery-model-note" aria-label="How these records work">
          <strong>{kind === 'opportunities' ? 'Application window' : 'Long-term initiative'}</strong>
          <span>
            {kind === 'opportunities'
              ? 'An opportunity controls when people can apply. A deadline and seat limit may stay blank for an ongoing or unlimited registration.'
              : 'A training program describes the overall initiative; its schedules and capacity belong to program batches. YNDSEDP applicant review remains in the dedicated YNDSEDP workspace.'}
          </span>
        </aside>
      )}

      {notice && (
        <p className="delivery-notice">
          <span role="status">{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            Dismiss
          </button>
        </p>
      )}

      {load.status === 'loading' && <AdminPageSkeleton />}

      {load.status === 'error' && (
        <div role="alert">
          Couldn’t load records.{' '}
          <button
            type="button"
            onClick={() => {
              setLoad({ status: 'loading' })
              setAttempt(value => value + 1)
            }}
          >
            Retry
          </button>
        </div>
      )}

      {load.status === 'ready' &&
        (usesModal ? (
          <>
            <RecordList
              kind={kind}
              data={load.data}
              root={root}
              modal
              onOpen={record => setModal({ mode: 'detail', record })}
              onEdit={record => setModal({ mode: 'edit', record })}
              onDelete={handleDelete}
              deletingId={deletingId}
            />

            {modal && (
              <ModalDialog
                open
                onClose={() => setModal(null)}
                eyebrow={deliveryConfig[kind].label}
                title={`${modal.mode === 'create' ? 'Create' : modal.mode === 'edit' ? 'Edit' : 'View'} ${deliveryConfig[kind].singular}`}
                titleId="delivery-record-modal-title"
                size="wide"
                closeLabel="Close record"
              >
                <div className={`delivery delivery-record-modal delivery-record-modal--${kind}`}>
                  {modal.mode === 'detail' && modal.record ? (
                    <RecordDetail
                      kind={kind}
                      data={load.data}
                      record={modal.record}
                      root={root}
                      onEdit={() =>
                        setModal({ mode: 'edit', record: modal.record })
                      }
                      onClose={() => setModal(null)}
                    />
                  ) : (
                    <Editor
                      key={modal.record?.id ?? 'new'}
                      kind={kind}
                      data={load.data}
                      record={modal.record}
                      root={root}
                      onSave={onSave}
                      onCancel={() => setModal(null)}
                      onAssetCreated={onAssetCreated}
                      embedded
                    />
                  )}
                </div>
              </ModalDialog>
            )}
          </>
        ) : (
          <Routes>
            <Route
              index
              element={
                <RecordList
                  kind={kind}
                  data={load.data}
                  root={root}
                />
              }
            />

            <Route
              path="new"
              element={
                <Editor
                  kind={kind}
                  data={load.data}
                  root={root}
                  onSave={onSave}
                />
              }
            />

            <Route
              path=":id"
              element={
                <RecordRoute
                  kind={kind}
                  data={load.data}
                  root={root}
                  onSave={onSave}
                />
              }
            />

            <Route
              path=":id/edit"
              element={
                <RecordRoute
                  canEdit
                  kind={kind}
                  data={load.data}
                  root={root}
                  onSave={onSave}
                />
              }
            />

            <Route
              path="*"
              element={
                <p>
                  Page not found. <Link to={root}>Return to records</Link>
                </p>
              }
            />
          </Routes>
        ))}
      {confirmDialog}
    </>
  )
}

export default function DeliveryPage({ base }: { base: string }) {
  return (
    <main className="ops-main ops-section-page delivery">
      <nav className="delivery-navigation" aria-label="Content and delivery">
        {deliveryKinds.map(kind => (
          <NavLink key={kind} to={`${base}/${kind}`}>
            {deliveryConfig[kind].label}
          </NavLink>
        ))}
      </nav>

      <Routes>
        {deliveryKinds.map(kind => (
          <Route
            key={kind}
            path={`${kind}/*`}
            element={<Workspace key={kind} kind={kind} base={base} />}
          />
        ))}

        <Route
          path="*"
          element={
            <p>
              Page not found. <Link to={base}>Return to content and delivery</Link>
            </p>
          }
        />
      </Routes>
    </main>
  )
}
