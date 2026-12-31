import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { Building2, Globe2, House, ShieldCheck, UserRoundCog, type LucideIcon } from 'lucide-react'
import { deleteAdminContent, deleteAdminMedia, listAdminContent, saveAdminContent, uploadImageKitFile } from '../contentApi'
import AdminMediaPicker, { type AdminMediaPickerAsset, type AdminMediaUploadInput } from '../components/AdminMediaPicker'
import AdminPageSkeleton from '../components/AdminPageSkeleton'
import { ListPagination } from '../reviews/ReviewParts'
import { OpsStatePanel } from '../operations/OperationsParts'
import { showToast } from '../../components/ui/toast'
import ModalDialog from '../../components/ui/ModalDialog'
import AdminStaffPage from '../settings/AdminStaffPage'
import { useAdminAuth } from '../auth/AdminAuthProvider'
import { useAdminConfirm } from '../components/useAdminConfirm'
import './EditorialPage.css'

export type EditorialSection = 'content' | 'media' | 'settings'
type Publication = 'draft' | 'ready' | 'published' | 'archived'

type Field = {
  name: string
  label: string
  type?: 'text' | 'textarea' | 'url' | 'link' | 'email' | 'number' | 'date' | 'album' | 'asset'
  required?: boolean
  options?: string[]
  multiple?: boolean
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
      { name: 'coverMediaId', label: 'Images (news posts only; first is cover)', type: 'asset', multiple: true },
    ],
  },
  projects: {
    label: 'Projects',
    fields: [
      { name: 'summary', label: 'Description', type: 'textarea', required: true },
      { name: 'stage', label: 'Project status', options: ['Planned', 'Active', 'Completed'] },
      { name: 'location', label: 'Location' },
      { name: 'coverMediaId', label: 'Project images (first is cover)', type: 'asset', multiple: true },
    ],
  },
  officers: {
    label: 'Current and former officers',
    fields: [
      { name: 'position', label: 'Position', required: true },
      { name: 'email', label: 'Official email address', type: 'email' },
      { name: 'term', label: 'Officer status', required: true, options: ['Current', 'Former'] },
      { name: 'termStartedOn', label: 'Term started', type: 'date' },
      { name: 'termEndedOn', label: 'Term ended', type: 'date' },
      { name: 'bio', label: 'Biography', type: 'textarea' },
      { name: 'portraitMediaId', label: 'Portrait image', type: 'asset' },
    ],
  },
  services: {
    label: 'Services',
    fields: [
      { name: 'serviceType', label: 'Service directory', required: true, options: ['Youth service', 'Jawan Markaz'] },
      { name: 'description', label: 'Description', type: 'textarea', required: true },
      { name: 'audience', label: 'Who can apply' },
      { name: 'url', label: 'Request action, appointment type or website path' },
      { name: 'coverMediaId', label: 'Service images (first is cover)', type: 'asset', multiple: true },
    ],
  },
  mentors: {
    label: 'Leaders',
    fields: [
      { name: 'role', label: 'Role or headline', required: true },
      { name: 'expertise', label: 'Areas of expertise (optional, comma-separated)' },
      { name: 'bio', label: 'Biography and spotlight message', type: 'textarea', required: true },
      { name: 'portraitMediaId', label: 'Portrait image', type: 'asset' },
    ],
  },
  assets: {
    label: 'Media assets',
    fields: [
      { name: 'album', label: 'Gallery album', type: 'album' },
      { name: 'caption', label: 'Caption', type: 'textarea' },
      { name: 'credit', label: 'Credit (optional)' },
      { name: 'alt', label: 'Alt text (optional)' },
      { name: 'usage', label: 'Usage locations', type: 'textarea' },
    ],
  },
  galleries: {
    label: 'Gallery albums',
    fields: [
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'location', label: 'Public gallery section or event name' },
      { name: 'coverMediaId', label: 'Album cover image', type: 'asset' },
    ],
  },
  homepage: {
    label: 'Homepage selections',
    singleton: true,
    fields: [
      { name: 'heroEyebrow', label: 'Hero eyebrow', required: true },
      { name: 'heroTitleLineOne', label: 'Hero title — first line', required: true },
      { name: 'heroTitleLineTwo', label: 'Hero title — second line', required: true },
      { name: 'intro', label: 'Hero introduction', type: 'textarea', required: true },
      { name: 'primaryActionLabel', label: 'Primary button label', required: true },
      { name: 'primaryActionUrl', label: 'Primary button link', type: 'link', required: true },
      { name: 'secondaryActionLabel', label: 'Secondary button label', required: true },
      { name: 'secondaryActionUrl', label: 'Secondary button link', type: 'link', required: true },
      { name: 'tertiaryActionLabel', label: 'Third button label', required: true },
      { name: 'tertiaryActionUrl', label: 'Third button link', type: 'link', required: true },
      { name: 'tickerItems', label: 'Service ticker items (one per line)', type: 'textarea', required: true },
      { name: 'featuredEyebrow', label: 'Featured activity eyebrow', required: true },
      { name: 'featuredTitle', label: 'Featured activity title', required: true },
      { name: 'featuredSummary', label: 'Featured activity summary', type: 'textarea', required: true },
      { name: 'featuredMediaId', label: 'Featured activity image', type: 'asset' },
      { name: 'featuredActionLabel', label: 'Featured activity button label', required: true },
      { name: 'featuredActionUrl', label: 'Featured activity button link', type: 'link', required: true },
      { name: 'storyEyebrow', label: 'Youth story eyebrow', required: true },
      { name: 'storyTitle', label: 'Youth story title', required: true },
      { name: 'storySummary', label: 'Youth story summary', type: 'textarea', required: true },
      { name: 'storyMediaId', label: 'Youth story image', type: 'asset' },
      { name: 'storyPrimaryActionLabel', label: 'Youth story primary button label', required: true },
      { name: 'storyPrimaryActionUrl', label: 'Youth story primary button link', type: 'link', required: true },
      { name: 'storySecondaryActionLabel', label: 'Youth story secondary button label', required: true },
      { name: 'storySecondaryActionUrl', label: 'Youth story secondary button link', type: 'link', required: true },
      { name: 'leader1Name', label: 'Leadership card 1 — name', required: true },
      { name: 'leader1Title', label: 'Leadership card 1 — role', required: true },
      { name: 'leader1Message', label: 'Leadership card 1 — message', type: 'textarea', required: true },
      { name: 'leader1MediaId', label: 'Leadership card 1 — portrait', type: 'asset' },
      { name: 'leader2Name', label: 'Leadership card 2 — name', required: true },
      { name: 'leader2Title', label: 'Leadership card 2 — role', required: true },
      { name: 'leader2Message', label: 'Leadership card 2 — message', type: 'textarea', required: true },
      { name: 'leader2MediaId', label: 'Leadership card 2 — portrait', type: 'asset' },
      { name: 'leader3Name', label: 'Leadership card 3 — name', required: true },
      { name: 'leader3Title', label: 'Leadership card 3 — role', required: true },
      { name: 'leader3Message', label: 'Leadership card 3 — message', type: 'textarea', required: true },
      { name: 'leader3MediaId', label: 'Leadership card 3 — portrait', type: 'asset' },
      { name: 'leader4Name', label: 'Leadership card 4 — name', required: true },
      { name: 'leader4Title', label: 'Leadership card 4 — role', required: true },
      { name: 'leader4Message', label: 'Leadership card 4 — message', type: 'textarea', required: true },
      { name: 'leader4MediaId', label: 'Leadership card 4 — portrait', type: 'asset' },
      { name: 'leader5Name', label: 'Leadership card 5 — name', required: true },
      { name: 'leader5Title', label: 'Leadership card 5 — role', required: true },
      { name: 'leader5Message', label: 'Leadership card 5 — message', type: 'textarea', required: true },
      { name: 'leader5MediaId', label: 'Leadership card 5 — portrait', type: 'asset' },
      { name: 'leader6Name', label: 'Leadership card 6 — name', required: true },
      { name: 'leader6Title', label: 'Leadership card 6 — role', required: true },
      { name: 'leader6Message', label: 'Leadership card 6 — message', type: 'textarea', required: true },
      { name: 'leader6MediaId', label: 'Leadership card 6 — portrait', type: 'asset' },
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
      { name: 'keywords', label: 'SEO keywords and search phrases', type: 'textarea', required: true },
      { name: 'socialImage', label: 'Default social image URL', type: 'url' },
      { name: 'googleSiteVerification', label: 'Google Search Console verification code' },
      { name: 'facebook', label: 'Facebook URL', type: 'url' },
      { name: 'instagram', label: 'Instagram URL', type: 'url' },
      { name: 'banner', label: 'Urgent banner message', type: 'textarea' },
      { name: 'bannerState', label: 'Urgent banner', options: ['Hidden', 'Visible'] },
      { name: 'bannerActionLabel', label: 'Urgent banner button label' },
      { name: 'bannerActionUrl', label: 'Urgent banner button link', type: 'link' },
      { name: 'popupState', label: 'Popup promotion', options: ['Hidden', 'Visible'] },
      { name: 'popupTitle', label: 'Popup title' },
      { name: 'popupDescription', label: 'Popup description', type: 'textarea' },
      { name: 'popupImageMediaId', label: 'Popup image', type: 'asset' },
      { name: 'popupActionLabel', label: 'Popup button label' },
      { name: 'popupActionUrl', label: 'Popup destination page or link', type: 'link' },
      { name: 'tehsils', label: 'Swat tehsils (one per line)', type: 'textarea' },
      { name: 'localities', label: 'Villages and cities (Tehsil | Locality, one per line)', type: 'textarea' },
    ],
  },
  security: {
    label: 'Administrator security',
    singleton: true,
    fields: [
      { name: 'recoveryEmail', label: 'Administrator recovery email', type: 'email', required: true },
      { name: 'maxIncorrectAttempts', label: 'Incorrect attempts before lock', type: 'number', required: true },
      { name: 'lockHours', label: 'Recovery lock duration (hours)', type: 'number', required: true },
    ],
  },
} satisfies Record<string, SectionConfig>

