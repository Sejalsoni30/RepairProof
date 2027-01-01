const MAX_IMAGE_DIMENSION = 1280
const JPEG_QUALITY = 0.78
export const MAX_UPLOAD_SIZE_BYTES = 12 * 1024 * 1024
export const MAX_VIDEO_SIZE_BYTES = 25 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
export const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm'])

export function isVideoMimeType(mimeType: string): boolean {
  return mimeType.toLowerCase().startsWith('video/')
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
      } else {
        reject(new Error('Failed to read blob as data URL'))
      }
    }
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'))
    reader.readAsDataURL(blob)
  })
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl)
  return res.blob()
}

export async function compressImageFile(file: File): Promise<{ blob: Blob; mimeType: string; size: number }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE')
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error('IMAGE_TOO_LARGE')
  }

  const dataUrl = await blobToDataUrl(file)
  const img = await loadImage(dataUrl)

  let { width, height } = img
  if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
    const ratio = Math.min(MAX_IMAGE_DIMENSION / width, MAX_IMAGE_DIMENSION / height)
    width = Math.round(width * ratio)
    height = Math.round(height * ratio)
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return { blob: file, mimeType: file.type, size: file.size }
  }

  // White background in case of transparent PNG
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  const compressedBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', JPEG_QUALITY),
  )

  if (!compressedBlob || compressedBlob.size >= file.size) {
    return { blob: file, mimeType: file.type, size: file.size }
  }

  return {
    blob: compressedBlob,
    mimeType: 'image/jpeg',
    size: compressedBlob.size,
  }
}

export async function processEvidenceFile(file: File): Promise<{
  blob: Blob
  mimeType: string
  size: number
  mediaType: 'image' | 'video'
}> {
  if (ALLOWED_VIDEO_TYPES.has(file.type)) {
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error('VIDEO_TOO_LARGE')
    }
    return {
      blob: file,
      mimeType: file.type,
      size: file.size,
      mediaType: 'video',
    }
  }

  const compressed = await compressImageFile(file)
  return {
    ...compressed,
    mediaType: 'image',
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = src
  })
}
