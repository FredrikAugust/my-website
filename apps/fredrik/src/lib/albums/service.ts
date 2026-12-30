import config from '@payload-config'
import { type Payload, getPayload } from 'payload'
import { mapLimit } from './pool'
import { processImage } from './process-image'
import { assertSamePhotoSet } from '../comments/validate'
import { revalidateAlbum } from './revalidate'
import {
  MAX_UPLOAD_BYTES,
  fileName,
  isImageFile,
  slugify,
  type PhotoProgress,
  type PhotoVariants,
} from './shared'
import { deleteUnreferencedKeys } from './references'
import {
  contentTypeFor,
  getObject,
  originalKey,
  publicUrl,
  putObject,
  r2Enabled,
  signedUploadUrl,
  variantKey,
} from './storage'

function text(value: unknown, max: number) {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (!trimmed) return undefined
  return trimmed.slice(0, max)
}

function yearFrom(value: unknown) {
  const year =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  if (!Number.isInteger(year) || year < 1900 || year > 3000) return undefined
  return year
}

function numberFrom(value: unknown) {
  const number =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  return Number.isFinite(number) ? number : undefined
}

export async function payloadClient() {
  return getPayload({ config })
}

async function uniqueSlug(payload: Payload, title: string) {
  const base = slugify(title)
  let slug = base
  let n = 2
  while (true) {
    const existing = await payload.find({
      collection: 'albums',
      where: { slug: { equals: slug } },
      limit: 1,
      pagination: false,
      overrideAccess: true,
    })
    if (existing.totalDocs === 0) return slug
    slug = `${base}-${n++}`
  }
}

async function requireAlbum(payload: Payload, albumId: number) {
  try {
    return await payload.findByID({ collection: 'albums', id: albumId, overrideAccess: true })
  } catch {
    return null
  }
}

export async function openAlbum(
  payload: Payload,
  input: {
    title?: unknown
    description?: unknown
    place?: unknown
    year?: unknown
    album?: unknown
  },
) {
  const description = text(input.description, 5000)
  const place = text(input.place, 200)
  const year = yearFrom(input.year)
  const existingSlug = text(input.album, 120)

  if (existingSlug) {
    const existing = await payload.find({
      collection: 'albums',
      where: { slug: { equals: existingSlug } },
      limit: 1,
      overrideAccess: true,
    })
    const album = existing.docs[0]
    if (!album) throw new Error('Album not found')
    const data: { description?: string; place?: string } = {}
    if (description) data.description = description
    if (place) data.place = place
    if (Object.keys(data).length > 0) {
      await payload.update({ collection: 'albums', id: album.id, data, overrideAccess: true })
    }
    return {
      id: album.id,
      slug: album.slug,
      title: album.title,
      created: false,
      directUpload: r2Enabled(),
    }
  }

  const title = text(input.title, 200)
  if (!title) throw new Error('Album title is required')
  const created = await payload.create({
    collection: 'albums',
    data: {
      title,
      slug: await uniqueSlug(payload, title),
      description,
      place,
      year: year ?? new Date().getUTCFullYear(),
      yearLocked: year != null,
      sort: 0,
      published: false,
    },
    overrideAccess: true,
  })
  return {
    id: created.id,
    slug: created.slug,
    title: created.title,
    created: true,
    directUpload: r2Enabled(),
  }
}

async function nextSort(payload: Payload, albumId: number) {
  const last = await payload.find({
    collection: 'photos',
    where: { album: { equals: albumId } },
    sort: '-sort',
    limit: 1,
    overrideAccess: true,
  })
  const current = last.docs[0]?.sort
  return typeof current === 'number' ? current + 1 : 0
}

let writes: Promise<unknown> = Promise.resolve()