type Kind = keyof typeof configs
type HomepageGroupId = 'hero' | 'actions' | 'featured' | 'story' | 'registrations' | 'leader1' | 'leader2' | 'leader3' | 'leader4' | 'leader5' | 'leader6' | 'selections'

interface SettingsGroup {
  id: string
  label: string
  description: string
  fields: string[]
}

const homepageGroups: Array<{ id: HomepageGroupId; label: string; description: string }> = [
  { id: 'hero', label: 'Hero introduction', description: 'The first heading and introduction visitors see on the homepage.' },
  { id: 'actions', label: 'Hero actions', description: 'The three hero buttons and the service ticker beneath the introduction.' },
  { id: 'featured', label: 'Featured activity', description: 'The highlighted activity card, its image, summary and destination.' },
  { id: 'story', label: 'Youth story', description: 'The large youth story panel and its two action links.' },
  { id: 'registrations', label: 'Open registrations', description: 'Choose and order the three open opportunity cards shown on the homepage.' },
  { id: 'leader1', label: 'Leader 1', description: 'Name, official role, message and portrait for the first leadership profile.' },
  { id: 'leader2', label: 'Leader 2', description: 'Name, official role, message and portrait for the second leadership profile.' },
  { id: 'leader3', label: 'Leader 3', description: 'Name, official role, message and portrait for the third leadership profile.' },
  { id: 'leader4', label: 'Leader 4', description: 'Name, official role, message and portrait for the fourth leadership profile.' },
  { id: 'leader5', label: 'Leader 5', description: 'Name, official role, message and portrait for the fifth leadership profile.' },
  { id: 'leader6', label: 'Leader 6', description: 'Name, official role, message and portrait for the sixth leadership profile.' },
  { id: 'selections', label: 'Featured records', description: 'Choose which published records receive additional homepage emphasis.' },
]

