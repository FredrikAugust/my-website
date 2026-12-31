/**
 * One-off restore for album photos whose public variants were deleted while the
 * photo rows and originals remained.
 *
 * Default is a dry run. Pass --apply to write missing objects (and update photo
 * records only when regenerated hashes no longer match the stored keys).
 *
 *   pnpm --filter @personal/fredrik payload run src/scripts/restore-missing-variants.ts
 *   pnpm --filter @personal/fredrik payload run src/scripts/restore-missing-variants.ts -- --apply
 *
 * Never deletes storage objects or database rows.
 */
import { processImage } from '../lib/albums/process-image'
import { payloadClient } from '../lib/albums/service'
import { storedKeys } from '../lib/albums/references'
import {
  contentTypeFor,
  getObject,
  objectExists,
  publicUrl,
  putObject,
  r2Enabled,
  variantKey,
} from '../lib/albums/storage'
import type { PhotoVariants } from '../lib/albums/shared'

const DEFAULT_PHOTO_IDS = [55, 56, 58, 59, 60, 61, 62]
const EXPECTED_FILES: Record<number, string> = {
  55: 'DSCF6000.jpeg',
  56: 'DSCF5957.jpeg',
  58: 'DSCF5901.jpeg',
  59: 'DSCF5956.jpeg',
  60: 'DSCF5906.jpeg',
  61: 'DSCF6029.jpeg',
  62: 'DSCF5969.jpeg',
}

type VariantRef = { key: string; width: number; height: number; url: string }

function parseIds(argv: string[]) {
  const ids: number[] = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--photo') {
      const value = Number(argv[++i])
      if (Number.isInteger(value)) ids.push(value)
    }
  }
  return ids.length > 0 ? ids : DEFAULT_PHOTO_IDS
}

function variantEntries(variants: unknown): VariantRef[] {
  if (!variants || typeof variants !== 'object') return []
  const entries: VariantRef[] = []
  for (const list of Object.values(variants as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue
    for (const item of list) {
      if (!item || typeof item !== 'object') continue
      const record = item as { key?: unknown; width?: unknown; height?: unknown; url?: unknown }
      if (typeof record.key !== 'string') continue
      entries.push({
        key: record.key,
        width: typeof record.width === 'number' ? record.width : 0,
        height: typeof record.height === 'number' ? record.height : 0,
        url: typeof record.url === 'string' ? record.url : publicUrl(record.key),
      })
    }
  }
  return entries
}

function buildVariants(processed: Awaited<ReturnType<typeof processImage>>): {
  variants: PhotoVariants
  keys: string[]
  buffers: Map<string, { body: Buffer; contentType: string }>
} {
  const variants: PhotoVariants = { avif: [], webp: [], jpeg: [] }
  const buffers = new Map<string, { body: Buffer; contentType: string }>()
  for (const variant of processed.variants) {
    const extension = variant.format === 'jpeg' ? 'jpg' : variant.format
    const key = variantKey(variant.buffer, extension)
    variants[variant.format].push({
      width: variant.width,
      height: variant.height,
      url: publicUrl(key),
      key,
    })
    buffers.set(key, { body: variant.buffer, contentType: contentTypeFor(extension) })
  }
  return { variants, keys: storedKeys({ variants }), buffers }
}

function sameKeys(left: string[], right: string[]) {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((key, index) => key === b[index])
}

const apply = process.argv.includes('--apply')
const photoIds = parseIds(process.argv)

if (!r2Enabled()) {
  console.error('S3_BUCKET, S3_ENDPOINT, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY are required.')
  process.exit(1)
}

const payload = await payloadClient()
let blocked = false

console.log(apply ? 'APPLY restore' : 'DRY RUN restore (pass --apply to write)')
console.log(`Photos: ${photoIds.join(', ')}`)

for (const id of photoIds) {
  const photo = await payload
    .findByID({
      collection: 'photos',
      id,
      depth: 0,
      overrideAccess: true,
      context: { includeOriginal: true },
    })
    .catch(() => null)

  if (!photo) {
    console.log(`photo ${id}: MISSING from the database`)
    blocked = true
    continue
  }

  const albumId = typeof photo.album === 'object' && photo.album ? photo.album.id : photo.album
  const expected = EXPECTED_FILES[id]
  const filename = photo.originalFilename || ''
  const originalKey = photo.originalKey || ''
  const current = variantEntries(photo.variants)
  const currentKeys = current.map((item) => item.key)

  console.log(
    `photo ${id}: album=${albumId} file=${filename || '(none)'} originalKey=${originalKey || '(none)'} variants=${current.length}`,
  )

  if (expected && filename && filename !== expected) {
    console.log(`  WARNING filename ${filename} does not match expected ${expected}`)
  }
  if (!originalKey) {
    console.log('  original: MISSING originalKey on the photo record')
    blocked = true
    continue
  }

  const originalPresent = await objectExists(originalKey)
  console.log(`  original ${originalKey}: ${originalPresent ? 'exists' : 'MISSING'}`)
  if (!originalPresent) {
    blocked = true
    continue
  }

  const missing: string[] = []
  const present: string[] = []
  for (const key of currentKeys) {
    if (await objectExists(key)) present.push(key)
    else missing.push(key)
  }
  console.log(`  variants present=${present.length} missing=${missing.length}`)
  for (const key of missing) console.log(`    missing ${key}`)

  if (missing.length === 0) {
    console.log('  skip: every referenced variant already exists')
    continue
  }

  const original = await getObject(originalKey)
  const processed = await processImage(original)
  const regenerated = buildVariants(processed)
  const hashesMatch = sameKeys(currentKeys, regenerated.keys)
  console.log(
    `  regenerated ${regenerated.keys.length} variants; hashes ${hashesMatch ? 'match existing keys' : 'DIFFER from existing keys'}`,
  )

  if (!apply) {
    if (!hashesMatch) {
      console.log('  dry run: would upload regenerated objects and update the photo record keys')
    } else {
      console.log(`  dry run: would upload ${missing.length} missing objects at the existing keys`)
    }
    continue
  }

  if (hashesMatch) {
    for (const key of missing) {
      const file = regenerated.buffers.get(key)
      if (!file) {
        console.log(`  ERROR regenerated output has no buffer for ${key}`)
        blocked = true
        continue
      }
      await putObject(key, file.body, file.contentType)
      console.log(`  restored ${key}`)
    }
  } else {
    for (const [key, file] of regenerated.buffers) {
      if (await objectExists(key)) {
        console.log(`  already present ${key}`)
        continue
      }
      await putObject(key, file.body, file.contentType)
      console.log(`  uploaded ${key}`)
    }
    await payload.update({
      collection: 'photos',
      id,
      data: { variants: regenerated.variants },
      overrideAccess: true,
    })
    console.log('  updated photo record to the regenerated variant keys')
  }

  const verifyKeys = hashesMatch ? currentKeys : regenerated.keys
  const stillMissing: string[] = []
  for (const key of verifyKeys) {
    if (!(await objectExists(key))) stillMissing.push(key)
  }
  if (stillMissing.length > 0) {
    console.log(`  ERROR still missing after restore: ${stillMissing.join(', ')}`)
    blocked = true
  } else {
    console.log('  restore complete')
  }
}

await payload.destroy()
if (blocked) {
  console.error('Restore stopped with missing originals, records, or objects.')
  process.exit(1)
}
process.exit(0)
