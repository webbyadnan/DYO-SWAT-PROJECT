import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'

async function preparePhoto(file: File): Promise<File> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Choose a JPEG, PNG or WebP image.')
  }
  if (file.size > 1024 * 1024) throw new Error('Choose a photo of 1 MB or less. The original image is kept without quality loss.')
  return file
}

export default function YouthPhotoField({ file, onChange, onProcessing }: {
  file: File | null
  onChange: (file: File | null) => void
  onProcessing: (processing: boolean) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [processing, setProcessing] = useState(false)
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function selectPhoto(selected: File | undefined) {
    if (!selected) return
    setError('')
    setProcessing(true)
    onProcessing(true)
    try {
      onChange(await preparePhoto(selected))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to read this image.')
    } finally {
      setProcessing(false)
      onProcessing(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div className="field-label field-label--full youth-photo-field">
      <span>Profile photo (Optional)</span>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden
        onChange={(event) => void selectPhoto(event.target.files?.[0])} />
      <div className="youth-photo-field__content">
        {preview ? <img src={preview} alt="Selected profile photo preview" /> : <span className="youth-photo-field__placeholder"><ImagePlus aria-hidden="true" /></span>}
        <div>
          <p>{processing ? 'Preparing photo…' : file ? `${Math.round(file.size / 1024)} KB · Ready to submit` : 'JPEG, PNG or WebP, up to 1 MB. Original quality is preserved.'}</p>
          <button type="button" className="button button--default" disabled={processing} onClick={() => input.current?.click()}>{file ? 'Replace photo' : 'Choose photo'}</button>
          {file ? <button type="button" className="cv-file-summary__remove" disabled={processing} onClick={() => { onChange(null); setError('') }}><Trash2 aria-hidden="true" /> Remove</button> : null}
        </div>
      </div>
      {error ? <span role="alert" className="field-help">{error}</span> : null}
    </div>
  )
}
