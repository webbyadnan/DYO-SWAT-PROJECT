import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import AdminMediaPicker, {
  type AdminMediaPickerAsset,
  type AdminMediaUploadInput,
} from '../components/AdminMediaPicker'
import { listAdminContent, saveAdminContent, uploadImageKitFile } from '../contentApi'
import {
  DEFAULT_YNDSEDP_CONTENT,
  type YndsedpProgramContent,
} from '../../../shared/yndsedp'
import type { AdminContentRecord } from '../../../shared/adminContentApi'

interface YndsedpCardImagePickerProps {
  value: YndsedpProgramContent
  onChange: Dispatch<SetStateAction<YndsedpProgramContent>>
}

interface YndsedpCardImageAsset extends AdminMediaPickerAsset {
  altText?: string
}

function toPickerAsset(record: AdminContentRecord): YndsedpCardImageAsset | null {
  if (record.kind !== 'assets') return null
  const url = record.values.url?.trim()
  const mimeType = record.values.mimeType
  if (!url || (mimeType && !mimeType.startsWith('image/'))) return null
  return {
    id: record.id,
    title: record.title,
    url,
    updatedAt: record.updatedAt,
    altText: record.values.alt || record.title,
  }
}

/** Media Library control for the image used by the dedicated YNDSEDP cards.
 *  It keeps the selected URL and alt text inside the program content payload,
 *  so public cards need no separate asset lookup. */
export default function YndsedpCardImagePicker({ value, onChange }: YndsedpCardImagePickerProps) {
  const [assets, setAssets] = useState<YndsedpCardImageAsset[]>([])
  const assetsRef = useRef<YndsedpCardImageAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    listAdminContent('assets')
      .then((records) => {
        if (!active) return
        const nextAssets = records
          .map(toPickerAsset)
          .filter((asset): asset is YndsedpCardImageAsset => Boolean(asset))
        assetsRef.current = nextAssets
        setAssets(nextAssets)
        setError(null)
      })
      .catch(() => {
        if (active) setError('The Media Library could not be loaded. Try again after saving.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function uploadPickerImage(
    input: AdminMediaUploadInput,
    onProgress: (percentage: number) => void,
  ): Promise<AdminMediaPickerAsset> {
    const upload = await uploadImageKitFile(input.file, onProgress)
    const saved = await saveAdminContent({
      id: '',
      kind: 'assets',
      title: input.title,
      publication: 'published',
      order: 0,
      values: {
        album: '',
        caption: '',
        credit: input.credit,
        alt: input.altText,
        usage: 'YNDSEDP program card',
        url: upload.url,
        fileId: upload.fileId,
        filePath: upload.filePath,
        contentHash: upload.contentHash ?? '',
        originalName: upload.name,
        mimeType: input.file.type || upload.fileType || 'image/jpeg',
        size: String(upload.size ?? input.file.size),
        width: upload.width ? String(upload.width) : '',
        height: upload.height ? String(upload.height) : '',
      },
    })
    const asset = toPickerAsset(saved)
    if (!asset) throw new Error('The image was uploaded but could not be selected.')
    const nextAssets = [asset, ...assetsRef.current.filter((item) => item.id !== asset.id)]
    assetsRef.current = nextAssets
    setAssets(nextAssets)
    return asset
  }

  function selectImage(ids: string[]) {
    const asset = assetsRef.current.find((item) => item.id === ids[0])
    if (ids.length > 0 && !asset) return
    onChange((current) => ({
      ...current,
      cardImageUrl: asset?.url ?? DEFAULT_YNDSEDP_CONTENT.cardImageUrl,
      cardImageAlt: asset?.altText ?? DEFAULT_YNDSEDP_CONTENT.cardImageAlt,
    }))
  }

  const selectedUrl = value.cardImageUrl?.trim() || DEFAULT_YNDSEDP_CONTENT.cardImageUrl
  const selectedAlt = value.cardImageAlt?.trim() || DEFAULT_YNDSEDP_CONTENT.cardImageAlt
  const selectedAsset = assets.find((asset) => asset.url === selectedUrl)
  const selectedIds = selectedAsset ? [selectedAsset.id] : []

  return (
    <div className="space-y-3">
      <figure className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        <img
          src={selectedUrl}
          alt={selectedAlt}
          loading="lazy"
          className="mx-auto block max-h-44 w-full object-contain"
        />
        <figcaption className="border-t border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-500">
          Current card image. The public card uses the same image fit as the standard DYO cards.
        </figcaption>
      </figure>

      {loading ? (
        <p role="status" className="text-xs text-slate-500">Loading Media Library…</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">{error}</p>
      ) : null}

      <AdminMediaPicker
        assets={assets}
        label="YNDSEDP card image"
        name="yndsedpCardImageId"
        showRecent={false}
        selectedIds={selectedIds}
        onSelectionChange={selectImage}
        onUpload={uploadPickerImage}
      />
    </div>
  )
}
