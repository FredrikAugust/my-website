import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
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