const settingsGroups: Partial<Record<Kind, SettingsGroup[]>> = {
  homepage: homepageGroups.map(group => ({ ...group, fields: [] })),
  office: [
    { id: 'identity', label: 'Office identity', description: 'The official office name and public address.', fields: ['officeName', 'address'] },
    { id: 'contact', label: 'Contact channels', description: 'The phone number and email address visitors use to contact DYO Swat.', fields: ['phone', 'email'] },
    { id: 'visit', label: 'Visit the office', description: 'Opening hours, directions, nearby landmarks and the map destination.', fields: ['hours', 'directions', 'map'] },
  ],
  website: [
    { id: 'seo', label: 'Search appearance', description: 'The site name, search title, description and keywords used by search engines.', fields: ['siteName', 'metaTitle', 'metaDescription', 'keywords'] },
    { id: 'discovery', label: 'Search & social', description: 'Social preview, Search Console verification and official social accounts.', fields: ['socialImage', 'googleSiteVerification', 'facebook', 'instagram'] },
    { id: 'banner', label: 'Urgent banner', description: 'Control the announcement bar, its message, button and visibility.', fields: ['banner', 'bannerState', 'bannerActionLabel', 'bannerActionUrl'] },
    { id: 'popup', label: 'Promotion popup', description: 'Control the optional public popup image, copy, destination and visibility.', fields: ['popupState', 'popupTitle', 'popupDescription', 'popupImageMediaId', 'popupActionLabel', 'popupActionUrl'] },
    { id: 'locations', label: 'Form locations', description: 'Maintain the Swat tehsil, village and city choices used by public forms.', fields: ['tehsils', 'localities'] },
  ],
  security: [
    { id: 'recovery', label: 'Recovery account', description: 'The only email address allowed to request administrator password recovery.', fields: ['recoveryEmail'] },
    { id: 'protection', label: 'Attempt protection', description: 'Control the incorrect-attempt threshold and temporary recovery lock duration.', fields: ['maxIncorrectAttempts', 'lockHours'] },
  ],
}

function homepageGroupForField(name: string): HomepageGroupId {
  if (name.startsWith('registrationOpportunity')) return 'registrations'
  if (name.startsWith('leader1')) return 'leader1'
  if (name.startsWith('leader2')) return 'leader2'
  if (name.startsWith('leader3')) return 'leader3'
  if (name.startsWith('leader4')) return 'leader4'
  if (name.startsWith('leader5')) return 'leader5'
  if (name.startsWith('leader6')) return 'leader6'
  if (name.startsWith('featured')) return 'featured'
  if (name.startsWith('story')) return 'story'
  if (name.includes('Action') || name === 'tickerItems') return 'actions'
  return 'hero'
}

function settingsGroupForField(kind: Kind, name: string): string {
  if (kind === 'homepage') return homepageGroupForField(name)
  return settingsGroups[kind]?.find(group => group.fields.includes(name))?.id ?? 'details'
}

function positionFieldForMediaField(name: string): string {
  return name.endsWith('MediaId') ? `${name.slice(0, -2)}Position` : `${name}Position`
}

type SettingsArea = 'homepage' | 'office' | 'website' | 'security' | 'staff'

const settingsNavigation: Record<SettingsArea, {
  icon: LucideIcon
  description: string
}> = {
  homepage: { icon: House, description: 'Hero, stories, leadership and homepage highlights' },
  office: { icon: Building2, description: 'Address, contact information, timings and directions' },
  website: { icon: Globe2, description: 'SEO, urgent banner, popup and public form locations' },
  security: { icon: ShieldCheck, description: 'Recovery email and password-recovery protection' },
  staff: { icon: UserRoundCog, description: 'Staff accounts, roles and workspace permissions' },
}

function settingsAreaLabel(kind: SettingsArea): string {
  return kind === 'staff' ? 'Staff access' : sectionConfig(kind).label
}

type DependencyKind = Kind | 'opportunities'

type Entry = {
  id: string
  kind: DependencyKind
  title: string
  publication: Publication
  order: number
  updatedAt: string
  values: Record<string, string>
}

interface EditorialAdapter {
  list(kinds: DependencyKind[]): Promise<Entry[]>
  save(entry: Entry): Promise<Entry>
  deleteContent(kind: Kind, id: string): Promise<void>
  deleteMedia(id: string): Promise<void>
}

const tabs: Record<EditorialSection, Kind[]> = {
  content: ['news', 'projects', 'officers', 'services', 'mentors'],
  media: ['assets', 'galleries'],
  settings: ['homepage', 'office', 'website', 'security'],
}

const publicationLabels: Record<Publication, string> = {
  draft: 'Draft',
  ready: 'Ready for publication',
  published: 'Published',
  archived: 'Archived',
}

const featuredKinds = ['news', 'projects', 'services', 'mentors'] as const

const kindSlugs: Partial<Record<Kind, string>> = {
  mentors: 'leaders',
}

function slugForKind(kind: Kind): string {
  return kindSlugs[kind] ?? kind
}

