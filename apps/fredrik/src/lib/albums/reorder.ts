import type { Photo } from '@/payload-types'
import type { Payload } from 'payload'
import { assertCompleteOrder, coverId, OrderError, ordersEqual, parsePhotoIds } from './order'
import { toPublicPhoto } from './queries'
import { revalidateAlbum } from './revalidate'
import { smallestUrl, type ReorderPhoto } from './shared'

const PHOTO_LIMIT = 1000

async function albumBySlug(payload: Payload, slug: string) {
  const result = await payload.find({
    collection: 'albums',
    where: { slug: { equals: slug } },
    limit: 1,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs[0] ?? null
}

async function photosInAlbum(payload: Payload, albumId: number) {
  const result = await payload.find({
    collection: 'photos',
    where: { album: { equals: albumId } },
    sort: 'sort',
    limit: PHOTO_LIMIT,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return result.docs
}

function toReorderPhoto(photo: Photo): ReorderPhoto {
  const pub = toPublicPhoto(photo)
  return {
    id: photo.id,
    alt: photo.alt,
    width: photo.width,
    height: photo.height,
    thumb: pub ? smallestUrl(pub) : '',
  }
}

export async function getAlbumPhotosForEdit(payload: Payload, slug: string) {
  const album = await albumBySlug(payload, slug)
  if (!album) throw new OrderError('Album not found', 404)
  const photos = await photosInAlbum(payload, album.id)
  return {
    id: album.id,
    slug: album.slug,
    title: album.title,
    photos: photos.map(toReorderPhoto),
  }
}

export async function reorderAlbumPhotos(
  payload: Payload,
  input: { slug: string; photoIds: unknown },
) {
  const photoIds = parsePhotoIds(input.photoIds)
  const album = await albumBySlug(payload, input.slug)
  if (!album) throw new OrderError('Album not found', 404)

  const photos = await photosInAlbum(payload, album.id)
  const currentIds = photos.map((photo) => photo.id)
  assertCompleteOrder(currentIds, photoIds)

  const byId = new Map(photos.map((photo) => [photo.id, photo]))
  if (!ordersEqual(currentIds, photoIds)) {
    for (const [index, id] of photoIds.entries()) {
      const photo = byId.get(id)
      if (!photo || photo.sort === index) continue
      await payload.update({
        collection: 'photos',
        id,
        data: { sort: index },
        overrideAccess: true,
      })
    }
  }

  const nextCover = photoIds[0]
  const previousFirst = currentIds[0]
  const currentCover = coverId(album.cover)
  const coverFollowsFirst = currentCover == null || currentCover === previousFirst
  if (nextCover != null && coverFollowsFirst && currentCover !== nextCover) {
    await payload.update({
      collection: 'albums',
      id: album.id,
      data: { cover: nextCover },
      overrideAccess: true,
    })
  }

  const saved = await photosInAlbum(payload, album.id)
  const savedIds = saved.map((photo) => photo.id)
  if (!ordersEqual(savedIds, photoIds)) {
    throw new OrderError('Could not save the order', 500)
  }

  await revalidateAlbum(album.slug)
  return {
    slug: album.slug,
    photoIds: savedIds,
    coverId: coverFollowsFirst ? nextCover : currentCover,
  }
}
