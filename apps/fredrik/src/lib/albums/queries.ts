import type { Album, Photo } from '@/payload-types'
import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { ImageFormat, PublicPhoto, PublicVariant } from './shared'

function readList(value: unknown): PublicVariant[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const file = item as { url?: unknown; width?: unknown; height?: unknown }
    if (typeof file.url !== 'string' || typeof file.width !== 'number') return []
    return [
      {
        url: file.url,
        width: file.width,
        height: typeof file.height === 'number' ? file.height : 0,
      },
    ]
  })
}

export function toPublicPhoto(photo: Photo | number | null | undefined): PublicPhoto | null {
  if (!photo || typeof photo !== 'object') return null
  const variants = {
    avif: readList((photo.variants as { avif?: unknown } | null)?.avif),
    webp: readList((photo.variants as { webp?: unknown } | null)?.webp),
    jpeg: readList((photo.variants as { jpeg?: unknown } | null)?.jpeg),
  } satisfies Record<ImageFormat, PublicVariant[]>
  if (variants.avif.length + variants.webp.length + variants.jpeg.length === 0) return null
  if (!photo.width || !photo.height) return null
  return {
    id: photo.id,
    alt: photo.alt,
    width: photo.width,
    height: photo.height,
    blurDataURL: photo.blurDataURL || undefined,
    dominantColor: photo.dominantColor || undefined,
    variants,
  }
}

export type SidebarGroup = {
  year: number
  albums: { title: string; slug: string }[]
}

export type HomeAlbum = {
  title: string
  slug: string
  year: number
  photo: PublicPhoto
}

function byNewest(a: { year: number; createdAt: string }, b: { year: number; createdAt: string }) {
  return b.year - a.year || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
}

export const getSidebarGroups = cache(async (): Promise<SidebarGroup[]> => {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'albums',
    where: { published: { equals: true } },
    limit: 300,
    pagination: false,
    depth: 0,
    select: { title: true, slug: true, year: true, createdAt: true },
  })
  const groups = new Map<number, SidebarGroup>()
  for (const album of [...result.docs].sort(byNewest)) {
    const group = groups.get(album.year) ?? { year: album.year, albums: [] }
    group.albums.push({ title: album.title, slug: album.slug })
    groups.set(album.year, group)
  }
  return [...groups.values()]
})

export const getHomeAlbums = cache(async () => {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'albums',
    where: { published: { equals: true } },
    limit: 300,
    pagination: false,
    depth: 1,
  })
  const albums: (HomeAlbum & { createdAt: string })[] = []
  for (const album of result.docs) {
    const photo = toPublicPhoto(album.cover as Photo | number | null)
    if (!photo) continue
    albums.push({
      title: album.title,
      slug: album.slug,
      year: album.year,
      photo,
      createdAt: album.createdAt,
    })
  }
  albums.sort(byNewest)
  const groups = new Map<number, HomeAlbum[]>()
  for (const album of albums) {
    const list = groups.get(album.year) ?? []
    list.push(album)
    groups.set(album.year, list)
  }
  return [...groups.entries()].map(([year, items]) => ({ year, albums: items }))
})

export const getAlbumPage = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const albums = await payload.find({
    collection: 'albums',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const album = albums.docs[0]
  if (!album) return null
  const photos = await payload.find({
    collection: 'photos',
    where: { album: { equals: album.id } },
    sort: 'sort',
    limit: 500,
    pagination: false,
    depth: 0,
  })
  return {
    album,
    photos: photos.docs.flatMap((photo) => {
      const pub = toPublicPhoto(photo)
      return pub ? [pub] : []
    }),
  }
})

export async function listAlbumOptions() {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'albums',
    where: { published: { equals: true } },
    sort: 'title',
    limit: 300,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { title: true, slug: true },
  })
  return result.docs.map((album) => ({ title: album.title, slug: album.slug }))
}

export type AlbumDoc = Album
