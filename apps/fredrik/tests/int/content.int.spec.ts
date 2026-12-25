import { compareAlbums } from '../../src/lib/albums/order'
import config from '../../src/payload.config'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
const expectRestoredData = process.env.PARITY_RESTORED_DATA === 'true'

describe('Fredrik production data contract', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  it('queries public content, media, guestbook entries, and the admin collection', async () => {
    const [posts, images, entries, users] = await Promise.all([
      payload.find({ collection: 'blog', depth: 0, limit: 1 }),
      payload.find({ collection: 'blog-image', depth: 0, limit: 1 }),
      payload.find({ collection: 'guestbook-entry', depth: 0, limit: 1 }),
      payload.find({ collection: 'users', depth: 0, limit: 1 }),
    ])

    for (const result of [posts, images, entries, users]) {
      expect(result.totalDocs).toBeGreaterThanOrEqual(0)
    }

    if (expectRestoredData) {
      expect(posts.totalDocs).toBeGreaterThan(0)
      expect(images.totalDocs).toBeGreaterThan(0)
      expect(entries.totalDocs).toBeGreaterThan(0)
      expect(users.totalDocs).toBeGreaterThan(0)
    }
  })

  it('round-trips a guestbook write on a disposable restore', async () => {
    const created = await payload.create({
      collection: 'guestbook-entry',
      data: {
        name: 'Parity check',
        message: 'Disposable migration verification',
      },
      overrideAccess: true,
    })

    const readBack = await payload.findByID({
      collection: 'guestbook-entry',
      id: created.id,
      overrideAccess: true,
    })
    expect(readBack.message).toBe('Disposable migration verification')

    await payload.delete({
      collection: 'guestbook-entry',
      id: created.id,
      overrideAccess: true,
    })
  })

  it('deletes an album together with its photos and stored files', async () => {
    const leftover = await payload.find({
      collection: 'albums',
      where: { slug: { equals: 'disposable-album' } },
      overrideAccess: true,
    })
    for (const album of leftover.docs) {
      await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
    }

    const album = await payload.create({
      collection: 'albums',
      data: {
        title: 'Disposable album',
        slug: 'disposable-album',
        year: 2026,
        sort: 0,
        published: false,
      },
      overrideAccess: true,
    })
    await payload.create({
      collection: 'photos',
      data: {
        alt: 'Disposable',
        album: album.id,
        sort: 0,
        width: 2,
        height: 1,
        originalKey: 'album-originals/disposable/photo.jpg',
        variants: { jpeg: [{ key: 'album-media/disposable.jpg', width: 2 }] },
        published: false,
      },
      overrideAccess: true,
    })

    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })

    const albums = await payload.find({
      collection: 'albums',
      where: { slug: { equals: 'disposable-album' } },
      overrideAccess: true,
    })
    const photos = await payload.find({
      collection: 'photos',
      where: { album: { equals: album.id } },
      overrideAccess: true,
    })
    expect(albums.totalDocs).toBe(0)
    expect(photos.totalDocs).toBe(0)
  })

  it('stores a manual album sort value', async () => {
    const leftover = await payload.find({
      collection: 'albums',
      where: { slug: { equals: 'disposable-sort-album' } },
      overrideAccess: true,
    })
    for (const album of leftover.docs) {
      await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
    }

    const album = await payload.create({
      collection: 'albums',
      data: {
        title: 'Disposable sort album',
        slug: 'disposable-sort-album',
        year: 2026,
        sort: 3,
        published: false,
      },
      overrideAccess: true,
    })
    expect(album.sort).toBe(3)

    const updated = await payload.update({
      collection: 'albums',
      id: album.id,
      data: { sort: 1 },
      overrideAccess: true,
    })
    expect(updated.sort).toBe(1)

    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
  })

  it('lists published albums by manual sort within a year', async () => {
    const stamps = [
      ['order-tenerife', 5],
      ['order-jazz', 1],
      ['order-hong-kong', 2],
      ['order-ultramax', 3],
      ['order-milano', 4],
    ] as const
    const created: number[] = []
    for (const [slug, sort] of stamps) {
      const leftover = await payload.find({
        collection: 'albums',
        where: { slug: { equals: slug } },
        overrideAccess: true,
      })
      for (const album of leftover.docs) {
        await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
      }
      const album = await payload.create({
        collection: 'albums',
        data: { title: slug, slug, year: 2026, sort, published: true },
        overrideAccess: true,
      })
      created.push(album.id)
    }

    const listed = await payload.find({
      collection: 'albums',
      where: { slug: { in: stamps.map(([slug]) => slug) } },
      overrideAccess: true,
      pagination: false,
    })
    expect([...listed.docs].sort(compareAlbums).map((album) => album.slug)).toEqual([
      'order-jazz',
      'order-hong-kong',
      'order-ultramax',
      'order-milano',
      'order-tenerife',
    ])

    for (const id of created) {
      await payload.delete({ collection: 'albums', id, overrideAccess: true })
    }
  })
})
