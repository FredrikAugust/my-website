import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import config from '../../src/payload.config'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { discardDraft } from '../../src/lib/albums/service'
import { objectExists, putObject } from '../../src/lib/albums/storage'

let payload: Payload
const previousRoot = process.env.MEDIA_ROOT
const previousBucket = process.env.S3_BUCKET
let mediaDir = ''

async function removeAlbum(slug: string) {
  const leftover = await payload.find({
    collection: 'albums',
    where: { slug: { equals: slug } },
    overrideAccess: true,
  })
  for (const album of leftover.docs) {
    await payload.delete({ collection: 'albums', id: album.id, overrideAccess: true })
  }
}

async function createAlbum(slug: string, published: boolean) {
  await removeAlbum(slug)
  return payload.create({
    collection: 'albums',
    data: { title: slug, slug, year: 2026, sort: 0, published },
    overrideAccess: true,
  })
}

async function createPhoto(input: {
  albumId: number
  originalKey: string
  variantKey: string
  published: boolean
}) {
  await putObject(input.originalKey, Buffer.from(`original:${input.originalKey}`), 'image/jpeg')
  await putObject(input.variantKey, Buffer.from(`variant:${input.variantKey}`), 'image/jpeg')
  return payload.create({
    collection: 'photos',
    data: {
      alt: input.originalKey,
      album: input.albumId,
      sort: 0,
      width: 2,
      height: 1,
      originalKey: input.originalKey,
      originalFilename: path.basename(input.originalKey),
      variants: {
        jpeg: [{ key: input.variantKey, width: 2, height: 1, url: `/media/${input.variantKey}` }],
      },
      published: input.published,
    },
    overrideAccess: true,
  })
}

describe('shared photo storage', () => {
  beforeAll(async () => {
    delete process.env.S3_BUCKET
    mediaDir = await mkdtemp(path.join(tmpdir(), 'fredrik-shared-media-'))
    process.env.MEDIA_ROOT = mediaDir
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    await payload.destroy()
    await rm(mediaDir, { recursive: true, force: true })
    if (previousRoot === undefined) delete process.env.MEDIA_ROOT
    else process.env.MEDIA_ROOT = previousRoot
    if (previousBucket === undefined) delete process.env.S3_BUCKET
    else process.env.S3_BUCKET = previousBucket
  })

  it('keeps variant objects that another photo still references', async () => {
    const shared = 'album-media/shared-duplicate.jpg'
    const first = await createAlbum('shared-storage-a', true)
    const second = await createAlbum('shared-storage-b', true)
    const kept = await createPhoto({
      albumId: first.id,
      originalKey: 'album-originals/shared-a/kept.jpg',
      variantKey: shared,
      published: true,
    })
    const removed = await createPhoto({
      albumId: second.id,
      originalKey: 'album-originals/shared-b/removed.jpg',
      variantKey: shared,
      published: true,
    })

    await payload.delete({ collection: 'photos', id: removed.id, overrideAccess: true })

    expect(await objectExists(shared)).toBe(true)
    expect(await objectExists('album-originals/shared-b/removed.jpg')).toBe(false)
    expect(await objectExists('album-originals/shared-a/kept.jpg')).toBe(true)

    await payload.delete({ collection: 'albums', id: second.id, overrideAccess: true })
    expect(await objectExists(shared)).toBe(true)

    await payload.delete({ collection: 'photos', id: kept.id, overrideAccess: true })
    expect(await objectExists(shared)).toBe(false)

    await payload.delete({ collection: 'albums', id: first.id, overrideAccess: true })
  })

  it('does not drop shared variants when a draft album is discarded', async () => {
    const shared = 'album-media/shared-draft.jpg'
    const published = await createAlbum('shared-storage-published', true)
    const draft = await createAlbum('shared-storage-draft', false)
    await createPhoto({
      albumId: published.id,
      originalKey: 'album-originals/shared-published/kept.jpg',
      variantKey: shared,
      published: true,
    })
    await createPhoto({
      albumId: draft.id,
      originalKey: 'album-originals/shared-draft/draft.jpg',
      variantKey: shared,
      published: false,
    })

    await discardDraft(payload, draft.id)

    expect(await objectExists(shared)).toBe(true)
    expect(await objectExists('album-originals/shared-draft/draft.jpg')).toBe(false)
    expect(await objectExists('album-originals/shared-published/kept.jpg')).toBe(true)

    await payload.delete({ collection: 'albums', id: published.id, overrideAccess: true })
    expect(await objectExists(shared)).toBe(false)
  })
})
