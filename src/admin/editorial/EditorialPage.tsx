import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { listAdminContent, saveAdminContent, uploadImageKitFile ,deleteAdminMedia, } from '../contentApi'
import AdminPageSkeleton from '../components/AdminPageSkeleton'
import './EditorialPage.css'
export type EditorialSection = 'content' | 'media' | 'settings'
type Publication = 'draft' | 'ready' | 'published' | 'archived'

type Field = {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'url' | 'email' | 'number' | 'album'
  required?: boolean
  options?: string[]
}

type SectionConfig = {
  label: string
  fields: Field[]
  singleton?: boolean
}

const configs = {
  news: {
    label: 'News and notices',
    fields: [
      { name: 'type', label: 'Content type', required: true, options: ['News', 'Notice'] },
      { name: 'summary', label: 'Summary', type: 'textarea', required: true },
      { name: 'body', label: 'Article or notice', type: 'textarea', required: true },
    ],
  },
  projects: {
    label: 'Projects',
    fields: [
      { name: 'summary', label: 'Description', type: 'textarea', required: true },
      { name: 'stage', label: 'Project status', options: ['Planned', 'Active', 'Completed'] },
      { name: 'location', label: 'Location' },
    ],
  },
  officers: {
    label: 'Current and former officers',
    fields: [
      { name: 'position', label: 'Position', required: true },
      { name: 'term', label: 'Officer status', required: true, options: ['Current', 'Former'] },
      { name: 'bio', label: 'Biography', type: 'textarea' },
    ],
  },
  services: {
    label: 'Services',
    fields: [
      { name: 'serviceType', label: 'Service directory', required: true, options: ['Youth service', 'Jawan Markaz'] },
      { name: 'description', label: 'Description', type: 'textarea', required: true },
      { name: 'audience', label: 'Who can apply' },
      { name: 'url', label: 'Request action, appointment type or website path' },
    ],
  },
  mentors: {
    label: 'Mentors',
    fields: [
      { name: 'expertise', label: 'Areas of expertise', required: true },
      { name: 'bio', label: 'Biography', type: 'textarea', required: true },
      { name: 'booking', label: 'Booking URL', type: 'url' },
    ],
  },
  assets: {
    label: 'Media assets',
    fields: [
      { name: 'album', label: 'Gallery album', type: 'album' },
      { name: 'caption', label: 'Caption', type: 'textarea' },
      { name: 'credit', label: 'Credit' },
      { name: 'alt', label: 'Alt text' },
      { name: 'usage', label: 'Usage locations', type: 'textarea' },
    ],
  },
  galleries: {
    label: 'Gallery albums',
    fields: [
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'location', label: 'Website placement' },
    ],
  },
  homepage: {
    label: 'Homepage selections',
    singleton: true,
    fields: [
      { name: 'intro', label: 'Homepage introduction', type: 'textarea' },
    ],
  },
  office: {
    label: 'Office details and opening hours',
    singleton: true,
    fields: [
      { name: 'officeName', label: 'Office name' },
      { name: 'address', label: 'Office address', type: 'textarea', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'hours', label: 'Opening hours', type: 'textarea', required: true },
      { name: 'directions', label: 'Directions and nearby landmark', type: 'textarea' },
      { name: 'map', label: 'Office map URL', type: 'url' },
    ],
  },
  website: {
    label: 'SEO and website settings',
    singleton: true,
    fields: [
      { name: 'siteName', label: 'Site name', required: true },
      { name: 'metaTitle', label: 'Default SEO title', required: true },
      { name: 'metaDescription', label: 'Default SEO description', type: 'textarea', required: true },
      { name: 'socialImage', label: 'Default social image URL', type: 'url' },
      { name: 'facebook', label: 'Facebook URL', type: 'url' },
      { name: 'instagram', label: 'Instagram URL', type: 'url' },
      { name: 'banner', label: 'Urgent banner message', type: 'textarea' },
      { name: 'bannerState', label: 'Urgent banner', options: ['Hidden', 'Visible'] },
      { name: 'tehsils', label: 'Swat tehsils (one per line)', type: 'textarea' },
      { name: 'localities', label: 'Villages and cities (Tehsil | Locality, one per line)', type: 'textarea' },
    ],
  },
} satisfies Record<string, SectionConfig>

type Kind = keyof typeof configs

type Entry = {
  id: string
  kind: Kind
  title: string
  publication: Publication
  order: number
  values: Record<string, string>
}

