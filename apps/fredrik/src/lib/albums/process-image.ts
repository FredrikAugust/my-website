import os from 'node:os'
import exifr from 'exifr'
import sharp, { type Sharp } from 'sharp'
import { mapLimit } from './pool'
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
// Same quality target as effort 4. Effort only changes how long the encoder searches.
const AVIF_EFFORT = 2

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

function encodeParallelism() {
  const cores =
    typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length
  return Math.max(1, Math.min(2, cores))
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
  if (format === 'avif')
    return pipeline.avif({ quality: QUALITY.avif, effort: AVIF_EFFORT }).toBuffer()
  if (format === 'webp') return pipeline.webp({ quality: QUALITY.webp }).toBuffer()
  return pipeline.jpeg({ quality: QUALITY.jpeg, mozjpeg: true }).toBuffer()
}

export async function processImage(input: Buffer): Promise<ProcessedImage> {
  const exifPromise = readExif(input)
  const decoded = await sharp(input, { failOn: 'none' })
    .rotate()
    .toColorspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const width = decoded.info.width
  const height = decoded.info.height
  const channels = decoded.info.channels
  if (!width || !height || !channels) throw new Error('Could not read the photo')

  const raw = { width, height, channels }
  const landscape = width >= height
  const resized = await mapLimit(
    longEdgeTargets(width, height),
    encodeParallelism(),
    async (target) => {
      const sample = await sharp(decoded.data, { raw })
        .resize(
          landscape
            ? { width: target, withoutEnlargement: true }
            : { height: target, withoutEnlargement: true },
        )
        .raw()
        .toBuffer({ resolveWithObject: true })
      if (!sample.info.width || !sample.info.height || !sample.info.channels) {
        throw new Error('Could not resize the photo')
      }
      return {
        width: sample.info.width,
        height: sample.info.height,
        channels: sample.info.channels,
        data: sample.data,
      }
    },
  )

  const jobs = resized.flatMap((sample) =>
    FORMATS.map((format) => ({
      format,
      width: sample.width,
      height: sample.height,
      channels: sample.channels,
      data: sample.data,
    })),
  )

  const [variants, blur, stats, exif] = await Promise.all([
    mapLimit(jobs, encodeParallelism(), async (job) => ({
      format: job.format,
      width: job.width,
      height: job.height,
      buffer: await encode(
        sharp(job.data, {
          raw: { width: job.width, height: job.height, channels: job.channels },
        }),
        job.format,
      ),
    })),
    sharp(decoded.data, { raw })
      .resize({ width: 16, withoutEnlargement: true })
      .blur(2)
      .webp({ quality: 40 })
      .toBuffer(),
    sharp(decoded.data, { raw }).stats(),
    exifPromise,
  ])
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
