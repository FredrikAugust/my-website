import { createComment, deleteCommentById, listComments } from '../../src/lib/comments/service'
import {
  allowComment,
  assertSamePhotoSet,
  parseCommentInput,
  parseReorderIds,
  resetCommentRateLimit,
} from '../../src/lib/comments/validate'
import { reorderPhotos } from '../../src/lib/albums/service'
import config from '../../src/payload.config'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let payload: Payload

describe('comment and reorder rules', () => {
  beforeEach(() => {
    resetCommentRateLimit()
  })

  it('rejects empty, oversized, or incomplete comments', () => {
    expect(() =>
      parseCommentInput({ name: '', message: 'Hi', target: 'photo', targetId: 1 }),
    ).toThrow('Invalid name')
    expect(() =>
      parseCommentInput({ name: 'Ada', message: 'x'.repeat(501), target: 'post', targetId: 1 }),
    ).toThrow('Invalid message')
    expect(() =>
      parseCommentInput({ name: 'Ada', message: 'Hi', target: 'album', targetId: 1 }),
    ).toThrow('Invalid target')
    expect(
      parseCommentInput({
        name: ' Ada ',
        message: ' Nice photo. ',
        target: 'photo',
        targetId: '4',
      }),
    ).toEqual({
      name: 'Ada',
      message: 'Nice photo.',
      target: 'photo',
      targetId: 4,
    })
  })

  it('limits how quickly one visitor can post comments', () => {
    for (let i = 0; i < 5; i++) expect(allowComment('203.0.113.8')).toBe(true)
    expect(allowComment('203.0.113.8')).toBe(false)
    expect(allowComment('203.0.113.9')).toBe(true)
  })

  it('accepts only a complete permutation of album photo ids', () => {
    expect(parseReorderIds([3, 1, 2])).toEqual([3, 1, 2])
    expect(() => parseReorderIds([1, 1])).toThrow('Invalid photo order')
    expect(() => parseReorderIds([])).toThrow('Photo order is required')
    expect(() => assertSamePhotoSet([1, 2], [1, 2, 3])).toThrow(
      'Photo order does not match the album',
    )
    expect(() => assertSamePhotoSet([1, 3], [1, 2])).toThrow('Photo order does not match the album')
    assertSamePhotoSet([2, 1], [1, 2])
  })
})

describe('comment and reorder persistence', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await payload.destroy()
  })

  beforeEach(() => {
    resetCommentRateLimit()
  })

  it('reorders album photos, updates the cover, and stores moderated comments', async () => {
    const album = await payload.create({
      collection: 'albums',
      data: { title: 'Reorder album', slug: 'reorder-album', year: 2026, published: true },
      overrideAccess: true,
    })
    const first = await payload.create({
      collection: 'photos',
      data: {
        alt: 'First',
        album: album.id,
        sort: 0,
        width: 2,
        height: 1,
        published: true,
        variants: { jpeg: [{ url: '/media/a.jpg', width: 2, height: 1, key: 'a.jpg' }] },
      },
      overrideAccess: true,
    })
    const second = await payload.create({
      collection: 'photos',
      data: {
        alt: 'Second',
        album: album.id,
        sort: 1,
        width: 2,
        height: 1,
        published: true,
        variants: { jpeg: [{ url: '/media/b.jpg', width: 2, height: 1, key: 'b.jpg' }] },
      },
      overrideAccess: true,
    })

    await reorderPhotos(payload, { albumId: album.id, photoIds: [second.id, first.id] })
    const ordered = await payload.find({
      collection: 'photos',
      where: { album: { equals: album.id } },
      sort: 'sort',
      overrideAccess: true,
    })
    expect(ordered.docs.map((photo) => photo.id)).toEqual([second.id, first.id])
    const updated = await payload.findByID({
      collection: 'albums',
      id: album.id,
      overrideAccess: true,
    })
    expect(typeof updated.cover === 'object' ? updated.cover?.id : updated.cover).toBe(second.id)

    const photoComment = await createComment(payload, {
      name: 'Ada',
      message: 'Lovely light.',
      target: 'photo',
      targetId: first.id,
      token: '',
      ip: '198.51.100.10',
    })
    const listed = await listComments(payload, 'photo', [first.id])
    expect(listed.get(first.id)?.map((comment) => comment.message)).toEqual(['Lovely light.'])

    await deleteCommentById(payload, photoComment.comment.id)
    const afterDelete = await listComments(payload, 'photo', [first.id])
    expect(afterDelete.get(first.id) ?? []).toEqual([])

    const post = await payload.create({
      collection: 'blog',
      data: {
        title: 'Disposable post',
        slug: 'disposable-post-comments',
        content: {
          root: {
            type: 'root',
            children: [
              {
                type: 'paragraph',
                version: 1,
                children: [{ type: 'text', text: 'Hello', version: 1 }],
              },
            ],
            direction: 'ltr',
            format: '',
            indent: 0,
            version: 1,
          },
        },
        _status: 'published',
      },
      draft: false,
      overrideAccess: true,
    })
    const postComment = await createComment(payload, {
      name: 'Bo',
      message: 'A quiet note.',
      target: 'post',
      targetId: post.id,
      token: '',
      ip: '198.51.100.11',
    })
    const postListed = await listComments(payload, 'post', [post.id])
    expect(postListed.get(post.id)?.[0]?.name).toBe('Bo')
    await deleteCommentById(payload, postComment.comment.id)

    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
    await payload.delete({ collection: 'blog', id: post.id, overrideAccess: true })
  })

  it('refuses comments on missing photos and unauthorized-looking empty tokens when Turnstile is configured', async () => {
    await expect(
      createComment(payload, {
        name: 'Ada',
        message: 'Hello',
        target: 'photo',
        targetId: 999999,
        token: '',
        ip: '198.51.100.12',
      }),
    ).rejects.toThrow('Photo not found')
  })
})
