import { requestAuthorized } from '@/lib/albums/auth'
import { OrderError, parseAlbumSlug } from '@/lib/albums/order'
import { reorderAlbumPhotos } from '@/lib/albums/reorder'
import { payloadClient } from '@/lib/albums/service'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!(await requestAuthorized(request))) return json({ error: 'Unauthorized' }, 401)

  try {
    const body = (await request.json().catch(() => ({}))) as {
      slug?: unknown
      photoIds?: unknown
    }
    const slug = parseAlbumSlug(body.slug)
    if (!slug) return json({ error: 'Album is required' }, 400)

    const payload = await payloadClient()
    const result = await reorderAlbumPhotos(payload, { slug, photoIds: body.photoIds })
    return json(result)
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status)
    console.error(error)
    return json({ error: 'Could not save the order' }, 400)
  }
}
