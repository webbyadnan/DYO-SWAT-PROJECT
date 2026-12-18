import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Images, Search, Upload, X } from 'lucide-react'
import './AdminMediaPicker.css'

export interface AdminMediaPickerAsset {
  id: string
  title: string
  url: string
  updatedAt?: string
}

export interface AdminMediaUploadInput {
  file: File
  title: string
  altText: string
  credit: string
}

interface AdminMediaPickerProps {
  assets: AdminMediaPickerAsset[]
  label: string
  name: string
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
  multiple?: boolean
  maxSelections?: number
  recentLimit?: number
  showRecent?: boolean
  positionName?: string
  positionValue?: string
  onPositionChange?: (value: string) => void
  onUpload?: (input: AdminMediaUploadInput, onProgress: (percentage: number) => void) => Promise<AdminMediaPickerAsset>
  required?: boolean
}

const MEDIA_PAGE_SIZE = 6

function parsePosition(value = '50% 50%'): [number, number] {
  const values = value.match(/\d+/g)?.map(Number) ?? []
  return [Math.min(100, Math.max(0, values[0] ?? 50)), Math.min(100, Math.max(0, values[1] ?? 50))]
}

function newestFirst(first: AdminMediaPickerAsset, second: AdminMediaPickerAsset): number {
  const firstTime = first.updatedAt ? Date.parse(first.updatedAt) : 0
  const secondTime = second.updatedAt ? Date.parse(second.updatedAt) : 0
  return secondTime - firstTime || first.title.localeCompare(second.title)
}

