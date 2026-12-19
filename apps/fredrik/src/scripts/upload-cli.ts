import { readdir, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { mapLimit } from '../lib/albums/pool'
import {
  addPhotoBuffer,
  discardDraft,
  openAlbum,
  payloadClient,
  publishAlbum,
} from '../lib/albums/service'
import { isImageFile } from '../lib/albums/shared'

type Args = {
  folder?: string
  album?: string
  title?: string
  description?: string
  place?: string
  year?: number
}

function parseArgs(argv: string[]): Args {
  const positional: string[] = []
  const args: Args = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--') continue
    if (arg === '--album') args.album = argv[++i]
    else if (arg === '--title') args.title = argv[++i]
    else if (arg === '--description') args.description = argv[++i]
    else if (arg === '--place') args.place = argv[++i]
    else if (arg === '--year') args.year = Number(argv[++i])
    else if (arg.startsWith('-')) continue
    else if (arg.includes('upload-cli')) continue
    else positional.push(arg)
  }
  args.folder = positional.find(
    (value) => value && !value.endsWith('.ts') && !value.endsWith('.js'),
  )
  return args
}

async function walk(dir: string, prefix = ''): Promise<{ rel: string; abs: string }[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const files: { rel: string; abs: string }[] = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const abs = path.join(dir, entry.name)
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) files.push(...(await walk(abs, rel)))
    else if (entry.isFile()) files.push({ rel, abs })
  }
  return files
}

async function revalidate(slug: string) {
  const token = process.env.FREDERIK_UPLOAD_TOKEN
  const server = process.env.SERVER_URL
  if (!token || !server) return
  const response = await fetch(new URL('/api/revalidate', server), {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ slug }),
  }).catch(() => null)
  if (!response?.ok) {
    console.log(
      'Album saved. Pages refresh when the site is running and FREDERIK_UPLOAD_TOKEN is set.',
    )
  }
}

const args = parseArgs(process.argv.slice(2))
if (!args.folder) {
  console.error(
    'Usage: pnpm upload -- ./AlbumFolder [--title "Title"] [--description "..."] [--place Place] [--year 2026]',
  )
  console.error('       pnpm upload -- ./more --album existing-slug')
  process.exit(1)
}

const folder = path.resolve(args.folder)
const files = await walk(folder)
const images = files.filter((file) => isImageFile(file.rel))
const skipped = files
  .filter((file) => !isImageFile(file.rel))
  .map((file) => path.basename(file.rel))
if (images.length === 0) {
  console.error('No photos found.')
  process.exit(1)
}

const payload = await payloadClient()
const album = await openAlbum(payload, {
  title: args.title || path.basename(folder),
  description: args.description,
  place: args.place,
  year: args.year,
  album: args.album,
})

const cores =
  typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length
const concurrency = cores >= 8 ? 3 : cores >= 4 ? 2 : 1

let stored = 0
await mapLimit(images, concurrency, async (image, index) => {
  const buffer = await readFile(image.abs)
  const result = await addPhotoBuffer(payload, {
    albumId: album.id,
    buffer,
    filename: image.rel,
    sort: index,
  })
  if (result.error) {
    console.log(`skipped ${result.name}: ${result.error}`)
    return
  }
  stored += 1
  console.log(
    `${result.name}: AVIF, WebP, JPEG at ${result.widths.join(' ')} · blur made · GPS removed · original kept`,
  )
})

if (stored === 0) {
  await discardDraft(payload, album.id)
  console.error('No photos were published.')
  process.exit(1)
}

const published = await publishAlbum(payload, album.id)
await revalidate(published.slug)
console.log(`Published ${published.title} (${published.photoCount} photos) at ${published.url}`)
if (skipped.length > 0) console.log(`Skipped ${skipped.join(', ')}`)
process.exit(0)
