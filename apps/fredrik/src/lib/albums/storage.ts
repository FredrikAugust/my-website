import { createHash, randomBytes } from 'node:crypto'
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { IMMUTABLE_MEDIA_CACHE } from '../r2Cache'

const SAFE_KEY = /^[a-zA-Z0-9._/-]+$/

export function r2Enabled() {
  return Boolean(
    process.env.S3_BUCKET &&
    process.env.S3_ENDPOINT &&
    process.env.S3_ACCESS_KEY_ID &&
    process.env.S3_SECRET_ACCESS_KEY,
  )
}

export function mediaRoot() {
  return process.env.MEDIA_ROOT
    ? path.resolve(process.env.MEDIA_ROOT)
    : path.resolve(process.cwd(), 'data/media')
}

export function assertSafeKey(key: string) {
  if (!key || key.includes('..') || key.startsWith('/') || !SAFE_KEY.test(key)) {
    throw new Error('Unsafe storage key')
  }
}

let s3: S3Client | undefined

function client() {
  if (!s3) {
    s3 = new S3Client({
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
      endpoint: process.env.S3_ENDPOINT,
      forcePathStyle: true,
      region: process.env.S3_REGION || 'auto',
    })
  }
  return s3
}

export function publicUrl(key: string) {
  assertSafeKey(key)
  if (r2Enabled() && process.env.S3_PUBLIC_URL) {
    const base = process.env.S3_PUBLIC_URL.replace(/\/$/, '')
    return `${base}/${key.split('/').map(encodeURIComponent).join('/')}`
  }
  return `/media/${key.split('/').map(encodeURIComponent).join('/')}`
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  assertSafeKey(key)
  if (r2Enabled()) {
    await client().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
        CacheControl: IMMUTABLE_MEDIA_CACHE,
      }),
    )
    return
  }
  const file = path.join(mediaRoot(), key)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, body)
}

export async function getObject(key: string) {
  assertSafeKey(key)
  if (r2Enabled()) {
    const result = await client().send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
    )
    if (!result.Body) throw new Error('Missing stored file')
    return Buffer.from(await result.Body.transformToByteArray())
  }
  return readFile(path.join(mediaRoot(), key))
}

export async function objectExists(key: string) {
  assertSafeKey(key)
  if (r2Enabled()) {
    try {
      await client().send(new HeadObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }))
      return true
    } catch (error) {
      const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
        ?.httpStatusCode
      const name = (error as { name?: string }).name
      if (status === 404 || name === 'NotFound' || name === 'NoSuchKey') return false
      throw error
    }
  }
  try {
    await access(path.join(mediaRoot(), key))
    return true
  } catch {
    return false
  }
}

export async function deleteObject(key: string) {
  assertSafeKey(key)
  if (r2Enabled()) {
    await client().send(new DeleteObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }))
    return
  }
  await rm(path.join(mediaRoot(), key), { force: true })
}

export async function signedDownloadUrl(key: string) {
  assertSafeKey(key)
  if (!r2Enabled()) return null
  const command = new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key })
  return getSignedUrl(client(), command, { expiresIn: 60 })
}

export async function signedUploadUrl(key: string, contentType: string, contentLength: number) {
  assertSafeKey(key)
  if (!r2Enabled()) return null
  const command = new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: contentLength,
    CacheControl: IMMUTABLE_MEDIA_CACHE,
  })
  return getSignedUrl(client(), command, { expiresIn: 600 })
}

export function variantKey(buffer: Buffer, extension: string) {
  const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 20)
  return `album-media/${hash}.${extension}`
}

export function originalKey(albumId: number, filename: string) {
  const id = randomBytes(16).toString('hex')
  const safe = filename.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'original'
  return `album-originals/${albumId}/${id}/${safe}`
}

export function contentTypeFor(extension: string) {
  if (extension === 'avif') return 'image/avif'
  if (extension === 'webp') return 'image/webp'
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg'
  return 'application/octet-stream'
}
