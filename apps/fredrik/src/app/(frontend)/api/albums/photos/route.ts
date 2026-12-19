import { requestAuthorized } from '@/lib/albums/auth'
import { OrderError, parseAlbumSlug } from '@/lib/albums/order'
import { getAlbumPhotosForEdit } from '@/lib/albums/reorder'
import { payloadClient } from '@/lib/albums/service'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

export async function GET(request: Request) {
  if (!(await requestAuthorized(request))) return json({ error: 'Unauthorized' }, 401)

  const slug = parseAlbumSlug(new URL(request.url).searchParams.get('slug'))
  if (!slug) return json({ error: 'Album is required' }, 400)

  try {
    const payload = await payloadClient()
    const album = await getAlbumPhotosForEdit(payload, slug)
    return json(album)
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, error.status)
    console.error(error)
    return json({ error: 'Could not load photos' }, 400)
  }
}