interface EditorialAdapter {
  list(kinds: Kind[]): Promise<Entry[]>
  save(entry: Entry): Promise<Entry>
  
  deleteMedia(id: string): Promise<void>
}

const tabs: Record<EditorialSection, Kind[]> = {
  content: ['news', 'projects', 'officers', 'services', 'mentors'],
  media: ['assets', 'galleries'],
  settings: ['homepage', 'office', 'website'],
}

const publicationLabels: Record<Publication, string> = {
  draft: 'Draft',
  ready: 'Ready for publication',
  published: 'Published',
  archived: 'Archived',
}

const featuredKinds = ['news', 'projects', 'services', 'mentors'] as const

const editorialAdapter: EditorialAdapter = {
  async list(kinds) {
    const groups = await Promise.all(kinds.map(kind => listAdminContent(kind)))
    return groups.flat().map(record => ({
      id: record.id,
      kind: record.kind as Kind,
      title: record.title,
      publication: record.publication,
      order: record.order,
      values: record.values,
    }))
  },
  async save(entry) {
    const saved = await saveAdminContent({
      ...(entry.id ? { id: entry.id } : {}),
      kind: entry.kind,
      title: entry.title,
      publication: entry.publication,
      order: entry.order,
      values: entry.values,
    })
    return {
      id: saved.id,
      kind: saved.kind as Kind,
      title: saved.title,
      publication: saved.publication,
      order: saved.order,
      values: saved.values,
    }
  },
    
async deleteMedia(id) {
  const result = await deleteAdminMedia(id)

  if (result.id !== id) {
    throw new Error('The media deletion could not be verified.')
  }
},

}

function sectionConfig(kind: Kind): SectionConfig {
  return configs[kind]
}

function Status({ value }: { value: Publication }) {
  return <span className="editorial-status" data-status={value}>{publicationLabels[value]}</span>
}

function safeMediaUrl(entry: Entry | undefined): string | null {
  const candidate = entry?.values.url
  if (!candidate || !URL.canParse(candidate)) return null
  const parsed = new URL(candidate)
  return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null
}

function mediaFileName(entry: Entry): string {
  if (entry.values.originalName) return entry.values.originalName
  const path = entry.values.filePath || entry.values.url
  const lastPart = path?.split('/').filter(Boolean).at(-1)
  if (!lastPart) return entry.title
  const filename = lastPart.split('?')[0]
  try {
    return decodeURIComponent(filename)
  } catch {
    return filename
  }
}

function MediaPreview({ entry, label }: { entry?: Entry; label: string }) {
  const url = safeMediaUrl(entry)
  const isImage = (entry?.values.mimeType?.startsWith('image/') ?? false)
    || Boolean(url && /\.(avif|gif|jpe?g|png|webp)(?:$|\?)/i.test(url))
  return <div className="editorial-media-preview">
    {url && isImage
      ? <img src={url} alt={label} loading="lazy" />
      : <span>{url ? 'Preview unavailable for this file type' : 'No image preview'}</span>}
  </div>
}

function EntryList({
  kind,
  all,
  root,
  onDelete,
   onBulkDelete,
}: {
  kind: Kind
  all: Entry[]
  root: string
  // onDelete: (entry: Entry) => Promise<void>
  onDelete: (entry: Entry) => Promise<void>
onBulkDelete: (entries: Entry[]) => Promise<string[]>
}) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [album, setAlbum] = useState('')
  const [sort, setSort] = useState('order')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
const [bulkDeleting, setBulkDeleting] = useState(false)
const [selectionMode, setSelectionMode] = useState(false)
  const albums = all.filter(entry => entry.kind === 'galleries')
  const query = search.trim().toLowerCase()
  const entries = all.filter(entry => {
    const albumTitle = albums.find(item => item.id === entry.values.album)?.title ?? ''
    const searchable = [entry.title, albumTitle, ...Object.values(entry.values)].join(' ').toLowerCase()
    return entry.kind === kind && searchable.includes(query)
      && (!status || entry.publication === status)
      && (!album || entry.values.album === album)
  }).sort((first, second) => sort === 'title'
    ? first.title.localeCompare(second.title)
    : first.order - second.order || first.title.localeCompare(second.title))
const selectedEntries = entries.filter(entry =>
  selectedIds.includes(entry.id)
)

const allVisibleSelected =
  entries.length > 0 &&
  entries.every(entry => selectedIds.includes(entry.id))

