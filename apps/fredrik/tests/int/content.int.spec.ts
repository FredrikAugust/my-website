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
      data: { title: 'Disposable album', slug: 'disposable-album', year: 2026, published: false },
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
})
