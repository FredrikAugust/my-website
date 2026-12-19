export const WIDTHS = [400, 640, 1280, 1920, 2560, 3840] as const
export const FORMATS = ['avif', 'webp', 'jpeg'] as const
export const MAX_UPLOAD_BYTES = 80 * 1024 * 1024
export const DIRECT_UPLOAD_THRESHOLD = 3_500_000

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|avif|heic|heif|tiff?)$/i

export type ImageFormat = (typeof FORMATS)[number]

export type VariantFile = {
  width: number
  height: number
  url: string
  key: string
}

export type PhotoVariants = Record<ImageFormat, VariantFile[]>

export type PublicVariant = { url: string; width: number; height: number }

export type PublicPhoto = {
  id: number
  alt: string
  width: number
  height: number
  blurDataURL?: string
  dominantColor?: string
  variants: Record<ImageFormat, PublicVariant[]>
}

export type PhotoProgress = {
  name: string
  width: number
  height: number
  widths: number[]
  blur: boolean
  gpsRemoved: boolean
  originalKept: boolean
  error?: string
}

export type IncomingFile = {
  name: string
  type?: string
  relativePath?: string
}

export function isImageFile(name: string, type?: string) {
  const lower = name.toLowerCase()
  if (lower.endsWith('.svg') || type === 'image/svg+xml') return false
  if (type?.startsWith('image/')) return true
  return IMAGE_EXT.test(name)
}

export function slugify(value: string) {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return slug || 'album'
}

export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

export function fileName(relativePath: string) {
  const parts = relativePath.split('/').filter(Boolean)
  return parts[parts.length - 1] || relativePath
}

export function classifyFiles(files: IncomingFile[]) {
  const photos: { name: string; parts: string[]; rel: string }[] = []
  const skipped: string[] = []
  let root = ''

  for (const file of files) {
    const rel = file.relativePath || file.name
    const parts = rel.split('/').filter(Boolean)
    if (!root && parts.length > 1) root = parts[0]
    const name = parts[parts.length - 1] || file.name
    if (isImageFile(name, file.type)) photos.push({ name, parts, rel })
    else skipped.push(name)
  }

  const folders = new Map<string, number>()
  for (const photo of photos) {
    const folder =
      photo.parts.length > 2
        ? photo.parts.slice(1, -1).join(' / ')
        : photo.parts.length > 1
          ? '(top of the folder)'
          : '(no folder)'
    folders.set(folder, (folders.get(folder) || 0) + 1)
  }

  return { root, photos, skipped, folders }
}

export function safeNextPath(value: FormDataEntryValue | null) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  return value
}

export const GRID_SIZES =
  '(min-width: 106rem) calc((100vw - 20.5rem - 5rem - 4.5rem) / 4), (min-width: 75rem) calc((100vw - 20.5rem - 5rem - 3rem) / 3), (min-width: 64rem) calc((100vw - 20.5rem - 5rem - 1.5rem) / 2), (min-width: 48rem) calc((100vw - 15rem - 5rem - 1.5rem) / 2), (min-width: 30rem) calc((100vw - 2rem - 1.5rem) / 2), calc(100vw - 2rem)'

export function albumSizes(ratio: number) {
  const value = Number.isFinite(ratio) && ratio > 0 ? ratio.toFixed(4) : '1.5000'
  return `(min-width: 48rem) min(calc(100vw - 25.5rem), calc((100vh - 8rem) * ${value})), min(calc(100vw - 2rem), calc((100vh - 8rem) * ${value}))`
}

export function toSrcSet(files: PublicVariant[]) {
  return [...files]
    .sort((a, b) => a.width - b.width)
    .map((file) => `${file.url} ${file.width}w`)
    .join(', ')
}

export function largestUrl(photo: PublicPhoto) {
  const webp = [...photo.variants.webp].sort((a, b) => a.width - b.width)
  const jpeg = [...photo.variants.jpeg].sort((a, b) => a.width - b.width)
  return webp.at(-1)?.url ?? jpeg.at(-1)?.url ?? photo.variants.avif.at(-1)?.url ?? ''
}

export function smallestUrl(photo: PublicPhoto) {
  const jpeg = [...photo.variants.jpeg].sort((a, b) => a.width - b.width)
  const webp = [...photo.variants.webp].sort((a, b) => a.width - b.width)
  const avif = [...photo.variants.avif].sort((a, b) => a.width - b.width)
  return jpeg[0]?.url ?? webp[0]?.url ?? avif[0]?.url ?? ''
}

export type ReorderPhoto = {
  id: number
  alt: string
  width: number
  height: number
  thumb: string
}
