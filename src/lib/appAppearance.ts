import { convertFileSrc } from '@tauri-apps/api/core'

export type AppearanceMode = 'color' | 'image'
export type BackgroundImageSource = 'upload'

export interface AppAppearance {
  mode: AppearanceMode
  color: string
  imageUrl: string
  imagePath?: string
  imageSource: BackgroundImageSource
  presetImageId: string | null
}

export interface UploadedBackgroundImage {
  id: string
  label: string
  filePath: string
  imageUrl: string
  createdAt: string
}

interface PersistedAppAppearance extends Omit<AppAppearance, 'imageUrl'> {
  imageUrl?: string
}

interface PersistedUploadedBackgroundImage extends Omit<UploadedBackgroundImage, 'imageUrl'> {}

export interface AppearanceStorageSnapshot {
  appearance: AppAppearance
  uploadedImages: UploadedBackgroundImage[]
}

export interface ColorPreset {
  id: string
  label: string
  value: string
}

const STORAGE_KEY = 'parallel-focus-appearance'

export const colorPresets: ColorPreset[] = [
  { id: 'deep-night', label: '深夜蓝', value: '#09111e' },
  { id: 'forest-dusk', label: '森暮绿', value: '#10201d' },
  { id: 'plum-mist', label: '雾梅紫', value: '#1a1326' },
  { id: 'graphite', label: '石墨灰', value: '#171a1f' },
  { id: 'ocean', label: '远海蓝', value: '#0d1a28' },
  { id: 'warm-sand', label: '暖沙白', value: '#e7ddd1' },
]

export const defaultAppearance: AppAppearance = {
  mode: 'color',
  color: colorPresets[0].value,
  imageUrl: '',
  imagePath: '',
  imageSource: 'upload',
  presetImageId: null,
}

export function loadAppAppearance(): AppAppearance {
  if (typeof window === 'undefined') {
    return defaultAppearance
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return defaultAppearance
    }

    const parsed = JSON.parse(raw) as Partial<AppAppearance>
    return normalizeAppearance(parsed)
  } catch {
    return defaultAppearance
  }
}

export function saveAppAppearance(appearance: AppAppearance) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeAppearance(appearance)))
}

export function normalizeAppearance(appearance: Partial<AppAppearance>): AppAppearance {
  const imageSource: BackgroundImageSource = 'upload'
  const imagePath = appearance.imagePath || ''
  const imageUrl = appearance.imageUrl || imagePath || ''
  const hasValidUploadImage = appearance.mode === 'image' && Boolean(imageUrl)

  return {
    mode: hasValidUploadImage ? 'image' : 'color',
    color: appearance.color || defaultAppearance.color,
    imageUrl: hasValidUploadImage ? imageUrl : '',
    imagePath,
    imageSource,
    presetImageId: null,
  }
}

export function serializeAppearanceStorageSnapshot(snapshot: AppearanceStorageSnapshot) {
  return JSON.stringify(
    {
      appearance: serializeAppearance(snapshot.appearance),
      uploadedImages: snapshot.uploadedImages.map(serializeUploadedImage),
    },
    null,
    2,
  )
}

export function parseAppearanceStorageSnapshot(raw: string, options?: { desktop?: boolean }): AppearanceStorageSnapshot {
  try {
    const parsed = JSON.parse(raw) as {
      appearance?: Partial<PersistedAppAppearance>
      uploadedImages?: PersistedUploadedBackgroundImage[]
    }

    const uploadedImages = Array.isArray(parsed.uploadedImages)
      ? parsed.uploadedImages.map((item) => normalizeUploadedImage(item, options))
      : []

    const appearance = normalizeAppearance({
      ...parsed.appearance,
      imageUrl: resolveAppearanceImageUrl(parsed.appearance, uploadedImages, options),
    })

    return {
      appearance,
      uploadedImages,
    }
  } catch {
    return {
      appearance: defaultAppearance,
      uploadedImages: [],
    }
  }
}

export function createDefaultAppearanceStorageSnapshot(): AppearanceStorageSnapshot {
  return {
    appearance: defaultAppearance,
    uploadedImages: [],
  }
}

export async function createUploadBackgroundDataUrl(file: File) {
  const bitmap = await createImageBitmap(file)
  const maxWidth = 1600
  const maxHeight = 1000
  const ratio = Math.min(maxWidth / bitmap.width, maxHeight / bitmap.height, 1)
  const width = Math.max(1, Math.round(bitmap.width * ratio))
  const height = Math.max(1, Math.round(bitmap.height * ratio))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('无法处理图片')
  }

  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', 0.82)
}

function serializeAppearance(appearance: AppAppearance): PersistedAppAppearance {
  return {
    mode: appearance.mode,
    color: appearance.color,
    imageUrl: appearance.imageSource === 'upload' ? '' : '',
    imagePath: appearance.imagePath || '',
    imageSource: appearance.imageSource,
    presetImageId: null,
  }
}

function serializeUploadedImage(image: UploadedBackgroundImage): PersistedUploadedBackgroundImage {
  return {
    id: image.id,
    label: image.label,
    filePath: image.filePath,
    createdAt: image.createdAt,
  }
}

function normalizeUploadedImage(
  image: PersistedUploadedBackgroundImage,
  options?: { desktop?: boolean },
): UploadedBackgroundImage {
  return {
    id: image.id,
    label: image.label,
    filePath: image.filePath,
    createdAt: image.createdAt,
    imageUrl: getUploadedImageUrl(image.filePath, options),
  }
}

function resolveAppearanceImageUrl(
  appearance: Partial<PersistedAppAppearance> | undefined,
  uploadedImages: UploadedBackgroundImage[],
  options?: { desktop?: boolean },
) {
  if (!appearance) {
    return defaultAppearance.imageUrl
  }

  if (appearance.imageSource === 'upload') {
    const matchedUpload = uploadedImages.find((item) => item.filePath === appearance.imagePath)
    if (matchedUpload) {
      return matchedUpload.imageUrl
    }

    if (appearance.imagePath && options?.desktop) {
      return convertFileSrc(appearance.imagePath)
    }
  }

  return appearance.imageUrl || ''
}

export function getUploadedImageUrl(filePath: string, options?: { desktop?: boolean }) {
  return options?.desktop ? convertFileSrc(filePath) : filePath
}
