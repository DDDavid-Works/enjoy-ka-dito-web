'use client'

import { useRef, useState } from 'react'
import { uploadImage } from '@/lib/uploadImage'
import fieldStyles from './PackageForm.module.css'
import styles from './ImageUploadField.module.css'

type Props = {
  label: string
  value: string
  onChange: (url: string) => void
  // Used in "Save the package to keep it."
  itemName?: string
}

// An image stored on this site: pick a file and it is resized and saved by the API; the saved address goes into the
// field. There is deliberately no way to type an address by hand.
export default function ImageUploadField({ label, value, onChange, itemName = 'package' }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    setNote(null)

    setUploading(true)
    try {
      const uploaded = await uploadImage(file)
      onChange(uploaded.url)
      setNote(`Uploaded and resized to ${uploaded.width} × ${uploaded.height} (${Math.round(uploaded.size / 1024)} KB). Save the ${itemName} to keep it.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setUploading(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  return (
    <div className={fieldStyles.field}>
      <label>{label}</label>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value ? <img src={value} alt="" className={styles.preview} /> : <div className={styles.empty}>No image yet</div>}

      <div className={styles.actions}>
        <button type="button" className={styles.button} disabled={uploading} onClick={() => fileInput.current?.click()}>
          {uploading ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
        </button>
        {value && !uploading && (
          <button type="button" className={styles.remove} onClick={() => onChange('')}>
            Remove
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {note && <p className={styles.status}>{note}</p>}

    </div>
  )
}
