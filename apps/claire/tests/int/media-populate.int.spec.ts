import { createClient } from '@libsql/client'
import config from '@/payload.config'
import { type Payload, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { defaultMediaAlt } from '@/lib/mediaAlt'
import { MEDIA_PREFIX } from '@/lib/mediaStorage'

const OBJECT_KEY = '07e1b5a2-dd31-4a8b-b300-cb93bb151ecb'
const KEYED_FILENAME = 'populate-keyed-rainstill.jpg'
const LEGACY_FILENAME = 'populate-legacy-still.jpg'
const FILM_SLUG = 'populate-media-url-film'

let payload: Payload
const db = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:./data/claire.db',
})

const description = {
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [{ type: 'text', text: 'populate regression', version: 1 }],
        version: 1,
      },
    ],
    direction: null,
    format: '' as const,
    indent: 0,
    version: 1,
  },
}

async function insertMedia(options: { alt: string; filename: string; objectKey?: string | null }) {
  const now = new Date().toISOString()
  await db.execute({
    sql: `INSERT INTO media (alt, prefix, _objectkey, updated_at, created_at, filename, mime_type, filesize, width, height)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      options.alt,
      MEDIA_PREFIX,
      options.objectKey ?? null,
      now,
      now,
      options.filename,
      'image/jpeg',
      128,
      16,
      9,
    ],
  })
  const result = await db.execute({
    sql: 'SELECT id FROM media WHERE filename = ?',
    args: [options.filename],
  })
  return Number(result.rows[0]?.id)
}

describe('populated media URLs', () => {
  let keyedId = 0
  let legacyId = 0
  let filmId = 0

  beforeAll(async () => {
    payload = await getPayload({ config })
    keyedId = await insertMedia({
      alt: 'keyed still',
      filename: KEYED_FILENAME,
      objectKey: OBJECT_KEY,
    })
    legacyId = await insertMedia({
      alt: 'legacy still',
      filename: LEGACY_FILENAME,
    })
    const film = await payload.create({
      collection: 'films',
      draft: true,
      data: {
        title: 'Populate media URL film',
        slug: FILM_SLUG,
        year: 2026,
        description,
        heroImage: keyedId,
        thumbnailImage: keyedId,
        videoPoster: legacyId,
        _status: 'draft',
      },
    })
    filmId = film.id
  })

  afterAll(async () => {
    if (filmId) {
      await db.execute({ sql: 'DELETE FROM films WHERE id = ?', args: [filmId] })
    }
    if (keyedId) {
      await db.execute({ sql: 'DELETE FROM media WHERE id = ?', args: [keyedId] })
    }
    if (legacyId) {
      await db.execute({ sql: 'DELETE FROM media WHERE id = ?', args: [legacyId] })
    }
    await payload.destroy()
  })

  it('keeps the object-key folder when media is populated through a relationship', async () => {
    const keyed = await payload.findByID({ collection: 'media', id: keyedId, depth: 0 })
    expect(keyed._objectKey).toBe(OBJECT_KEY)
    expect(keyed.url).toBe(
      `https://media.clairefoody.com/${MEDIA_PREFIX}/${OBJECT_KEY}/${KEYED_FILENAME}`,
    )

    const film = await payload.findByID({
      collection: 'films',
      id: filmId,
      depth: 1,
      draft: true,
    })
    const hero = film.heroImage
    expect(hero).toEqual(
      expect.objectContaining({
        id: keyedId,
        filename: KEYED_FILENAME,
        url: `https://media.clairefoody.com/${MEDIA_PREFIX}/${OBJECT_KEY}/${KEYED_FILENAME}`,
      }),
    )
  })

  it('keeps the legacy path when populated media has no object key', async () => {
    const legacy = await payload.findByID({ collection: 'media', id: legacyId, depth: 0 })
    expect(legacy._objectKey ?? null).toBeNull()
    expect(legacy.url).toBe(`https://media.clairefoody.com/${MEDIA_PREFIX}/${LEGACY_FILENAME}`)

    const film = await payload.findByID({
      collection: 'films',
      id: filmId,
      depth: 1,
      draft: true,
    })
    expect(film.videoPoster).toEqual(
      expect.objectContaining({
        id: legacyId,
        filename: LEGACY_FILENAME,
        url: `https://media.clairefoody.com/${MEDIA_PREFIX}/${LEGACY_FILENAME}`,
      }),
    )
  })
})

describe('media alt default', () => {
  it('uses the filename when alt is empty and keeps a provided alt', () => {
    expect(defaultMediaAlt('', 'Sluitingstijd_Compact.mp4')).toBe('Sluitingstijd_Compact.mp4')
    expect(defaultMediaAlt('   ', 'RAINSTILL.jpg')).toBe('RAINSTILL.jpg')
    expect(defaultMediaAlt('cover photo.jpg', 'RAINSTILL.jpg')).toBe('cover photo.jpg')
  })
})
