'use client'

import { mediaApi, type UploadedImage } from '@/lib/api'

// Originals can be big (phone photos, the old website's ~10 MB images): they are shrunk here, in the browser,
// so the server only ever receives a small file. The server still refuses anything over 6 MB.
const MAX_ORIGINAL_BYTES = 40 * 1024 * 1024
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024
const MAX_WIDTH = 2000
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

async function shrinkForUpload(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_WIDTH / bitmap.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    const context = canvas.getContext('2d')
    if (!context) return file
    context.fillStyle = '#ffffff' // transparent PNGs become white instead of black
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return file // the browser couldn't decode it: let the server decide (it rejects files over 6 MB)
  }
}

// Checks, shrinks and uploads one photo. Throws an Error with a message a person can act on.
export async function uploadImage(file: File): Promise<UploadedImage> {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG or WebP image.')
  if (file.size > MAX_ORIGINAL_BYTES) throw new Error('That file is over 40 MB. Choose a smaller one.')

  const prepared = await shrinkForUpload(file)
  if (prepared.size > MAX_UPLOAD_BYTES) throw new Error('That image is still over 6 MB after shrinking. Choose a smaller one.')
  return mediaApi.upload(prepared)
}