function enqueueWrite<T>(task: () => Promise<T>) {
  const run = writes.then(task, task)
  writes = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

async function storePhoto(
  payload: Payload,
  albumId: number,
  filename: string,
  sort: number,
  original:
    | { key: string; buffer: Buffer; contentType: string }
    | { key: string; alreadyStored: true; buffer: Buffer },
): Promise<PhotoProgress> {
  const name = fileName(filename)
  const album = await requireAlbum(payload, albumId)
  if (!album) throw new Error('Album not found')

  const processed = await processImage(original.buffer)
  const variants: PhotoVariants = { avif: [], webp: [], jpeg: [] }
  const storedKeys: string[] = []
  try {
    const key = original.key
    const uploads: { key: string; body: Buffer; contentType: string }[] = []
    if (!('alreadyStored' in original)) {
      uploads.push({ key, body: original.buffer, contentType: original.contentType })
    }
    for (const variant of processed.variants) {
      const extension = variant.format === 'jpeg' ? 'jpg' : variant.format
      const variantKeyName = variantKey(variant.buffer, extension)
      uploads.push({
        key: variantKeyName,
        body: variant.buffer,
        contentType: contentTypeFor(extension),
      })
      variants[variant.format].push({
        width: variant.width,
        height: variant.height,
        url: publicUrl(variantKeyName),
        key: variantKeyName,
      })
    }
    await mapLimit(uploads, 6, async (item) => {
      await putObject(item.key, item.body, item.contentType)
      storedKeys.push(item.key)
    })
    await enqueueWrite(() =>
      payload.create({
        collection: 'photos',
        data: {
          alt: album.title,
          album: albumId,
          sort,
          width: processed.width,
          height: processed.height,
          blurDataURL: processed.blurDataURL,
          dominantColor: processed.dominantColor,
          takenAt: processed.takenAt,
          camera: processed.camera,
          lens: processed.lens,
          originalKey: key,
          originalFilename: name,
          variants,
          published: false,
        },
        overrideAccess: true,
      }),
    )
  } catch (error) {
    const cleanup = 'alreadyStored' in original ? [original.key, ...storedKeys] : storedKeys
    await deleteUnreferencedKeys(payload, cleanup)
    throw error
  }

  return {
    name,
    width: processed.width,
    height: processed.height,
    widths: [...new Set(processed.variants.map((variant) => variant.width))].sort((a, b) => a - b),
    blur: true,
    gpsRemoved: true,
    originalKept: true,
  }
}

export async function addPhotoBuffer(
  payload: Payload,
  input: { albumId: number; buffer: Buffer; filename: string; contentType?: string; sort?: number },
): Promise<PhotoProgress> {
  const name = fileName(input.filename)
  if (!isImageFile(name, input.contentType)) {
    return {
      name,
      width: 0,
      height: 0,
      widths: [],
      blur: false,
      gpsRemoved: false,
      originalKept: false,
      error: 'Skipped',
    }
  }
  if (input.buffer.length > MAX_UPLOAD_BYTES) {
    return {
      name,
      width: 0,
      height: 0,
      widths: [],
      blur: false,
      gpsRemoved: false,
      originalKept: false,
      error: 'File is larger than 80 MB',
    }
  }
  try {
    const sort = input.sort ?? (await nextSort(payload, input.albumId))
    return await storePhoto(payload, input.albumId, name, sort, {
      key: originalKey(input.albumId, name),
      buffer: input.buffer,
      contentType: input.contentType || 'application/octet-stream',
    })
  } catch (error) {
    return {
      name,
      width: 0,
      height: 0,
      widths: [],
      blur: false,
      gpsRemoved: false,
      originalKept: false,
      error: error instanceof Error ? error.message : 'Could not process the photo',
    }
  }
}

export async function signOriginal(
  payload: Payload,
  input: { albumId: number; filename: string; contentType?: string; contentLength: number },
) {
  const name = fileName(input.filename)
  if (!isImageFile(name, input.contentType)) throw new Error('Not a photo')
  if (input.contentLength <= 0 || input.contentLength > MAX_UPLOAD_BYTES)
    throw new Error('File is too large')
  const album = await requireAlbum(payload, input.albumId)
  if (!album) throw new Error('Album not found')
  const key = originalKey(input.albumId, name)
  const url = await signedUploadUrl(
    key,
    input.contentType || 'application/octet-stream',
    input.contentLength,
  )
  if (!url) throw new Error('Direct upload is available when R2 is configured')
  return { key, url, filename: name }
}

export async function addStoredOriginal(
  payload: Payload,
  input: { albumId: number; key: string; filename: string; sort?: number },
): Promise<PhotoProgress> {
  const name = fileName(input.filename)
  if (!input.key.startsWith(`album-originals/${input.albumId}/`)) {
    return {
      name,
      width: 0,
      height: 0,
      widths: [],
      blur: false,
      gpsRemoved: false,
      originalKept: false,
      error: 'Invalid original',
    }
  }
  try {
    const buffer = await getObject(input.key)
    const sort = input.sort ?? (await nextSort(payload, input.albumId))
    return await storePhoto(payload, input.albumId, name, sort, {
      key: input.key,
      buffer,
      alreadyStored: true,
    })
  } catch (error) {
    return {
      name,
      width: 0,
      height: 0,
      widths: [],
      blur: false,
      gpsRemoved: false,
      originalKept: false,
      error: error instanceof Error ? error.message : 'Could not process the photo',
    }
  }
}

export async function publishAlbum(payload: Payload, albumId: number) {
  const album = await requireAlbum(payload, albumId)
  if (!album) throw new Error('Album not found')
  const photos = await payload.find({
    collection: 'photos',
    where: { album: { equals: albumId } },
    sort: 'sort',
    limit: 1000,
    pagination: false,
    overrideAccess: true,
  })
  const ready = photos.docs
  if (ready.length === 0) {
    if (!album.published)
      await payload.delete({ collection: 'albums', id: albumId, overrideAccess: true })
    throw new Error('No photos to publish')
  }
  await payload.update({
    collection: 'photos',
    where: { and: [{ album: { equals: albumId } }, { published: { equals: false } }] },
    data: { published: true },
    overrideAccess: true,
  })
  let year = album.year
  if (!album.yearLocked) {
    const years = ready
      .map((photo) => (photo.takenAt ? new Date(photo.takenAt).getUTCFullYear() : undefined))
      .filter((value): value is number => typeof value === 'number' && !Number.isNaN(value))
    if (years.length > 0) year = Math.max(...years)
  }
  const cover = album.cover ?? ready[0]?.id
  await payload.update({
    collection: 'albums',
    id: albumId,
    data: { published: true, year, cover: typeof cover === 'object' ? cover?.id : cover },
    overrideAccess: true,
  })
  await revalidateAlbum(album.slug)
  return {
    id: album.id,
    slug: album.slug,
    title: album.title,
    photoCount: ready.length,
    url: `/album/${album.slug}`,
  }
}

export async function discardDraft(payload: Payload, albumId: number) {
  const album = await requireAlbum(payload, albumId)
  if (!album) return
  const drafts = await payload.find({
    collection: 'photos',
    where: { and: [{ album: { equals: albumId } }, { published: { equals: false } }] },
    limit: 1000,
    pagination: false,
    overrideAccess: true,
  })
  for (const photo of drafts.docs) {
    await payload.delete({ collection: 'photos', id: photo.id, overrideAccess: true })
  }
  if (!album.published) {
    await payload.delete({ collection: 'albums', id: albumId, overrideAccess: true })
  }
}

export function albumIdFrom(value: unknown) {
  const id = numberFrom(value)
  if (id == null || !Number.isInteger(id)) return undefined
  return id
}

export async function reorderPhotos(
  payload: Payload,
  input: { albumId?: number; slug?: string; photoIds: number[] },
) {
  const album = input.albumId
    ? await requireAlbum(payload, input.albumId)
    : input.slug
      ? (
          await payload.find({
            collection: 'albums',
            where: { slug: { equals: input.slug } },
            limit: 1,
            overrideAccess: true,
          })
        ).docs[0]
      : null
  if (!album) throw new Error('Album not found')

  const photos = await payload.find({
    collection: 'photos',
    where: { album: { equals: album.id } },
    sort: 'sort',
    limit: 1000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const existing = photos.docs.map((photo) => photo.id)
  assertSamePhotoSet(input.photoIds, existing)

  await enqueueWrite(async () => {
    for (const [sort, id] of input.photoIds.entries()) {
      await payload.update({
        collection: 'photos',
        id,
        data: { sort },
        overrideAccess: true,
      })
    }
    const cover = input.photoIds[0]
    if (cover) {
      await payload.update({
        collection: 'albums',
        id: album.id,
        data: { cover },
        overrideAccess: true,
      })
    }
  })

  await revalidateAlbum(album.slug)
  return {
    albumId: album.id,
    slug: album.slug,
    photoIds: input.photoIds,
  }
}
