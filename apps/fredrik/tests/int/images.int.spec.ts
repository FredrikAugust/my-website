import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import exifr from 'exifr'
import sharp from 'sharp'
import { afterEach, describe, expect, it } from 'vitest'
import { processImage } from '../../src/lib/albums/process-image'
import { getObject, putObject, publicUrl } from '../../src/lib/albums/storage'

const previousRoot = process.env.MEDIA_ROOT
const previousBucket = process.env.S3_BUCKET

async function jpegWithExif() {
  const base = await sharp({
    create: { width: 800, height: 400, channels: 3, background: { r: 180, g: 40, b: 30 } },
  })
    .jpeg()
    .toBuffer()

  try {
    return await sharp(base)
      .withMetadata({
        exif: {
          IFD0: { Make: 'Test', Model: 'Camera' },
          GPS: {
            GPSLatitudeRef: 'N',
            GPSLatitude: [39, 1],
            GPSLongitudeRef: 'E',
            GPSLongitude: [9, 1],
          },
        } as never,
      })
      .jpeg()
      .toBuffer()
  } catch {
    return sharp(base)
      .withMetadata({ exif: { IFD0: { Make: 'Test', Model: 'Camera' } } })
      .jpeg()
      .toBuffer()
  }
}

describe('photo variants', () => {
  afterEach(() => {
    if (previousRoot === undefined) delete process.env.MEDIA_ROOT
    else process.env.MEDIA_ROOT = previousRoot
    if (previousBucket === undefined) delete process.env.S3_BUCKET
    else process.env.S3_BUCKET = previousBucket
  })

  it('makes web sizes, strips metadata, and keeps a blur', async () => {
    const input = await jpegWithExif()
    const sourceExif = await exifr.parse(input, { gps: true }).catch(() => null)
    const processed = await processImage(input)

    expect(processed.width).toBe(800)
    expect(processed.height).toBe(400)
    expect(processed.blurDataURL.startsWith('data:image/webp;base64,')).toBe(true)
    expect(processed.dominantColor).toMatch(/^rgb\(/)
    const widths = [...new Set(processed.variants.map((variant) => variant.width))].sort(
      (a, b) => a - b,
    )
    expect(widths).toEqual([400, 640])
    expect(new Set(processed.variants.map((variant) => variant.format))).toEqual(
      new Set(['avif', 'webp', 'jpeg']),
    )

    for (const variant of processed.variants) {
      const meta = await sharp(variant.buffer).metadata()
      expect(meta.exif).toBeUndefined()
      const parsed = await exifr.parse(variant.buffer, { gps: true }).catch(() => null)
      expect(parsed?.latitude).toBeUndefined()
      expect(parsed?.longitude).toBeUndefined()
    }

    if (sourceExif && (sourceExif.latitude != null || sourceExif.Make)) {
      expect(processed.camera).toContain('Test')
    }
    expect(processed.hadGps).toBe(Boolean(sourceExif?.latitude != null))
  })

  it('stores a public variant locally and does not publish it under the original prefix', async () => {
    delete process.env.S3_BUCKET
    const dir = await mkdtemp(path.join(tmpdir(), 'fredrik-media-'))
    process.env.MEDIA_ROOT = dir
    try {
      await putObject('album-media/example.jpg', Buffer.from('jpeg-bytes'), 'image/jpeg')
      const stored = await getObject('album-media/example.jpg')
      expect(stored.toString()).toBe('jpeg-bytes')
      expect(publicUrl('album-media/example.jpg')).toBe('/media/album-media/example.jpg')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
