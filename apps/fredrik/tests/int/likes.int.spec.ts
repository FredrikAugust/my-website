import { getLikeState, toggleLike } from '../../src/lib/likes/service'
import { hashIp, parseLikeTarget, resetLikeRateLimit } from '../../src/lib/likes/validate'
import config from '../../src/payload.config'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let payload: Payload

describe('quiet likes', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  beforeEach(() => {
    resetLikeRateLimit()
  })

  it('accepts album likes and rejects photo likes', () => {
    expect(parseLikeTarget('album')).toBe('album')
    expect(() => parseLikeTarget('photo')).toThrow('Invalid target')
  })

  it('deduplicates album likes by browser and IP', async () => {
    const album = await payload.create({
      collection: 'albums',
      data: { title: 'Like album', slug: 'like-album', year: 2026, sort: 0, published: true },
      overrideAccess: true,
    })
    const photo = await payload.create({
      collection: 'photos',
      data: {
        alt: 'Liked photo',
        album: album.id,
        sort: 0,
        width: 2,
        height: 1,
        published: true,
        variants: { jpeg: [{ url: '/media/like.jpg', width: 2, height: 1, key: 'like.jpg' }] },
      },
      overrideAccess: true,
    })

    const first = await toggleLike(payload, {
      target: 'album',
      targetId: album.id,
      visitorId: 'visitor-a',
      ip: '203.0.113.20',
    })
    expect(first).toEqual({ count: 1, liked: true })

    const sameBrowser = await toggleLike(payload, {
      target: 'album',
      targetId: album.id,
      visitorId: 'visitor-a',
      ip: '203.0.113.20',
    })
    expect(sameBrowser).toEqual({ count: 0, liked: false })

    await toggleLike(payload, {
      target: 'album',
      targetId: album.id,
      visitorId: 'visitor-a',
      ip: '203.0.113.20',
    })
    const sameIp = await toggleLike(payload, {
      target: 'album',
      targetId: album.id,
      visitorId: 'visitor-b',
      ip: '203.0.113.20',
    })
    expect(sameIp).toEqual({ count: 1, liked: true })

    await expect(
      toggleLike(payload, {
        target: 'photo',
        targetId: photo.id,
        visitorId: 'visitor-a',
        ip: '203.0.113.21',
      }),
    ).rejects.toThrow('Invalid target')
    await expect(
      getLikeState(payload, {
        target: 'photo',
        targetId: photo.id,
        visitorId: 'visitor-a',
        ip: '203.0.113.21',
      }),
    ).rejects.toThrow('Invalid target')
    expect(hashIp('203.0.113.21')).toHaveLength(64)

    const leftover = await payload.create({
      collection: 'likes',
      data: {
        target: 'photo',
        photo: photo.id,
        visitorId: 'visitor-legacy',
        ipHash: hashIp('203.0.113.22'),
      },
      overrideAccess: true,
    })
    const stored = await payload.findByID({
      collection: 'likes',
      id: leftover.id,
      overrideAccess: true,
    })
    expect(stored.target).toBe('photo')
    expect(typeof stored.photo === 'object' ? stored.photo?.id : stored.photo).toBe(photo.id)

    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
    const remaining = await payload.find({
      collection: 'likes',
      where: { id: { equals: leftover.id } },
      overrideAccess: true,
    })
    expect(remaining.totalDocs).toBe(0)
  })
})
