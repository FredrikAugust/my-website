import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { compareAlbums } from '../../src/lib/albums/order'
import { bearerAuthorized } from '../../src/lib/albums/token'
import { classifyFiles, isImageFile, slugify } from '../../src/lib/albums/shared'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

describe('album upload rules', () => {
  it('skips files that are not photos and names the album after the folder', () => {
    const classified = classifyFiles([
      { name: 'IMG_4412.JPG', type: 'image/jpeg', relativePath: 'Burcei/morning/IMG_4412.JPG' },
      { name: 'notes.txt', type: 'text/plain', relativePath: 'Burcei/notes.txt' },
      { name: '.DS_Store', relativePath: 'Burcei/.DS_Store' },
      { name: 'shot.png', type: 'image/png', relativePath: 'Burcei/evening/shot.png' },
      { name: 'icon.svg', type: 'image/svg+xml', relativePath: 'Burcei/icon.svg' },
    ])

    expect(classified.root).toBe('Burcei')
    expect(classified.photos.map((photo) => photo.name)).toEqual(['IMG_4412.JPG', 'shot.png'])
    expect(classified.skipped).toEqual(['notes.txt', '.DS_Store', 'icon.svg'])
    expect(classified.folders.get('morning')).toBe(1)
    expect(classified.folders.get('evening')).toBe(1)
  })

  it('slugifies titles without treating them as photo files', () => {
    expect(slugify("From a getaway to Sant'Antioco")).toBe('from-a-getaway-to-sant-antioco')
    expect(isImageFile('notes.txt', 'text/plain')).toBe(false)
    expect(isImageFile('IMG_1.HEIC', '')).toBe(true)
  })

  it('rejects a missing or mismatched upload token', () => {
    process.env.FREDERIK_UPLOAD_TOKEN = 'local-test-token'
    expect(bearerAuthorized(null)).toBe(false)
    expect(bearerAuthorized('Bearer ')).toBe(false)
    expect(bearerAuthorized('Bearer wrong')).toBe(false)
    expect(bearerAuthorized('Bearer local-test-token')).toBe(true)
    delete process.env.FREDERIK_UPLOAD_TOKEN
    expect(bearerAuthorized('Bearer local-test-token')).toBe(false)
  })

  it('does not seed albums or photos', () => {
    const seed = readFileSync(path.join(root, 'src/seed.ts'), 'utf8')
    expect(seed).not.toContain("collection: 'albums'")
    expect(seed).not.toContain("collection: 'photos'")

    const migrations = readdirSync(path.join(root, 'src/migrations')).filter((name) =>
      name.endsWith('.ts'),
    )
    for (const name of migrations) {
      const source = readFileSync(path.join(root, 'src/migrations', name), 'utf8')
      expect(source.toLowerCase()).not.toContain('insert into `albums`')
      expect(source.toLowerCase()).not.toContain('insert into `photos`')
      expect(source.toLowerCase()).not.toContain('insert into `comments`')
      expect(source.toLowerCase()).not.toContain('insert into `guestbook_entry`')
      expect(source.toLowerCase()).not.toContain('insert into `likes`')
      expect(source).not.toContain('placeholder')
      if (
        name.includes('comments') ||
        name.includes('albums_and_photos') ||
        name.includes('likes')
      ) {
        expect(source).toContain('IF NOT EXISTS')
      }
    }
  })
})

describe('album list order', () => {
  it('sorts by year, then manual sort, then newest createdAt', () => {
    const albums = [
      {
        slug: 'viajecito-a-tenerife',
        year: 2026,
        sort: 5,
        createdAt: '2026-12-20T00:00:00.000Z',
      },
      {
        slug: 'jazz-hands',
        year: 2026,
        sort: 1,
        createdAt: '2026-10-01T00:00:00.000Z',
      },
      {
        slug: 'older-year',
        year: 2025,
        sort: 1,
        createdAt: '2025-12-31T00:00:00.000Z',
      },
      {
        slug: 'hong-kong-but-mostly-during-daytime',
        year: 2026,
        sort: 2,
        createdAt: '2026-11-01T00:00:00.000Z',
      },
      {
        slug: 'new-upload',
        year: 2026,
        sort: 0,
        createdAt: '2026-12-24T00:00:00.000Z',
      },
      {
        slug: 'dipping-my-toes-in-ultramax',
        year: 2026,
        sort: 3,
        createdAt: '2026-11-15T00:00:00.000Z',
      },
      {
        slug: 'older-upload',
        year: 2026,
        sort: 0,
        createdAt: '2026-12-01T00:00:00.000Z',
      },
      {
        slug: 'visiting-a-friend-in-milano-2',
        year: 2026,
        sort: 4,
        createdAt: '2026-12-10T00:00:00.000Z',
      },
    ]

    expect([...albums].sort(compareAlbums).map((album) => album.slug)).toEqual([
      'new-upload',
      'older-upload',
      'jazz-hands',
      'hong-kong-but-mostly-during-daytime',
      'dipping-my-toes-in-ultramax',
      'visiting-a-friend-in-milano-2',
      'viajecito-a-tenerife',
      'older-year',
    ])
  })

  it('backfills the current 2026 albums into the requested order', () => {
    const source = readFileSync(
      path.join(root, 'src/migrations/20261225_221000_album_sort.ts'),
      'utf8',
    )
    expect(source).toContain('ADD \\`sort\\`')
    expect(source).toContain("\\`sort\\` = 1 WHERE \\`slug\\` = 'jazz-hands'")
    expect(source).toContain(
      "\\`sort\\` = 2 WHERE \\`slug\\` = 'hong-kong-but-mostly-during-daytime'",
    )
    expect(source).toContain("\\`sort\\` = 3 WHERE \\`slug\\` = 'dipping-my-toes-in-ultramax'")
    expect(source).toContain("\\`sort\\` = 4 WHERE \\`slug\\` = 'visiting-a-friend-in-milano-2'")
    expect(source).toContain("\\`sort\\` = 5 WHERE \\`slug\\` = 'viajecito-a-tenerife'")
  })
})
