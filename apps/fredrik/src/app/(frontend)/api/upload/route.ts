import { requestAuthorized } from '@/lib/albums/auth'
import {
  addPhotoBuffer,
  addStoredOriginal,
  albumIdFrom,
  discardDraft,
  openAlbum,
  payloadClient,
  publishAlbum,
  signOriginal,
} from '@/lib/albums/service'
import { classifyFiles, fileName, type PhotoProgress } from '@/lib/albums/shared'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Upload failed'
}

async function readBody(request: Request) {
  const type = request.headers.get('content-type') || ''
  if (type.includes('application/json')) {
    const body = (await request.json()) as Record<string, unknown>
    return { body, form: null as FormData | null }
  }
  const form = await request.formData()
  const body: Record<string, unknown> = {}
  for (const [key, value] of form.entries()) {
    if (typeof value === 'string') body[key] = value
  }
  return { body, form }
}

async function filesFrom(form: FormData) {
  const files: { name: string; type: string; buffer: Buffer }[] = []
  for (const [field, value] of form.entries()) {
    if (typeof value === 'string' || (field !== 'file' && field !== 'files')) continue
    files.push({
      name: value.name || 'photo',
      type: value.type,
      buffer: Buffer.from(await value.arrayBuffer()),
    })
  }
  return files
}

async function complete(form: FormData) {
  const payload = await payloadClient()
  const files = await filesFrom(form)
  const classified = classifyFiles(
    files.map((file) => ({ name: file.name, type: file.type, relativePath: file.name })),
  )
  const album = await openAlbum(payload, {
    title: form.get('title') || classified.root,
    description: form.get('description'),
    place: form.get('place'),
    year: form.get('year'),
    album: form.get('album'),
  })
  const photos: PhotoProgress[] = []
  let sort = 0
  for (const file of files) {
    const result = await addPhotoBuffer(payload, {
      albumId: album.id,
      buffer: file.buffer,
      filename: file.name,
      contentType: file.type,
      sort: sort++,
    })
    if (result.error === 'Skipped') continue
    photos.push(result)
  }
  const stored = photos.filter((photo) => !photo.error)
  if (stored.length === 0) {
    await discardDraft(payload, album.id)
    return json({ error: 'No photos to publish', skipped: classified.skipped, photos }, 400)
  }
  const published = await publishAlbum(payload, album.id)
  return json({ album: published, photos, skipped: classified.skipped })
}

export async function POST(request: Request) {
  if (!(await requestAuthorized(request))) return json({ error: 'Unauthorized' }, 401)

  try {
    const { body, form } = await readBody(request)
    const phase = typeof body.phase === 'string' ? body.phase : form ? 'complete' : ''

    if (phase === 'complete' && form) return complete(form)

    const payload = await payloadClient()

    if (phase === 'start') {
      const album = await openAlbum(payload, body)
      return json({
        albumId: album.id,
        slug: album.slug,
        title: album.title,
        directUpload: album.directUpload,
      })
    }

    const albumId = albumIdFrom(body.albumId)
    if (albumId == null) return json({ error: 'Album is required' }, 400)

    if (phase === 'sign') {
      const signed = await signOriginal(payload, {
        albumId,
        filename: String(body.filename || ''),
        contentType: typeof body.contentType === 'string' ? body.contentType : undefined,
        contentLength: Number(body.contentLength),
      })
      return json(signed)
    }

    if (phase === 'process') {
      const photo = await addStoredOriginal(payload, {
        albumId,
        key: String(body.key || ''),
        filename: String(body.filename || fileName(String(body.key || ''))),
        sort: albumIdFrom(body.sort),
      })
      return json(photo, photo.error ? 422 : 200)
    }

    if (phase === 'file' && form) {
      const [file] = await filesFrom(form)
      if (!file) return json({ error: 'Choose a photo' }, 400)
      const photo = await addPhotoBuffer(payload, {
        albumId,
        buffer: file.buffer,
        filename: file.name,
        contentType: file.type,
        sort: albumIdFrom(body.sort),
      })
      return json(photo, photo.error && photo.error !== 'Skipped' ? 422 : 200)
    }

    if (phase === 'finish') {
      const album = await publishAlbum(payload, albumId)
      return json({ album })
    }

    if (phase === 'abort') {
      await discardDraft(payload, albumId)
      return json({ ok: true })
    }

    return json({ error: 'Unknown upload request' }, 400)
  } catch (error) {
    console.error(error)
    return json({ error: message(error) }, 400)
  }
}
