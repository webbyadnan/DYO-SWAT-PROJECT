import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Images, Search, X } from 'lucide-react'
import './AdminMediaPicker.css'

export interface AdminMediaPickerAsset {
  id: string
  title: string
  url: string
  updatedAt?: string
}

interface AdminMediaPickerProps {
  assets: AdminMediaPickerAsset[]
  label: string
  name: string
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
  multiple?: boolean
  recentLimit?: number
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
  recentLimit = 6,
}: AdminMediaPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const sorted = useMemo(() => [...assets].sort(newestFirst), [assets])
  const recent = sorted.slice(0, recentLimit)
  const normalizedQuery = query.trim().toLowerCase()
  const filtered = normalizedQuery
    ? sorted.filter(asset => asset.title.toLowerCase().includes(normalizedQuery))
    : sorted
  const selected = selectedIds.map(id => assets.find(asset => asset.id === id)).filter((asset): asset is AdminMediaPickerAsset => Boolean(asset))

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function toggle(id: string) {
    if (!multiple) {
      onSelectionChange(selectedIds.includes(id) ? [] : [id])
      return
    }
    onSelectionChange(selectedIds.includes(id)
      ? selectedIds.filter(selectedId => selectedId !== id)
      : [...selectedIds, id])
  }

  return <section className="admin-media-picker" aria-label={label}>
    <input type="hidden" name={name} value={selectedIds[0] ?? ''} />
    {multiple && selectedIds.slice(1).map(id => <input key={id} type="hidden" name={name} value={id} />)}

    <div className="admin-media-picker__heading">
      <div><strong>{label}</strong><small>{multiple ? 'Select one or more published images.' : 'Select one published image.'}</small></div>
      <button type="button" onClick={() => setOpen(true)}><Images size={16} />Browse all media</button>
    </div>

    {selected.length ? <div className="admin-media-picker__selected" aria-label="Selected media">
      {selected.map(asset => <article key={asset.id}>
        <img src={asset.url} alt="" loading="lazy" />
        <span><strong>{asset.title}</strong><small>Selected</small></span>
        <button type="button" aria-label={`Remove ${asset.title}`} onClick={() => onSelectionChange(selectedIds.filter(id => id !== asset.id))}><X size={16} /></button>
      </article>)}
    </div> : <div className="admin-media-picker__empty"><Images size={20} /><span>No image selected</span></div>}

    {recent.length ? <div className="admin-media-picker__recent">
      <span>Newest media</span>
      <div>{recent.map(asset => <button key={asset.id} type="button" data-selected={selectedIds.includes(asset.id) || undefined} aria-pressed={selectedIds.includes(asset.id)} onClick={() => toggle(asset.id)}>
        <img src={asset.url} alt="" loading="lazy" /><span>{asset.title}</span>{selectedIds.includes(asset.id) ? <Check aria-hidden="true" /> : null}
      </button>)}</div>
    </div> : <div className="admin-media-picker__empty"><Images size={20} /><span>No published images are available.</span></div>}

    <dialog ref={dialogRef} className="admin-media-library" aria-label={`Choose ${label.toLowerCase()}`} onCancel={(event) => { event.preventDefault(); setOpen(false) }} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="admin-media-library__panel">
        <header><div><span>Media Library</span><h2>Choose {label.toLowerCase()}</h2><p>{multiple ? 'Select every image you need, then confirm.' : 'Select an image, then confirm.'}</p></div><button type="button" aria-label="Close media library" onClick={() => setOpen(false)}><X size={20} /></button></header>
        <label className="admin-media-library__search"><Search size={17} /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search image name" autoFocus /></label>
        <div className="admin-media-library__grid">
          {filtered.map(asset => <button key={asset.id} type="button" data-selected={selectedIds.includes(asset.id) || undefined} aria-pressed={selectedIds.includes(asset.id)} onClick={() => toggle(asset.id)}>
            <span><img src={asset.url} alt="" loading="lazy" />{selectedIds.includes(asset.id) ? <Check aria-hidden="true" /> : null}</span><strong>{asset.title}</strong>
          </button>)}
          {!filtered.length ? <div className="admin-media-library__empty"><Images size={28} /><strong>No matching images</strong><span>Try another image name.</span></div> : null}
        </div>
        <footer><span>{selectedIds.length ? `${selectedIds.length} selected` : 'Nothing selected'}</span><button className="ops-button ops-button--secondary" type="button" disabled={!selectedIds.length} onClick={() => onSelectionChange([])}>Clear selection</button><button className="ops-button ops-button--primary" type="button" onClick={() => setOpen(false)}>Use selected media</button></footer>
      </div>
    </dialog>
  </section>
}