const editorialAdapter: EditorialAdapter = {
  async list(kinds) {
    const groups = await Promise.all(kinds.map(kind => listAdminContent(kind)))
    return groups.flat().map(record => ({
      id: record.id,
      kind: record.kind as DependencyKind,
      title: record.title,
      publication: record.publication,
      order: record.order,
      updatedAt: record.updatedAt,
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
      updatedAt: saved.updatedAt,
      values: saved.values,
    }
  },
  async deleteContent(kind, id) {
    await deleteAdminContent(kind, id)
  },
  async deleteMedia(id) {
    const deleted = await deleteAdminMedia(id)
    if (deleted.id !== id) throw new Error('The media deletion could not be verified.')
  },
}

const deletableKinds: Kind[] = ['news', 'projects', 'officers', 'services', 'mentors']

function recordSingular(kind: Kind): string {
  switch (kind) {
    case 'news': return 'news record or notice'
    case 'projects': return 'project'
    case 'officers': return 'officer'
    case 'services': return 'service'
    case 'mentors': return 'leader'
    case 'galleries': return 'gallery album'
    case 'assets': return 'media asset'
    default: return 'record'
  }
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

function GalleryAlbumPicker({ all, value, onChange }: { all: Entry[]; value: string; onChange: (value: string) => void }) {
  const [query, setQuery] = useState('')
  const galleries = all.filter(item => item.kind === 'galleries' && item.title.toLowerCase().includes(query.trim().toLowerCase()))
  const assets = all.filter(item => item.kind === 'assets')

  return <div className="editorial-album-picker">
    <input type="hidden" name="album" value={value} />
    <div className="editorial-album-picker__head"><strong>Gallery album</strong><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search albums" /></div>
    <div className="editorial-album-picker__grid">
      <button type="button" data-selected={!value || undefined} onClick={() => onChange('')}><span className="editorial-album-picker__empty">No album</span><strong>Unassigned media</strong></button>
      {galleries.map(gallery => {
        const coverId = gallery.values.coverMediaId
        const cover = assets.find(asset => asset.id === coverId) ?? assets.find(asset => asset.values.album === gallery.id)
        return <button key={gallery.id} type="button" data-selected={value === gallery.id || undefined} onClick={() => onChange(gallery.id)}>
          {cover?.values.url ? <img src={cover.values.url} alt="" loading="lazy" /> : <span className="editorial-album-picker__empty">No cover</span>}
          <strong>{gallery.title}</strong>
        </button>
      })}
    </div>
  </div>
}

function SettingsEditorShell({ singleton, title, activeLabel, onClose, onSubmit, children }: {
  singleton: boolean
  title: string
  activeLabel?: string
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  children: ReactNode
}) {
  if (!singleton) return <>{children}</>
  if (!activeLabel) return null
  return <ModalDialog open onClose={onClose} eyebrow={title} title={activeLabel} titleId="settings-group-modal-title" size="wide">
    <div className="editorial editorial-record-modal editorial-record-modal--settings-group">
      {/* The dialog is portaled to document.body, so the form must live inside it. */}
      <form className="ops-panel editorial-panel" onSubmit={onSubmit} noValidate>{children}</form>
    </div>
  </ModalDialog>
}

function EntryList({ kind, all, root, onDelete, onBulkDelete, search, setSearch, status, setStatus, album, setAlbum, sort, setSort, page, setPage, resetFilters }: {
  kind: Kind
  all: Entry[]
  root: string
  onDelete: (entry: Entry) => Promise<void>
  onBulkDelete: (entries: Entry[]) => Promise<string[]>
  search: string
  setSearch: (value: string) => void
  status: string
  setStatus: (value: string) => void
  album: string
  setAlbum: (value: string) => void
  sort: string
  setSort: (value: string) => void
  page: number
  setPage: (value: number) => void
  resetFilters: () => void
}) {
  const navigate = useNavigate()
  const [selectionMode, setSelectionMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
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

  const mediaEntries = kind === 'assets' || kind === 'galleries'
  const publishedCount = entries.filter(entry => entry.publication === 'published').length
  const archivedCount = entries.filter(entry => entry.publication === 'archived').length
  const unpublishedCount = entries.length - publishedCount - archivedCount

  const pageSize = 10
  const pageCount = Math.max(1, Math.ceil(entries.length / pageSize))
  const currentPage = Math.min(Math.max(page, 1), pageCount)
  const pagedEntries = entries.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const selectedEntries = entries.filter((entry) => selectedIds.includes(entry.id))
  const allVisibleSelected = entries.length > 0 && entries.every((entry) => selectedIds.includes(entry.id))

  async function handleBulkDelete() {
    if (!selectedEntries.length || bulkDeleting) return
    setBulkDeleting(true)
    try {
      const deletedIds = await onBulkDelete(selectedEntries)
      setSelectedIds((current) => current.filter((id) => !deletedIds.includes(id)))
    } finally {
      setBulkDeleting(false)
    }
  }

  async function handleDelete(entry: Entry) {
    if (deletingId) return
    setDeletingId(entry.id)
    try {
      await onDelete(entry)
    } finally {
      setDeletingId(null)
    }
  }

  return <>
    <section className="ops-section-stats ops-review-summary" aria-label="Record summary">
      <article>
        <span>Total records</span>
        <strong>{entries.length}</strong>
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
    <section className="ops-panel editorial-panel">
    <div className="editorial-grid">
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
    </div>
    {kind === 'assets' && <div className="editorial-bulk-toolbar">
      <button className="editorial-select-button" type="button" disabled={bulkDeleting} onClick={() => {
        setSelectionMode((current) => {
          if (current) setSelectedIds([])
          return !current
        })
      }}>{selectionMode ? 'Cancel selection' : 'Select media'}</button>
      {selectionMode && <>
        <label className="editorial-select-all"><input type="checkbox" checked={allVisibleSelected} disabled={bulkDeleting || entries.length === 0} onChange={(event) => {
          setSelectedIds(event.target.checked ? entries.map((entry) => entry.id) : [])
        }} />Select all visible</label>
        <span>{selectedEntries.length} selected</span>
        <button className="editorial-media-card__delete" type="button" disabled={!selectedEntries.length || bulkDeleting} onClick={() => void handleBulkDelete()}>
          {bulkDeleting ? 'Deleting…' : `Delete selected (${selectedEntries.length})`}
        </button>
      </>}
    </div>}
    {entries.length && mediaEntries ? <div className="editorial-media-grid">{pagedEntries.map(entry => {
      const galleryAssets = kind === 'galleries'
        ? all.filter(item => item.kind === 'assets' && item.values.album === entry.id)
        : []
      const previewEntry = kind === 'assets' ? entry : galleryAssets.find(item => safeMediaUrl(item))
      return <article className="editorial-media-card" key={entry.id}>
        {kind === 'assets' && selectionMode && <label className="editorial-media-card__select"><input type="checkbox" checked={selectedIds.includes(entry.id)} disabled={bulkDeleting} onChange={(event) => {
          setSelectedIds((current) => event.target.checked ? [...new Set([...current, entry.id])] : current.filter((id) => id !== entry.id))
        }} /><span>Select</span></label>}
        <MediaPreview entry={previewEntry} label={kind === 'assets' ? entry.values.alt || entry.title : `${entry.title} gallery cover`} />
        <div className="editorial-media-card__body">
          <div><Status value={entry.publication} /><small>{kind === 'assets' ? mediaFileName(entry) : `${galleryAssets.length} ${galleryAssets.length === 1 ? 'asset' : 'assets'}`}</small></div>
          <h3><Link to={`${root}/${entry.id}`}>{entry.title}</Link></h3>
          <p>{kind === 'assets' ? entry.values.caption || 'No caption saved.' : entry.values.description || 'No description saved.'}</p>
          <div className="editorial-media-card__actions"><button className="editorial-media-card__edit" type="button" onClick={() => navigate(`${root}/${entry.id}/edit`)}>Edit details</button>
            {kind === 'assets' && <button className="editorial-media-card__delete" type="button" disabled={bulkDeleting} onClick={() => void onDelete(entry)}>Delete media</button>}
          </div>
        </div>
      </article>
    })}</div> : entries.length ? <div className="ops-table-wrap"><table className="ops-table">
      <thead><tr><th scope="col">Title</th><th scope="col">Publication</th><th scope="col">Actions</th></tr></thead>
      <tbody>{pagedEntries.map(entry => <tr key={entry.id}>
        <td data-label="Title"><Link to={`${root}/${entry.id}`}>{entry.title}</Link></td>
        <td data-label="Publication"><Status value={entry.publication} /></td>
        <td data-label="Actions">
          <div className="editorial-row-actions">
            <Link to={`${root}/${entry.id}/edit`} aria-label={`Edit ${entry.title}`}>Edit</Link>
            <button
              className="editorial-delete-button"
              type="button"
              aria-label={`Delete ${entry.title}`}
              disabled={deletingId === entry.id}
              onClick={() => void handleDelete(entry)}
            >
              {deletingId === entry.id ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </td>
      </tr>)}</tbody>
    </table></div> : (
      <OpsStatePanel
        variant="empty"
        title={all.filter(item => item.kind === kind).length === 0 ? `No ${sectionConfig(kind).label.toLowerCase()} yet` : 'No records match these filters'}
        message={all.filter(item => item.kind === kind).length === 0
          ? 'Create the first verified record when its information is ready.'
          : 'Adjust or clear the search and filters to see more records.'}
        onReset={all.filter(item => item.kind === kind).length === 0 ? undefined : resetFilters}
      />
    )}
    {entries.length > 0 && <ListPagination page={currentPage} pageSize={pageSize} total={entries.length} onPageChange={setPage} />}
    </section>
  </>
}

function EntryForm({ kind, entry, all, root, onSave }: {
  kind: Kind
  entry?: Entry
  all: Entry[]
  root: string
  onSave: (entry: Entry) => void
}) {
  const config = sectionConfig(kind)
  const automaticOrder = all
    .filter(item => item.kind === kind)
    .reduce((highest, item) => Math.max(highest, item.order), -1) + 1
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadedAssets, setUploadedAssets] = useState<Entry[]>([])
  const [albumSelection, setAlbumSelection] = useState(entry?.values.album ?? '')
  const [assetSelections, setAssetSelections] = useState<Record<string, string[]>>(() => Object.fromEntries(
    config.fields.filter(field => field.type === 'asset').map(field => {
      if (field.multiple && entry?.values.mediaIds) {
        try {
          const parsed = JSON.parse(entry.values.mediaIds) as unknown
          if (Array.isArray(parsed)) return [field.name, parsed.filter((id): id is string => typeof id === 'string').slice(0, 5)]
        } catch {
          // Older records use only the cover field.
        }
      }
      return [field.name, entry?.values[field.name] ? [entry.values[field.name]] : []]
    }),
  ))
  const [assetPositions, setAssetPositions] = useState<Record<string, string>>(() => Object.fromEntries(
    config.fields.filter(field => field.type === 'asset').map(field => {
      const positionField = positionFieldForMediaField(field.name)
      return [positionField, entry?.values[positionField] || '50% 50%']
    }),
  ))
  const { confirm: confirmAction, confirmDialog } = useAdminConfirm()
  const groups = settingsGroups[kind] ?? []
  const [activeSettingsGroup, setActiveSettingsGroup] = useState(config.singleton ? '' : 'details')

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
    for (const field of config.fields.filter(field => field.type === 'asset')) {
      const positionField = positionFieldForMediaField(field.name)
      values[positionField] = read(positionField) || '50% 50%'
      if (field.multiple) values.mediaIds = JSON.stringify(assetSelections[field.name] ?? [])
    }

    if (!title) problems.title = kind === 'mentors' ? 'Enter the leader name.' : 'Enter a title.'
    if (!Number.isSafeInteger(order) || order < 0) problems.order = 'Enter a non-negative whole number.'

    for (const field of config.fields) {
      const value = values[field.name]
      if (field.required && !value) problems[field.name] = `Enter ${field.label.toLowerCase()}.`
      if (value && field.type === 'url') {
        const url = URL.canParse(value) ? new URL(value) : null
        if (!url || !['http:', 'https:'].includes(url.protocol)) problems[field.name] = 'Enter an HTTP or HTTPS URL.'
      }
      if (value && field.type === 'link' && !value.startsWith('/') && !(URL.canParse(value) && ['http:', 'https:'].includes(new URL(value).protocol))) {
        problems[field.name] = 'Enter a website path beginning with / or an HTTP/HTTPS URL.'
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
    }

    if (kind === 'homepage') {
      for (const featuredKind of featuredKinds) {
        const id = read(featuredKind)
        if (id && !all.some(item => item.kind === featuredKind && item.id === id && item.publication === 'published')) {
          problems[featuredKind] = 'Choose a published record.'
        }
        values[featuredKind] = id
      }
      const registrationIds = [1, 2, 3].map((index) => read(`registrationOpportunity${index}`)).filter(Boolean)
      if (new Set(registrationIds).size !== registrationIds.length) {
        problems.registrationOpportunity1 = 'Choose each open registration only once.'
      }
      for (const index of [1, 2, 3]) {
        const field = `registrationOpportunity${index}`
        const id = read(field)
        if (id && !all.some(item => item.kind === 'opportunities' && item.id === id && item.publication === 'published')) {
          problems[field] = 'Choose a published opportunity.'
        }
        values[field] = id
      }
    }

    setErrors(problems)
    setFailed(false)
    const firstError = Object.keys(problems)[0]
    if (firstError) {
      const targetGroup = settingsGroupForField(kind, firstError)
      if (config.singleton && groups.some(group => group.id === targetGroup)) setActiveSettingsGroup(targetGroup)
      showToast({ title: 'Review required fields', message: problems[firstError], variant: 'error' })
      window.requestAnimationFrame(() => {
        const control = form.elements.namedItem(firstError)
        if (control instanceof HTMLElement) control.focus()
      })
      return
    }

    if (publication === 'archived' && entry?.publication !== 'archived') {
      const confirmed = await confirmAction({
        title: 'Archive this record?',
        lead: 'Archived records are removed from the published website.',
        body: 'This record cannot be republished after it is archived.',
        confirmLabel: 'Archive record',
      })

      if (!confirmed) return
    }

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
        values.contentHash = result.contentHash ?? ''
      }
      onSave(await editorialAdapter.save({ id: entry?.id ?? '', kind, title, publication, order, updatedAt: entry?.updatedAt ?? '', values }))
      if (config.singleton) setActiveSettingsGroup('')
      setUploadProgress(null)
      setSaving(false)
    } catch (error) {
      setFailed(true)
      setUploadProgress(null)
      setSaving(false)
      showToast({
        title: 'Changes were not saved',
        message: error instanceof Error ? error.message : 'The record could not be saved. Try again.',
        variant: 'error',
      })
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

  const activeGroup = groups.find(group => group.id === activeSettingsGroup)
  const settingsGroupLabel = (group: SettingsGroup) => {
    const leaderNumber = group.id.startsWith('leader') ? group.id.slice(-1) : ''
    return leaderNumber ? entry?.values[`leader${leaderNumber}Name`] || group.label : group.label
  }

  async function uploadPickerImage(input: AdminMediaUploadInput, onProgress: (percentage: number) => void): Promise<AdminMediaPickerAsset> {
    const upload = await uploadImageKitFile(input.file, onProgress)
    const saved = await editorialAdapter.save({
      id: '',
      kind: 'assets',
      title: input.title,
      publication: 'published',
      order: 0,
      updatedAt: '',
      values: {
        album: '', caption: '', credit: input.credit, alt: input.altText, usage: '',
        url: upload.url, fileId: upload.fileId, filePath: upload.filePath,
        contentHash: upload.contentHash ?? '',
        originalName: upload.name, mimeType: input.file.type || upload.fileType || 'image/jpeg',
        size: String(upload.size ?? input.file.size), width: upload.width ? String(upload.width) : '', height: upload.height ? String(upload.height) : '',
      },
    })
    setUploadedAssets(current => [...current.filter(asset => asset.id !== saved.id), saved])
    showToast({ title: 'Image uploaded', message: `${saved.title} was saved to Media Assets and selected.`, variant: 'success' })
    return { id: saved.id, title: saved.title, url: saved.values.url, updatedAt: saved.updatedAt }
  }

  const formContent = <>
    <SettingsEditorShell singleton={Boolean(config.singleton)} title={config.label} activeLabel={activeGroup ? settingsGroupLabel(activeGroup) : undefined} onClose={() => setActiveSettingsGroup('')} onSubmit={submit}>
    {Object.keys(errors).length > 0 && <p role="alert" className="editorial-error">Correct the highlighted fields.</p>}
    {failed && <p role="alert" className="editorial-error">The record could not be saved. Try again.</p>}
    {config.singleton && activeGroup && <>
      <section className="homepage-editor-guide" aria-live="polite">
        <span>{kind === 'homepage' ? 'Homepage section' : 'Settings section'}</span>
        <h3>{settingsGroupLabel(activeGroup)}</h3>
        <p>{activeGroup.description}</p>
      </section>
    </>}
    <fieldset disabled={saving} className="editorial-grid editorial-fields">
      <legend>{activeGroup ? settingsGroupLabel(activeGroup) : 'Details'}</legend>
      {!config.singleton && <>
        <div><label>{kind === 'assets' ? 'Saved display name' : kind === 'mentors' ? 'Leader name' : 'Title'}<input {...props('title', true)} defaultValue={entry?.title} /></label>{issue('title')}</div>
        {entry
          ? <div><label>Display order<input {...props('order')} type="number" min="0" defaultValue={entry.order} /></label>{issue('order')}</div>
          : <input type="hidden" name="order" value={automaticOrder} />}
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
        const hiddenFromSettingsGroup = config.singleton && settingsGroupForField(kind, field.name) !== activeSettingsGroup
        if (field.type === 'album') {
          return <div key={field.name} className="editorial-wide" hidden={hiddenFromSettingsGroup}>
            <GalleryAlbumPicker all={all} value={albumSelection} onChange={setAlbumSelection} />
            {issue(field.name)}
          </div>
        }
        if (field.type === 'asset') {
          const mediaAssets = [...all, ...uploadedAssets]
            .filter(item => item.kind === 'assets' && item.publication === 'published' && item.values.mimeType.startsWith('image/'))
            .map(item => ({ id: item.id, title: item.title, url: item.values.url, updatedAt: item.updatedAt }))
          const selectedIds = assetSelections[field.name] ?? []
          const positionField = positionFieldForMediaField(field.name)
          return <div key={field.name} className={field.name === 'popupImageMediaId' ? 'editorial-wide editorial-popup-image' : 'editorial-wide'} hidden={hiddenFromSettingsGroup}>
            <AdminMediaPicker
              assets={mediaAssets}
              label={field.label}
              name={field.name}
              selectedIds={selectedIds}
              onSelectionChange={ids => setAssetSelections(current => ({ ...current, [field.name]: ids.slice(0, field.multiple ? 5 : 1) }))}
              multiple={field.multiple}
              maxSelections={field.multiple ? 5 : undefined}
              positionName={positionField}
              positionValue={assetPositions[positionField] ?? '50% 50%'}
              onPositionChange={value => setAssetPositions(current => ({ ...current, [positionField]: value }))}
              onUpload={uploadPickerImage}
            />
            {issue(field.name)}
          </div>
        }
        return <div key={field.name} className={field.type === 'textarea' ? 'editorial-wide' : undefined} hidden={hiddenFromSettingsGroup}>
          <label>{field.label}
            {options ? <select {...inputProps}>
              <option value="">Select</option>
              {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select> : field.type === 'textarea' ? <textarea {...inputProps} />
              : <input {...inputProps} type={field.type === 'link' ? 'text' : field.type ?? 'text'} />}
          </label>
          {issue(field.name)}
        </div>
      })}
      {kind === 'homepage' && featuredKinds.map(featuredKind => {
        const choices = all.filter(item => item.kind === featuredKind && item.publication === 'published')
        const saved = entry?.values[featuredKind]
        return <div key={featuredKind} hidden={activeSettingsGroup !== 'selections'}>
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
      {kind === 'homepage' && [1, 2, 3].map(index => {
        const field = `registrationOpportunity${index}`
        const choices = all.filter(item => item.kind === 'opportunities' && item.publication === 'published')
        const saved = entry?.values[field] ?? ''
        return <div key={field} hidden={activeSettingsGroup !== 'registrations'}>
          <label>Homepage card {index}
            <select {...props(field)} defaultValue={choices.some(item => item.id === saved) ? saved : ''}>
              <option value="">Automatic — nearest deadline</option>
              {choices.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          {issue(field)}
        </div>
      })}
    </fieldset>
    {kind === 'assets' && <>
      <p>Select an image and complete its display details before saving.</p>
      {uploadProgress !== null && <p role="status">Uploading media: {uploadProgress}%</p>}
    </>}
    <div className="editorial-actions">
      <button type="submit" disabled={saving} className="ops-button ops-button--primary">
        {saving ? (uploadProgress !== null ? `Uploading ${uploadProgress}%…` : 'Saving…') : 'Save changes'}
      </button>
      {!config.singleton && <Link to={entry ? `${root}/${entry.id}` : root}>Cancel</Link>}
    </div>
    {confirmDialog}
    </SettingsEditorShell>
  </>

  if (config.singleton) {
    return <>
      <nav className="homepage-editor-tabs" aria-label={`${config.label} editing sections`}>
        {groups.map(group => <button
          key={group.id}
          type="button"
          aria-current={activeSettingsGroup === group.id ? 'page' : undefined}
          onClick={() => setActiveSettingsGroup(group.id)}
        >
          <span>{settingsGroupLabel(group)}</span>
          <small>{group.description}</small>
        </button>)}
      </nav>
      {formContent}
    </>
  }

  return <form className="ops-panel editorial-panel" onSubmit={submit} noValidate>{formContent}</form>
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
          : field.type === 'asset'
            ? all.find(item => item.kind === 'assets' && item.id === value)?.title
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

function EditorialRecordModal({ kind, all, root, mode, onSave, onDelete, onBulkDelete, search, setSearch, status, setStatus, album, setAlbum, sort, setSort, page, setPage, resetFilters }: {
  kind: Kind
  all: Entry[]
  root: string
  mode: 'create' | 'view' | 'edit'
  onSave: (entry: Entry) => void
  onDelete: (entry: Entry) => Promise<void>
  onBulkDelete: (entries: Entry[]) => Promise<string[]>
  search: string
  setSearch: (value: string) => void
  status: string
  setStatus: (value: string) => void
  album: string
  setAlbum: (value: string) => void
  sort: string
  setSort: (value: string) => void
  page: number
  setPage: (value: number) => void
  resetFilters: () => void
}) {
  const navigate = useNavigate()
  const { id } = useParams()
  const entry = id ? all.find(item => item.id === id && item.kind === kind) : undefined
  const recordLabel = kind === 'assets'
    ? 'media asset'
    : kind === 'galleries'
      ? 'gallery album'
      : sectionConfig(kind).label.replace(/s$/i, '').toLowerCase()
  const title = mode === 'create' ? `Add ${recordLabel}`
    : mode === 'edit' ? `Edit ${recordLabel}` : `${recordLabel[0].toUpperCase()}${recordLabel.slice(1)} details`

  return <>
    <EntryList kind={kind} all={all} root={root} onDelete={onDelete} onBulkDelete={onBulkDelete} search={search} setSearch={setSearch} status={status} setStatus={setStatus} album={album} setAlbum={setAlbum} sort={sort} setSort={setSort} page={page} setPage={setPage} resetFilters={resetFilters} />
    <ModalDialog open onClose={() => void navigate(root)} eyebrow={sectionConfig(kind).label} title={title} titleId="editorial-record-modal-title" size="wide">
      <div className={`editorial editorial-record-modal editorial-record-modal--${kind}`}>
        {mode === 'create' ? <EntryForm kind={kind} all={all} root={root} onSave={onSave} />
          : mode === 'edit' ? <EntryForm key={entry?.id} kind={kind} entry={entry} all={all} root={root} onSave={onSave} />
            : <EntryDetail kind={kind} all={all} root={root} onSave={onSave} />}
      </div>
    </ModalDialog>
  </>
}

function Category({ kind, base }: { kind: Kind; base: string }) {
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const navigate = useNavigate()
  const config = sectionConfig(kind)
  const root = `${base}/${slugForKind(kind)}`
  const { confirm: confirmAction, confirmDialog } = useAdminConfirm()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [album, setAlbum] = useState('')
  const [sort, setSort] = useState('order')
  const [page, setPage] = useState(1)

  function resetFilters() {
    setSearch('')
    setStatus('')
    setAlbum('')
    setSort('order')
    setPage(1)
  }

  useEffect(() => {
    let active = true
    const mediaLinkedKinds: Kind[] = ['news', 'projects', 'officers', 'mentors']
    const dependencies: DependencyKind[] = kind === 'homepage'
      ? ['homepage', ...featuredKinds, 'assets', 'opportunities']
      : kind === 'assets' || kind === 'galleries' ? ['assets', 'galleries'] : [kind]
    if (mediaLinkedKinds.includes(kind) || kind === 'website') dependencies.push('assets')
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
    showToast({ title: 'Changes saved', message: `${config.label} is up to date.`, variant: 'success' })
    if (!config.singleton) void navigate(root, { replace: true })
  }

  async function onDelete(entry: Entry) {
    if (kind === 'assets') {
      const confirmed = await confirmAction({
        title: 'Delete media permanently?',
        lead: `“${entry.title}” will be removed from Media Assets.`,
        body: 'Deletion is allowed only when the image is not used anywhere on the website.',
        confirmLabel: 'Delete media',
      })

      if (!confirmed) return

      try {
        await editorialAdapter.deleteMedia(entry.id)
        setLoad(previous => previous.status === 'ready'
          ? { status: 'ready', entries: previous.entries.filter(item => item.id !== entry.id) }
          : previous)
        showToast({ title: 'Media deleted', message: `${entry.title} was removed.`, variant: 'success' })
      } catch (error) {
        showToast({ title: 'Media was not deleted', message: error instanceof Error ? error.message : 'The media could not be deleted.', variant: 'error' })
      }
      return
    }

    if (!deletableKinds.includes(kind)) return

    const confirmed = await confirmAction({
      title: `Delete “${entry.title}”?`,
      lead: 'This action cannot be undone.',
      body: `The ${recordSingular(kind)} will be removed from the website.`,
      confirmLabel: 'Delete record',
    })

    if (!confirmed) return

    try {
      await editorialAdapter.deleteContent(kind, entry.id)
      setLoad(previous => previous.status === 'ready'
        ? { status: 'ready', entries: previous.entries.filter(item => item.id !== entry.id) }
        : previous)
      showToast({ title: 'Record deleted', message: `${entry.title} was deleted successfully.`, variant: 'success' })
    } catch (error) {
      showToast({
        title: 'Could not delete record',
        message: error instanceof Error ? error.message : `Could not delete ${entry.title}. Please try again.`,
        variant: 'error',
      })
    }
  }

  async function onBulkDelete(entries: Entry[]): Promise<string[]> {
    if (kind !== 'assets') return []

    const confirmed = await confirmAction({
      title: `Delete ${entries.length} selected media ${entries.length === 1 ? 'file' : 'files'}?`,
      lead: 'The selected files will be removed from Media Assets.',
      body: 'Images currently used by website content will be kept.',
      confirmLabel: 'Delete files',
    })

    if (!confirmed) return []

    const deletedIds: string[] = []
    const failures: string[] = []
    for (const entry of entries) {
      try {
        await editorialAdapter.deleteMedia(entry.id)
        deletedIds.push(entry.id)
      } catch {
        failures.push(entry.title)
      }
    }
    setLoad(previous => previous.status === 'ready'
      ? { status: 'ready', entries: previous.entries.filter(item => !deletedIds.includes(item.id)) }
      : previous)
    showToast({
      title: failures.length ? 'Bulk deletion partially completed' : 'Media deleted',
      message: failures.length
        ? `${deletedIds.length} deleted and ${failures.length} kept.`
        : `${deletedIds.length} media file(s) were removed.`,
      variant: failures.length ? 'warning' : 'success',
    })
    return deletedIds
  }

  return <>
    <header className="editorial-header">
      <div><h1>{config.label}</h1><p>Manage current DYO records.</p></div>
      {!config.singleton && load.status === 'ready' && <Link className="ops-button ops-button--primary" to={`${root}/new`}>Add record</Link>}
    </header>
    {load.status === 'loading' && <AdminPageSkeleton variant={kind === 'assets' || kind === 'galleries' ? 'media' : 'list'} />}
    {load.status === 'error' && <p role="alert">Couldn’t load records. <button type="button" onClick={() => {
      setLoad({ status: 'loading' })
      setAttempt(value => value + 1)
    }}>Retry</button></p>}
    {load.status === 'ready' && (config.singleton
      ? <EntryForm kind={kind} entry={load.entries.find(entry => entry.kind === kind)} all={load.entries} root={root} onSave={onSave} />
      : <Routes>
        <Route index element={<EntryList kind={kind} all={load.entries} root={root} onDelete={onDelete} onBulkDelete={onBulkDelete} search={search} setSearch={setSearch} status={status} setStatus={setStatus} album={album} setAlbum={setAlbum} sort={sort} setSort={setSort} page={page} setPage={setPage} resetFilters={resetFilters} />} />
        <Route path="new" element={<EditorialRecordModal kind={kind} all={load.entries} root={root} mode="create" onSave={onSave} onDelete={onDelete} onBulkDelete={onBulkDelete} search={search} setSearch={setSearch} status={status} setStatus={setStatus} album={album} setAlbum={setAlbum} sort={sort} setSort={setSort} page={page} setPage={setPage} resetFilters={resetFilters} />} />
        <Route path=":id" element={<EditorialRecordModal kind={kind} all={load.entries} root={root} mode="view" onSave={onSave} onDelete={onDelete} onBulkDelete={onBulkDelete} search={search} setSearch={setSearch} status={status} setStatus={setStatus} album={album} setAlbum={setAlbum} sort={sort} setSort={setSort} page={page} setPage={setPage} resetFilters={resetFilters} />} />
        <Route path=":id/edit" element={<EditorialRecordModal kind={kind} all={load.entries} root={root} mode="edit" onSave={onSave} onDelete={onDelete} onBulkDelete={onBulkDelete} search={search} setSearch={setSearch} status={status} setStatus={setStatus} album={album} setAlbum={setAlbum} sort={sort} setSort={setSort} page={page} setPage={setPage} resetFilters={resetFilters} />} />
        <Route path="*" element={<Navigate to={root} replace />} />
      </Routes>)}
    {confirmDialog}
  </>
}

export default function EditorialPage({ section, base }: { section: EditorialSection; base: string }) {
  const { admin } = useAdminAuth()
  const canEditSettings = !admin || admin.accessRole === 'administrator' || admin.permissions.includes('settings')
  const canManageStaff = !admin || admin.accessRole === 'administrator' || admin.permissions.includes('staff')
  const kinds = tabs[section]
  const settingsKinds: SettingsArea[] = section === 'settings'
    ? [
      ...(canEditSettings ? ['homepage', 'office', 'website', 'security'] as SettingsArea[] : []),
      ...(canManageStaff ? ['staff'] as SettingsArea[] : []),
    ]
    : []
  const routes = <Routes>
    {section === 'settings' && <Route index element={<section className="settings-landing" aria-labelledby="settings-landing-title">
      <div><span>Choose an area</span><h2 id="settings-landing-title">What would you like to update?</h2><p>Each editor opens separately, so you only see the settings relevant to the task.</p></div>
      <div className="settings-landing__grid">{settingsKinds.map(kind => {
        const navigation = settingsNavigation[kind]
        const Icon = navigation.icon
        return <Link key={kind} to={`${base}/${kind}`}><span><Icon size={22} aria-hidden="true" /></span><strong>{settingsAreaLabel(kind)}</strong><small>{navigation.description}</small></Link>
      })}</div>
    </section>} />}
    {section === 'settings' && canManageStaff && <Route path="staff" element={<AdminStaffPage />} />}
    {section === 'content' && <Route path="mentors/*" element={<Navigate to={`${base}/leaders`} replace />} />}
    {(section === 'settings' && !canEditSettings ? [] : kinds).map(kind => <Route key={kind} path={`${slugForKind(kind)}/*`} element={<Category key={kind} kind={kind} base={base} />} />)}
    <Route path="*" element={<Navigate to={section === 'settings' ? base : `${base}/${slugForKind(kinds[0])}`} replace />} />
  </Routes>

  if (section === 'settings') {
    return <main className="ops-main ops-section-page editorial editorial--settings">
      <header className="settings-workspace-heading">
        <div><span>Website administration</span><h1>Site settings</h1></div>
        <p>Choose one area to edit. Each setting is saved independently.</p>
      </header>
      <div className="settings-workspace">
        <nav className="settings-side-nav" aria-label="Site setting areas">
          {settingsKinds.map(kind => {
            const navigation = settingsNavigation[kind]
            const Icon = navigation.icon
            return <NavLink key={kind} to={`${base}/${kind}`}>
              <span className="settings-side-nav__icon"><Icon size={19} aria-hidden="true" /></span>
              <span><strong>{settingsAreaLabel(kind)}</strong><small>{navigation.description}</small></span>
            </NavLink>
          })}
        </nav>
        <div className="settings-workspace__content">{routes}</div>
      </div>
    </main>
  }

  return <main className="ops-main ops-section-page editorial">
    <nav className="editorial-nav" aria-label={`${section} sections`}>
      {kinds.map(kind => <NavLink key={kind} to={`${base}/${slugForKind(kind)}`}>{sectionConfig(kind).label}</NavLink>)}
    </nav>
    {routes}
  </main>
}
