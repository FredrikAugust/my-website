import exifr from 'exifr'
import sharp, { type Sharp } from 'sharp'
import { FORMATS, WIDTHS, type ImageFormat } from './shared'

export type ProcessedVariant = {
  format: ImageFormat
  width: number
  height: number
  buffer: Buffer
}

export type ProcessedImage = {
  width: number
  height: number
  hadGps: boolean
  camera?: string
  lens?: string
  takenAt?: string
  blurDataURL: string
  dominantColor: string
  variants: ProcessedVariant[]
}

const QUALITY: Record<ImageFormat, number> = { avif: 50, webp: 74, jpeg: 80 }

function longEdgeTargets(width: number, height: number) {
  const longEdge = Math.max(width, height)
  const targets = WIDTHS.filter((size) => size <= longEdge)
  if (targets.length === 0) return [longEdge]
  return [...targets]
}

function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function takenAtFrom(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString()
  if (typeof value === 'string') {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date.toISOString()
  }
  return undefined
}

async function readExif(input: Buffer) {
  try {
    const parsed = await exifr.parse(input, { gps: true, reviveValues: true })
    if (!parsed || typeof parsed !== 'object') return { hadGps: false }
    const record = parsed as Record<string, unknown>
    const make = text(record.Make)
    const model = text(record.Model)
    const camera = [make, model].filter(Boolean).join(' ') || undefined
    return {
      hadGps: record.latitude != null || record.longitude != null,
      camera,
      lens: text(record.LensModel),
      takenAt: takenAtFrom(record.DateTimeOriginal) ?? takenAtFrom(record.CreateDate),
    }
  } catch {
    return { hadGps: false }
  }
}

async function encode(pipeline: Sharp, format: ImageFormat) {
  if (format === 'avif') return pipeline.avif({ quality: QUALITY.avif, effort: 4 }).toBuffer()
  if (format === 'webp') return pipeline.webp({ quality: QUALITY.webp }).toBuffer()
  return pipeline.jpeg({ quality: QUALITY.jpeg, mozjpeg: true }).toBuffer()
}

export async function processImage(input: Buffer): Promise<ProcessedImage> {
  const exif = await readExif(input)
  const oriented = sharp(input, { failOn: 'none' }).rotate().toColorspace('srgb')
  const base = await oriented.toBuffer({ resolveWithObject: true })
  const width = base.info.width
  const height = base.info.height
  if (!width || !height) throw new Error('Could not read the photo')

  const landscape = width >= height
  const variants: ProcessedVariant[] = []
  for (const target of longEdgeTargets(width, height)) {
    const resized = sharp(base.data).resize(
      landscape
        ? { width: target, withoutEnlargement: true }
        : { height: target, withoutEnlargement: true },
    )
    const sample = await resized.toBuffer({ resolveWithObject: true })
    for (const format of FORMATS) {
      const buffer = await encode(sharp(sample.data), format)
      variants.push({
        format,
        width: sample.info.width,
        height: sample.info.height,
        buffer,
      })
    }
  }

  const blur = await sharp(base.data)
    .resize({ width: 16, withoutEnlargement: true })
    .blur(2)
    .webp({ quality: 40 })
    .toBuffer()
  const stats = await sharp(base.data).stats()
  const { r, g, b } = stats.dominant

  return {
    width,
    height,
    hadGps: exif.hadGps,
    camera: exif.camera,
    lens: exif.lens,
    takenAt: exif.takenAt,
    blurDataURL: `data:image/webp;base64,${blur.toString('base64')}`,
    dominantColor: `rgb(${r}, ${g}, ${b})`,
    variants,
  }
}
