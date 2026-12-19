import config from '../../src/payload.config'
import {
  assertCompleteOrder,
  OrderError,
  ordersEqual,
  parseAlbumSlug,
  parsePhotoIds,
  samePhotoSet,
} from '../../src/lib/albums/order'
import { getAlbumPhotosForEdit, reorderAlbumPhotos } from '../../src/lib/albums/reorder'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

function variants(label: string) {
  return {
    jpeg: [
      {
        url: `/media/album-media/${label}.jpg`,
        width: 400,
        height: 300,
        key: `album-media/${label}.jpg`,
      },
    ],
    webp: [],
    avif: [],
  }
}

describe('photo order rules', () => {
  it('accepts a complete permutation and rejects gaps, extras, and duplicates', () => {
    expect(parseAlbumSlug('  harbor-light ')).toBe('harbor-light')
    expect(parseAlbumSlug('')).toBeUndefined()
    expect(parsePhotoIds([3, 1, 2])).toEqual([3, 1, 2])
    expect(() => parsePhotoIds([])).toThrow(OrderError)
    expect(() => parsePhotoIds([1, 1])).toThrow(/duplicates/)
    expect(() => parsePhotoIds([1, 0])).toThrow(/invalid/)
    expect(samePhotoSet([1, 2, 3], [3, 2, 1])).toBe(true)
    expect(samePhotoSet([1, 2, 3], [1, 2])).toBe(false)
    expect(samePhotoSet([1, 2, 3], [1, 2, 4])).toBe(false)
    expect(() => assertCompleteOrder([1, 2, 3], [1, 2])).toThrow(/does not match/)
    expect(ordersEqual([1, 2, 3], [1, 2, 3])).toBe(true)
    expect(ordersEqual([1, 2, 3], [1, 3, 2])).toBe(false)
  })
})

describe('album photo reordering', () => {
  let payload: Payload
  const slug = `reorder-${Date.now()}`
  let albumId = 0
  const photoIds: number[] = []

  beforeAll(async () => {
    payload = await getPayload({ config })
    const album = await payload.create({
      collection: 'albums',
      data: { title: 'Reorder test', slug, year: 2026, published: true },
      overrideAccess: true,
    })
    albumId = album.id
    for (const [index, label] of ['one', 'two', 'three', 'four'].entries()) {
      const photo = await payload.create({
        collection: 'photos',
        data: {
          alt: label,
          album: albumId,
          sort: index,
          width: 400,
          height: 300,
          variants: variants(label),
          published: true,
        },
        overrideAccess: true,
      })
      photoIds.push(photo.id)
    }
    await payload.update({
      collection: 'albums',
      id: albumId,
      data: { cover: photoIds[0] },
      overrideAccess: true,
    })
  })

  afterAll(async () => {
    if (albumId) await payload.delete({ collection: 'albums', id: albumId, overrideAccess: true })
    await payload.destroy()
  })

  it('lists every photo in the album for editing', async () => {
    const album = await getAlbumPhotosForEdit(payload, slug)
    expect(album.photos.map((photo) => photo.id)).toEqual(photoIds)
    expect(album.photos[0]?.thumb).toContain('one.jpg')
  })

  it('writes a new sort order, keeps every photo, and moves the cover with photo one', async () => {
    const next = [photoIds[2], photoIds[0], photoIds[3], photoIds[1]]
    const result = await reorderAlbumPhotos(payload, { slug, photoIds: next })
    expect(result.photoIds).toEqual(next)
    expect(result.coverId).toBe(photoIds[2])

    const photos = await payload.find({
      collection: 'photos',
      where: { album: { equals: albumId } },
      sort: 'sort',
      limit: 10,
      pagination: false,
      overrideAccess: true,
    })
    expect(photos.docs.map((photo) => photo.id)).toEqual(next)
    expect(photos.docs.map((photo) => photo.sort)).toEqual([0, 1, 2, 3])
    expect(new Set(photos.docs.map((photo) => photo.id)).size).toBe(4)

    const album = await payload.findByID({
      collection: 'albums',
      id: albumId,
      depth: 0,
      overrideAccess: true,
    })
    expect(album.cover).toBe(photoIds[2])
  })

  it('rejects an incomplete order without changing the album', async () => {
    const before = await payload.find({
      collection: 'photos',
      where: { album: { equals: albumId } },
      sort: 'sort',
      overrideAccess: true,
    })
    await expect(
      reorderAlbumPhotos(payload, { slug, photoIds: [photoIds[0], photoIds[1]] }),
    ).rejects.toThrow(/does not match/)
    const after = await payload.find({
      collection: 'photos',
      where: { album: { equals: albumId } },
      sort: 'sort',
      overrideAccess: true,
    })
    expect(after.docs.map((photo) => photo.id)).toEqual(before.docs.map((photo) => photo.id))
  })

  it('leaves a cover that was chosen separately from the first photo', async () => {
    const current = await payload.find({
      collection: 'photos',
      where: { album: { equals: albumId } },
      sort: 'sort',
      overrideAccess: true,
    })
    const ids = current.docs.map((photo) => photo.id)
    const customCover = ids[2]
    await payload.update({
      collection: 'albums',
      id: albumId,
      data: { cover: customCover },
      overrideAccess: true,
    })
    const next = [ids[1], ids[0], ids[2], ids[3]]
    const result = await reorderAlbumPhotos(payload, { slug, photoIds: next })
    expect(result.coverId).toBe(customCover)
    const album = await payload.findByID({
      collection: 'albums',
      id: albumId,
      depth: 0,
      overrideAccess: true,
    })
    expect(album.cover).toBe(customCover)
  })
})
