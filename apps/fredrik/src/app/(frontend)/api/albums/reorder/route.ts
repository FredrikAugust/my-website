import { requestAuthorized } from '@/lib/albums/auth'
import { albumIdFrom, payloadClient, reorderPhotos } from '@/lib/albums/service'
import { parseReorderIds } from '@/lib/comments/validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

export async function POST(request: Request) {
  if (!(await requestAuthorized(request))) return json({ error: 'Unauthorized' }, 401)

  try {
    const body = (await request.json()) as Record<string, unknown>
    const photoIds = parseReorderIds(body.photoIds)
    const albumId = albumIdFrom(body.albumId)
    const slug = typeof body.slug === 'string' ? body.slug.trim() : undefined
    if (albumId == null && !slug) return json({ error: 'Album is required' }, 400)

    const payload = await payloadClient()
    const result = await reorderPhotos(payload, { albumId, slug, photoIds })
    return json(result)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not reorder photos'
    return json({ error: message }, 400)
  }
}
