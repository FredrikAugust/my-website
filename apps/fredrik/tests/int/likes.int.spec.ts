import { getLikeState, toggleLike } from '../../src/lib/likes/service'
import { hashIp, resetLikeRateLimit } from '../../src/lib/likes/validate'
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

  it('deduplicates album and photo likes by browser and IP', async () => {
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

    const photoLike = await toggleLike(payload, {
      target: 'photo',
      targetId: photo.id,
      visitorId: 'visitor-a',
      ip: '203.0.113.21',
    })
    expect(photoLike).toEqual({ count: 1, liked: true })
    const photoState = await getLikeState(payload, {
      target: 'photo',
      targetId: photo.id,
      visitorId: 'visitor-a',
      ip: '203.0.113.21',
    })
    expect(photoState.liked).toBe(true)
    expect(hashIp('203.0.113.21')).toHaveLength(64)

    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
  })
})