export default function AdminMediaPicker({
  assets,
  label,
  name,
  selectedIds,
  onSelectionChange,
  multiple = false,
  maxSelections,
  recentLimit = 6,
  showRecent = true,
  positionName,
  positionValue = '50% 50%',
  onPositionChange,
  onUpload,
  required = false,
}: AdminMediaPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [showUpload, setShowUpload] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState('')
  const [uploadDone, setUploadDone] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadAlt, setUploadAlt] = useState('')
  const [uploadCredit, setUploadCredit] = useState('')
  const uploadFileRef = useRef<HTMLInputElement>(null)
  const sorted = useMemo(() => [...assets].sort(newestFirst), [assets])
  const recent = sorted.slice(0, recentLimit)
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = normalizedQuery
    ? sorted.filter(asset => asset.title.toLowerCase().includes(normalizedQuery))
    : sorted
  const pageCount = Math.max(1, Math.ceil(filtered.length / MEDIA_PAGE_SIZE))
  const visible = filtered.slice(page * MEDIA_PAGE_SIZE, (page + 1) * MEDIA_PAGE_SIZE)
  const selected = selectedIds.map(id => assets.find(asset => asset.id === id)).filter((asset): asset is AdminMediaPickerAsset => Boolean(asset))
  const [positionX, positionY] = parsePosition(positionValue)
  const changePosition = (x: number, y: number) => onPositionChange?.(`${x}% ${y}%`)

  async function upload() {
    if (!onUpload || uploading) return
    if (!uploadFile?.size || !uploadTitle.trim()) {
      setUploadError('Choose an image and enter its saved name.')
      setUploadDone(false)
      return
    }
    setUploading(true)
    setUploadError('')
    setUploadDone(false)
    setUploadProgress(0)
    try {
      const asset = await onUpload({
        file: uploadFile,
        title: uploadTitle.trim(),
        altText: uploadAlt.trim(),
        credit: uploadCredit.trim(),
      }, setUploadProgress)
      const nextSelection = multiple
        ? [...selectedIds.filter(id => id !== asset.id), asset.id].slice(0, maxSelections ?? Number.MAX_SAFE_INTEGER)
        : [asset.id]
      onSelectionChange(nextSelection)
      setUploadProgress(100)
      setUploadDone(true)
      setUploadFile(null)
      setUploadTitle('')
      setUploadAlt('')
      setUploadCredit('')
      if (uploadFileRef.current) uploadFileRef.current.value = ''
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'The image could not be uploaded.')
      setUploadProgress(null)
    } finally {
      setUploading(false)
    }
  }

  function closeUpload() {
    if (uploading) return
    setShowUpload(false)
    setUploadError('')
    setUploadDone(false)
    setUploadProgress(null)
  }

  function toggleUpload() {
    if (showUpload) {
      closeUpload()
      return
    }
    setUploadError('')
    setUploadDone(false)
    setUploadProgress(null)
    setShowUpload(true)
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    setPage(0)
  }, [query, open])

  useEffect(() => {
    setPage(current => Math.min(current, pageCount - 1))
  }, [pageCount])

  function toggle(id: string) {
    if (!multiple) {
      onSelectionChange(selectedIds.includes(id) ? [] : [id])
      return
    }
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter(selectedId => selectedId !== id))
      return
    }
    if (maxSelections && selectedIds.length >= maxSelections) return
    onSelectionChange([...selectedIds, id])
  }

  function moveSelected(index: number, direction: -1 | 1) {
    const destination = index + direction
    if (destination < 0 || destination >= selectedIds.length) return
    const next = [...selectedIds]
    ;[next[index], next[destination]] = [next[destination], next[index]]
    onSelectionChange(next)
  }

  return <section className="admin-media-picker" aria-label={label}>
    <input type="hidden" name={name} value={selectedIds[0] ?? ''} />
    {positionName ? <input type="hidden" name={positionName} value={positionValue} /> : null}
    {multiple && selectedIds.slice(1).map(id => <input key={id} type="hidden" name={name} value={id} />)}

    <div className="admin-media-picker__heading">
      <div><strong>{label}{required ? <span className="admin-media-picker__required" aria-hidden="true"> *</span> : null}</strong><small>{multiple ? 'Select one or more published images.' : 'Select one published image.'}</small></div>
      <div><button type="button" onClick={() => setOpen(true)}><Images size={16} />Browse all media</button>{onUpload ? <button type="button" onClick={toggleUpload}><Upload size={16} />{showUpload ? 'Close upload' : 'Upload new'}</button> : null}</div>
    </div>

    {showUpload && onUpload ? <div className="admin-media-picker__upload">
      <label>Image file<input ref={uploadFileRef} type="file" accept="image/*" onChange={event => setUploadFile(event.target.files?.[0] ?? null)} /></label>
      <label>Saved image name<input value={uploadTitle} onChange={event => setUploadTitle(event.target.value)} /></label>
      <label>Alt text <small>Optional</small><input value={uploadAlt} onChange={event => setUploadAlt(event.target.value)} /></label>
      <label>Credit <small>Optional</small><input value={uploadCredit} onChange={event => setUploadCredit(event.target.value)} /></label>
      {uploadProgress !== null ? <div className="admin-media-picker__progress" role="status" aria-live="polite">
        <span><strong>{uploadDone ? 'Upload complete' : 'Uploading image'}</strong><b>{uploadProgress}%</b></span>
        <progress max="100" value={uploadProgress}>{uploadProgress}%</progress>
      </div> : null}
      {uploadDone ? <p className="admin-media-picker__upload-success" role="status">Done — the image is saved in Media Assets and selected below.</p> : null}
      {uploadError ? <p className="admin-media-picker__upload-error" role="alert">Error — {uploadError}</p> : null}
      <div><button type="button" onClick={closeUpload} disabled={uploading}>{uploadDone ? 'Close upload' : 'Cancel'}</button><button type="button" onClick={() => void upload()} disabled={uploading}>{uploading ? 'Uploading…' : 'Upload and select image'}</button></div>
    </div> : null}

    {selected.length ? <div className="admin-media-picker__selected" aria-label="Selected media">
      {selected.map((asset, index) => <article key={asset.id}>
        <img src={asset.url} alt="" loading="lazy" style={{ objectPosition: positionValue }} />
        <span><strong>{asset.title}</strong><small>{multiple ? index === 0 ? 'Cover image' : `Gallery image ${index + 1}` : 'Selected'}</small></span>
        {multiple ? <span className="admin-media-picker__order">
          <button type="button" disabled={index === 0} aria-label={`Move ${asset.title} earlier`} onClick={() => moveSelected(index, -1)}><ArrowLeft size={15} /></button>
          <button type="button" disabled={index === selected.length - 1} aria-label={`Move ${asset.title} later`} onClick={() => moveSelected(index, 1)}><ArrowRight size={15} /></button>
        </span> : null}
        <button type="button" aria-label={`Remove ${asset.title}`} onClick={() => onSelectionChange(selectedIds.filter(id => id !== asset.id))}><X size={16} /></button>
      </article>)}
    </div> : <div className="admin-media-picker__empty"><Images size={20} /><span>No image selected</span></div>}

    {selected.length && positionName && onPositionChange ? <div className="admin-media-picker__position">
      <div className="admin-media-picker__position-preview">
        <img src={selected[0].url} alt={`Crop preview for ${selected[0].title}`} style={{ objectPosition: positionValue }} />
        <i className="admin-media-picker__focus" aria-hidden="true" style={{ left: `${positionX}%`, top: `${positionY}%` }} />
        <span>Live website preview</span>
      </div>
      <div className="admin-media-picker__position-controls">
        <div><strong>Adjust visible image area</strong><small>Move the focus until faces and important details remain inside the preview.</small></div>
        <label>Horizontal <span>{positionX}%</span><input type="range" min="0" max="100" value={positionX} onChange={event => changePosition(Number(event.target.value), positionY)} /></label>
        <label>Vertical <span>{positionY}%</span><input type="range" min="0" max="100" value={positionY} onChange={event => changePosition(positionX, Number(event.target.value))} /></label>
        <button className="admin-media-picker__position-reset" type="button" onClick={() => changePosition(50, 50)}>Center image</button>
      </div>
    </div> : null}

    {showRecent ? (recent.length ? <div className="admin-media-picker__recent">
      <span>Newest media</span>
      <div>{recent.map(asset => <button key={asset.id} type="button" data-selected={selectedIds.includes(asset.id) || undefined} aria-pressed={selectedIds.includes(asset.id)} onClick={() => toggle(asset.id)}>
        <img src={asset.url} alt="" loading="lazy" /><span>{asset.title}</span>{selectedIds.includes(asset.id) ? <Check aria-hidden="true" /> : null}
      </button>)}</div>
    </div> : <div className="admin-media-picker__empty"><Images size={20} /><span>No published images are available.</span></div>) : null}

    <dialog ref={dialogRef} className="admin-media-library" aria-label={`Choose ${label.toLowerCase()}`} onCancel={(event) => { event.preventDefault(); setOpen(false) }} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="admin-media-library__panel">
        <header><div><span>Media Library</span><h2>Choose {label.toUpperCase()}</h2><p>{multiple ? 'Select every image you need, then confirm.' : 'Select an image, then confirm.'}</p></div><button type="button" aria-label="Close media library" onClick={() => setOpen(false)}><X size={20} /></button></header>
        <label className="admin-media-library__search"><Search size={17} /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search image name" autoFocus /></label>
        <div className="admin-media-library__grid">
          {visible.map(asset => <button key={asset.id} type="button" data-selected={selectedIds.includes(asset.id) || undefined} aria-pressed={selectedIds.includes(asset.id)} onClick={() => toggle(asset.id)}>
            <span><img src={asset.url} alt="" loading="lazy" />{selectedIds.includes(asset.id) ? <Check aria-hidden="true" /> : null}</span><strong>{asset.title}</strong>
          </button>)}
          {!filtered.length ? <div className="admin-media-library__empty"><Images size={28} /><strong>No matching images</strong><span>Try another image name.</span></div> : null}
        </div>
        <footer><span>{filtered.length ? `Page ${page + 1} of ${pageCount} · ${filtered.length} images` : 'No images'}</span><div className="admin-media-library__pagination"><button type="button" disabled={page === 0} onClick={() => setPage(current => current - 1)}>Previous</button><button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage(current => current + 1)}>Next</button></div><button className="ops-button ops-button--secondary" type="button" disabled={!selectedIds.length} onClick={() => onSelectionChange([])}>Clear selection</button><button className="ops-button ops-button--primary" type="button" onClick={() => setOpen(false)}>Use selected media</button></footer>
      </div>
    </dialog>
  </section>
}