async function handleBulkDelete() {
  if (!selectedEntries.length || bulkDeleting) return

  setBulkDeleting(true)

  try {
    const deletedIds = await onBulkDelete(selectedEntries)

    setSelectedIds(current =>
      current.filter(id => !deletedIds.includes(id))
    )
  } finally {
    setBulkDeleting(false)
  }
}
  const mediaEntries = kind === 'assets' || kind === 'galleries'

  return <section className="ops-panel editorial-panel">
    {/* <div className="editorial-grid">
      <label>Search<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={mediaEntries ? 'Search saved name, filename or album' : 'Search records'} /></label>
      <label>Publication<select value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">All statuses</option>
        {Object.entries(publicationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      {kind === 'assets' && <label>Album<select value={album} onChange={event => setAlbum(event.target.value)}>
        <option value="">All albums</option>
        {albums.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>}
      <label>Sort<select value={sort} onChange={event => setSort(event.target.value)}>
        <option value="order">Display order</option><option value="title">Title (A–Z)</option>
      </select></label>
    </div> */}

    <div className="editorial-grid">
  <label>Search
    <input
      type="search"
      value={search}
      onChange={event => {
        setSearch(event.target.value)
        setSelectedIds([])
      }}
      placeholder={mediaEntries ? 'Search saved name, filename or album' : 'Search records'}
    />
  </label>

  <label>Publication
    <select
      value={status}
      onChange={event => {
        setStatus(event.target.value)
        setSelectedIds([])
      }}
    >
      <option value="">All statuses</option>
      {Object.entries(publicationLabels).map(([value, label]) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  </label>

  {kind === 'assets' && (
    <label>Album
      <select
        value={album}
        onChange={event => {
          setAlbum(event.target.value)
          setSelectedIds([])
        }}
      >
        <option value="">All albums</option>
        {albums.map(item => (
          <option key={item.id} value={item.id}>{item.title}</option>
        ))}
      </select>
    </label>
  )}

  <label>Sort
    <select
      value={sort}
      onChange={event => {
        setSort(event.target.value)
        setSelectedIds([])
      }}
    >
      <option value="order">Display order</option>
      <option value="title">Title (A–Z)</option>
    </select>
  </label>
</div>
    <p role="status">{entries.length} {entries.length === 1 ? 'record' : 'records'}</p>
   {kind === 'assets' && (
  <div className="editorial-bulk-toolbar">
    <button
      type="button"
      className="editorial-select-button"
      disabled={bulkDeleting}
      onClick={() => {
        setSelectionMode(current => {
          if (current) setSelectedIds([])
          return !current
        })
      }}
    >
      {selectionMode ? 'Cancel selection' : 'Select images'}
    </button>

    {selectionMode && (
      <>
        <label className="editorial-select-all">
          <input
            type="checkbox"
            checked={allVisibleSelected}
            disabled={bulkDeleting || entries.length === 0}
            onChange={event => {
              setSelectedIds(
                event.target.checked
                  ? entries.map(entry => entry.id)
                  : []
              )
            }}
          />
          Select all
        </label>

        {/* <span>{selectedEntries.length} selected</span> */}

        <button
          type="button"
          className="editorial-media-card__delete"
          disabled={!selectedEntries.length || bulkDeleting}
          onClick={() => void handleBulkDelete()}
        >
          {bulkDeleting
            ? 'Deleting...'
            : `Delete selected (${selectedEntries.length})`}
        </button>
      </>
    )}
  </div>
  // <div className="editorial-bulk-toolbar">
  //   <label>
  //     <input
  //       type="checkbox"
  //       checked={allVisibleSelected}
  //       disabled={bulkDeleting || entries.length === 0}
  //       onChange={event => {
  //         if (event.target.checked) {
  //           setSelectedIds(entries.map(entry => entry.id))
  //         } else {
  //           setSelectedIds([])
  //         }
  //       }}
  //     />
  //     Select all images
  //   </label>

  //   <span>
  //     {selectedEntries.length} selected
  //   </span>

  //   <button
  //     type="button"
  //     className="editorial-media-card__delete"
  //     disabled={!selectedEntries.length || bulkDeleting}
  //     onClick={() => void handleBulkDelete()}
  //   >
  //     {bulkDeleting
  //       ? 'Deleting...'
  //       : `Delete selected (${selectedEntries.length})`}
  //   </button>
  // </div>
  
)}
    {entries.length && mediaEntries ? <div className="editorial-media-grid">{entries.map(entry => {
      const galleryAssets = kind === 'galleries'
        ? all.filter(item => item.kind === 'assets' && item.values.album === entry.id)
        : []
      const previewEntry = kind === 'assets' ? entry : galleryAssets.find(item => safeMediaUrl(item))
      return <article className="editorial-media-card" key={entry.id}>
       {kind === 'assets' && selectionMode && (
  <label className="editorial-media-card__select">
    <input
      type="checkbox"
      checked={selectedIds.includes(entry.id)}
      disabled={bulkDeleting}
      onChange={event => {
        setSelectedIds(current =>
          event.target.checked
            ? [...current, entry.id]
            : current.filter(id => id !== entry.id)
        )
      }}
    />
    <span>Select</span>
  </label>
)}

        <MediaPreview entry={previewEntry} label={kind === 'assets' ? entry.values.alt || entry.title : `${entry.title} gallery cover`} />
        <div className="editorial-media-card__body">
          <div><Status value={entry.publication} /><small>{kind === 'assets' ? mediaFileName(entry) : `${galleryAssets.length} ${galleryAssets.length === 1 ? 'asset' : 'assets'}`}</small></div>
          <h3><Link to={`${root}/${entry.id}`}>{entry.title}</Link></h3>
          <p>{kind === 'assets' ? entry.values.caption || 'No caption saved.' : entry.values.description || 'No description saved.'}</p>
          {/* <Link className="editorial-media-card__edit" to={`${root}/${entry.id}/edit`} aria-label={`Edit ${entry.title}`}>Edit details or rename</Link> */}
         <div className="editorial-media-card__actions">
  <Link
    className="editorial-media-card__edit"
    to={`${root}/${entry.id}/edit`}
    aria-label={`Edit ${entry.title}`}
  >
    Edit details
  </Link>

  {kind === 'assets' && (
    <button
      type="button"
      className="editorial-media-card__delete"
      disabled={bulkDeleting}
      onClick={() => void onDelete(entry)}
    >
      Delete media
    </button>
  )}
</div>
        </div>
      </article>
    })}</div> : entries.length ? <div className="ops-table-wrap"><table className="ops-table">
      <thead><tr><th scope="col">Title</th><th scope="col">Publication</th><th scope="col">Actions</th></tr></thead>
      <tbody>{entries.map(entry => <tr key={entry.id}>
        <td data-label="Title"><Link to={`${root}/${entry.id}`}>{entry.title}</Link></td>
        <td data-label="Publication"><Status value={entry.publication} /></td>
        <td data-label="Actions"><Link to={`${root}/${entry.id}/edit`} aria-label={`Edit ${entry.title}`}>Edit</Link></td>
      </tr>)}</tbody>
    </table></div> : <p>{query || status || album ? 'No records match these filters.' : 'No records yet.'}</p>}
  </section>
}

function EntryForm({ kind, entry, all, root, onSave }: {
  kind: Kind
  entry?: Entry
  all: Entry[]
  root: string
  onSave: (entry: Entry) => void
}) {
  const config = sectionConfig(kind)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const form = event.currentTarget
    const formData = new FormData(form)
    const read = (name: string) => String(formData.get(name) ?? '').trim()
    const problems: Record<string, string> = {}
    const title = config.singleton ? config.label : read('title')
    const publication = config.singleton ? 'draft' : read('publication') as Publication
    const order = config.singleton ? 0 : Number(read('order'))
    const values = {
      ...(entry?.values ?? {}),
      ...Object.fromEntries(config.fields.map(field => [field.name, read(field.name)])),
    }

    if (!title) problems.title = 'Enter a title.'
    if (!Number.isSafeInteger(order) || order < 0) problems.order = 'Enter a non-negative whole number.'

    for (const field of config.fields) {
      const value = values[field.name]
      if (field.required && !value) problems[field.name] = `Enter ${field.label.toLowerCase()}.`
      if (value && field.type === 'url') {
        const url = URL.canParse(value) ? new URL(value) : null
        if (!url || !['http:', 'https:'].includes(url.protocol)) problems[field.name] = 'Enter an HTTP or HTTPS URL.'
      }
      if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        problems[field.name] = 'Enter a valid email address.'
      }
    }

    if (kind === 'assets') {
      const upload = formData.get('uploadFile')
      if (!entry && (!(upload instanceof File) || upload.size === 0)) {
        problems.uploadFile = 'Choose a media file to upload.'
      }
      if (values.album && !all.some(item => item.kind === 'galleries' && item.id === values.album)) {
        problems.album = 'Choose an existing album.'
      }
      if (publication === 'ready' || publication === 'published') {
        if (!values.alt) problems.alt = 'Add alt text before marking the asset ready or published.'
        if (!values.credit) problems.credit = 'Add a credit before marking the asset ready or published.'
      }
    }

    if (kind === 'homepage') {
      for (const featuredKind of featuredKinds) {
        const id = read(featuredKind)
        if (id && !all.some(item => item.kind === featuredKind && item.id === id && item.publication === 'published')) {
          problems[featuredKind] = 'Choose a published record.'
        }
        values[featuredKind] = id
      }
    }

    setErrors(problems)
    setFailed(false)
    const firstError = Object.keys(problems)[0]
    if (firstError) {
      const control = form.elements.namedItem(firstError)
      if (control instanceof HTMLElement) control.focus()
      return
    }

    if (publication === 'archived' && entry?.publication !== 'archived'
      && !window.confirm('Archive this record? It cannot be republished.')) return

    setSaving(true)
    try {
      const upload = formData.get('uploadFile')
      if (kind === 'assets' && upload instanceof File && upload.size > 0) {
        setUploadProgress(0)
        const result = await uploadImageKitFile(upload, setUploadProgress)
        values.url = result.url
        values.fileId = result.fileId
        values.filePath = result.filePath
        values.originalName = result.name
        values.mimeType = upload.type || result.fileType || 'application/octet-stream'
        values.size = String(result.size ?? upload.size)
        values.width = result.width ? String(result.width) : ''
        values.height = result.height ? String(result.height) : ''
      }
      onSave(await editorialAdapter.save({ id: entry?.id ?? '', kind, title, publication, order, values }))
      setUploadProgress(null)
      setSaving(false)
    } catch {
      setFailed(true)
      setUploadProgress(null)
      setSaving(false)
    }
  }

  function props(name: string, required?: boolean) {
    return {
      name,
      required,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `editorial-error-${name}` : undefined,
    }
  }

  function issue(name: string) {
    return errors[name] && <small id={`editorial-error-${name}`} className="editorial-error">{errors[name]}</small>
  }

  return <form className="ops-panel editorial-panel" onSubmit={submit} noValidate>
    <h2>{config.singleton ? config.label : entry ? 'Edit record' : 'Create record'}</h2>
    {Object.keys(errors).length > 0 && <p role="alert" className="editorial-error">Correct the highlighted fields.</p>}
    {failed && <p role="alert" className="editorial-error">The record could not be saved. No database change was confirmed; try again.</p>}
    <fieldset disabled={saving} className="editorial-grid editorial-fields">
      <legend>Details</legend>
      {!config.singleton && <>
        <div><label>{kind === 'assets' ? 'Saved display name' : 'Title'}<input {...props('title', true)} defaultValue={entry?.title} /></label>{issue('title')}</div>
        <div><label>Display order<input {...props('order')} type="number" min="0" defaultValue={entry?.order ?? 0} /></label>{issue('order')}</div>
        <label>Publication<select name="publication" defaultValue={entry?.publication ?? 'draft'}>
          {Object.entries(publicationLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
      </>}
      {kind === 'assets' && <div className="editorial-wide">
        {entry && <MediaPreview entry={entry} label={entry.values.alt || entry.title} />}
        <label>{entry ? 'Replace media file (optional)' : 'Media file'}
          <input {...props('uploadFile', !entry)} type="file" accept="image/*,video/*,.pdf" />
        </label>
        {issue('uploadFile')}
        {entry?.values.url && <p><strong>Current file:</strong> {mediaFileName(entry)} · <a href={entry.values.url} target="_blank" rel="noreferrer">Open original</a></p>}
      </div>}
      {config.fields.map(field => {
        const options = field.type === 'album'
          ? all.filter(item => item.kind === 'galleries').map(item => ({ value: item.id, label: item.title }))
          : field.options?.map(option => ({ value: option, label: option }))
        const inputProps = { ...props(field.name, field.required), defaultValue: entry?.values[field.name] ?? '' }
        return <div key={field.name} className={field.type === 'textarea' ? 'editorial-wide' : undefined}>
          <label>{field.label}
            {options ? <select {...inputProps}>
              <option value="">Select</option>
              {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : field.type === 'textarea' ? <textarea {...inputProps} />
              : <input {...inputProps} type={field.type ?? 'text'} />}
          </label>
          {issue(field.name)}
        </div>
      })}
      {kind === 'homepage' && featuredKinds.map(featuredKind => {
        const choices = all.filter(item => item.kind === featuredKind && item.publication === 'published')
        const saved = entry?.values[featuredKind]
        return <div key={featuredKind}>
          <label>Featured {sectionConfig(featuredKind).label.toLowerCase()}
            <select {...props(featuredKind)} defaultValue={choices.some(item => item.id === saved) ? saved : ''}>
              <option value="">None</option>
              {choices.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          {saved && !choices.some(item => item.id === saved) && <small>Previous selection is no longer published.</small>}
          {issue(featuredKind)}
        </div>
      })}
    </fieldset>
    {kind === 'assets' && <>
      <p>Files upload directly to ImageKit using a short-lived server signature. The private key never reaches this browser.</p>
      {uploadProgress !== null && <p role="status">Uploading media: {uploadProgress}%</p>}
    </>}
    <div className="editorial-actions">
      <button type="submit" disabled={saving} className="ops-button ops-button--primary">
        {saving ? (uploadProgress !== null ? `Uploading ${uploadProgress}%…` : 'Saving…') : 'Save changes'}
      </button>
      {!config.singleton && <Link to={entry ? `${root}/${entry.id}` : root}>Cancel</Link>}
    </div>
  </form>
}

function EntryDetail({ kind, all, root, edit, onSave }: {
  kind: Kind
  all: Entry[]
  root: string
  edit?: boolean
  onSave: (entry: Entry) => void
}) {
  const { id } = useParams()
  const entry = all.find(item => item.id === id && item.kind === kind)
  if (!entry) return <section className="ops-panel editorial-panel">
    <h2>Record not found</h2><Link to={root}>Return to records</Link>
  </section>
  if (edit) return <EntryForm key={entry.id} kind={kind} entry={entry} all={all} root={root} onSave={onSave} />

  const assets = kind === 'galleries'
    ? all.filter(item => item.kind === 'assets' && item.values.album === entry.id)
    : []

  return <section className="ops-panel editorial-panel">
    <h2>{entry.title}</h2>
    <Status value={entry.publication} />
    {kind === 'assets' && <MediaPreview entry={entry} label={entry.values.alt || entry.title} />}
    <dl className="editorial-grid editorial-details">
      <div><dt>Display order</dt><dd>{entry.order}</dd></div>
      {sectionConfig(kind).fields.map(field => {
        const value = entry.values[field.name]
        const display = field.type === 'album'
          ? all.find(item => item.kind === 'galleries' && item.id === value)?.title
          : value
        return <div key={field.name}><dt>{field.label}</dt><dd>{display || '—'}</dd></div>
      })}
    </dl>
    {kind === 'galleries' && <>
      <h3>Album assets</h3>
      {assets.length ? <ul>{assets.map(asset => <li key={asset.id}>{asset.title}</li>)}</ul> : <p>No assets assigned.</p>}
    </>}
    <div className="editorial-actions"><Link to={`${root}/${entry.id}/edit`}>Edit record</Link><Link to={root}>Return to records</Link></div>
  </section>
}

type LoadState = { status: 'loading' | 'error' } | { status: 'ready'; entries: Entry[] }

function Category({ kind, base }: { kind: Kind; base: string }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState('')
  const navigate = useNavigate()
  const config = sectionConfig(kind)
  const root = `${base}/${kind}`

  useEffect(() => {
    let active = true
    const dependencies: Kind[] = kind === 'homepage'
      ? ['homepage', ...featuredKinds]
      : kind === 'assets' || kind === 'galleries' ? ['assets', 'galleries'] : [kind]
    void editorialAdapter.list(dependencies).then(entries => {
      if (active) setLoad({ status: 'ready', entries })
    }).catch(() => {
      if (active) setLoad({ status: 'error' })
    })
    return () => { active = false }
  }, [attempt])

  function onSave(entry: Entry) {
    setLoad(previous => previous.status === 'ready'
      ? { status: 'ready', entries: [...previous.entries.filter(item => item.id !== entry.id), entry] }
      : previous)
    setNotice('Changes were saved.')
    if (!config.singleton) void navigate(`${root}/${entry.id}`, { replace: true })
  }
  async function onDeleteMedia(entry: Entry) {
    const confirmed = window.confirm(
      `Permanently delete "${entry.title}"?\n\nThis will delete the media file from ImageKit and remove its media record. This action cannot be undone.`,
    )

    if (!confirmed) return

    setNotice('')

    try {
      await editorialAdapter.deleteMedia(entry.id)

      setLoad(previous =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              entries: previous.entries.filter(item => item.id !== entry.id),
            }
          : previous,
      )

      setNotice(`"${entry.title}" was deleted successfully.`)
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : 'Could not delete this media. Please try again.',
      )
    }
  }
async function onBulkDeleteMedia(entries: Entry[]): Promise<string[]> {
  if (entries.length === 0) return []

  const confirmed = window.confirm(
    `Permanently delete ${entries.length} selected image(s)?\n\n` +
    'This will remove their gallery and website references, delete their files from ImageKit, and remove their media records. This action cannot be undone.',
  )

  if (!confirmed) return []

  setNotice('Deleting selected images...')

  const deletedIds: string[] = []
  const failedTitles: string[] = []

  // Process images individually using the existing deletion logic.
  for (const entry of entries) {
    try {
      await editorialAdapter.deleteMedia(entry.id)
      deletedIds.push(entry.id)
    } catch {
      failedTitles.push(entry.title)
    }
  }

  // Remove successfully deleted images from the frontend.
  setLoad(previous =>
    previous.status === 'ready'
      ? {
          status: 'ready',
          entries: previous.entries.filter(
            item => !deletedIds.includes(item.id)
          ),
        }
      : previous,
  )

  if (failedTitles.length === 0) {
    setNotice(
      `${deletedIds.length} image(s) deleted successfully.`,
    )
  } else {
    setNotice(
      `${deletedIds.length} image(s) deleted successfully. ` +
      `${failedTitles.length} image(s) could not be deleted. ` +
      `Please retry the remaining images.`,
    )
  }

  return deletedIds
}
  return <>
    <header className="editorial-header">
      <div><h1>{config.label}</h1><p>Live records from the protected DYO database.</p></div>
      {!config.singleton && load.status === 'ready' && <Link className="ops-button ops-button--primary" to={`${root}/new`} onClick={() => setNotice('')}>Add record</Link>}
    </header>
    {notice && <p role="status" className="editorial-notice">{notice}</p>}
    {load.status === 'loading' && <AdminPageSkeleton variant={kind === 'assets' || kind === 'galleries' ? 'media' : 'list'} />}
    {load.status === 'error' && <p role="alert">Couldn’t load records. <button type="button" onClick={() => {
      setLoad({ status: 'loading' })
      setAttempt(value => value + 1)
    }}>Retry</button></p>}
    {load.status === 'ready' && (config.singleton
      ? <EntryForm kind={kind} entry={load.entries.find(entry => entry.kind === kind)} all={load.entries} root={root} onSave={onSave} />
      : <Routes>
        {/* <Route index element={<EntryList kind={kind} all={load.entries} root={root} />} /> */}
        <Route index element={ 
          <EntryList kind={kind} all={load.entries} root={root} onDelete={onDeleteMedia}   onBulkDelete={onBulkDeleteMedia} />}
           />
        <Route path="new" element={<EntryForm kind={kind} all={load.entries} root={root} onSave={onSave} />} />
        <Route path=":id" element={<EntryDetail kind={kind} all={load.entries} root={root} onSave={onSave} />} />
        <Route path=":id/edit" element={<EntryDetail edit kind={kind} all={load.entries} root={root} onSave={onSave} />} />
        <Route path="*" element={<Navigate to={root} replace />} />
      </Routes>)}
  </>
}

export default function EditorialPage({ section, base }: { section: EditorialSection; base: string }) {
  const kinds = tabs[section]
  return <main className="ops-main ops-section-page editorial">
    <nav className="editorial-nav" aria-label={`${section} sections`}>
      {kinds.map(kind => <NavLink key={kind} to={`${base}/${kind}`}>{sectionConfig(kind).label}</NavLink>)}
    </nav>
    <Routes>
      {kinds.map(kind => <Route key={kind} path={`${kind}/*`} element={<Category key={kind} kind={kind} base={base} />} />)}
      <Route path="*" element={<Navigate to={`${base}/${kinds[0]}`} replace />} />
    </Routes>
  </main>
}
