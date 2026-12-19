import { requestAuthorized } from '@/lib/albums/auth'
import { parseAlbumSlug } from '@/lib/albums/order'
import { getAlbumPage } from '@/lib/albums/queries'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

export async function GET(request: Request) {
  if (!(await requestAuthorized(request))) return json({ error: 'Unauthorized' }, 401)

  const slug = parseAlbumSlug(new URL(request.url).searchParams.get('slug'))
  if (!slug) return json({ error: 'Album is required' }, 400)

  const page = await getAlbumPage(slug)
  if (!page) return json({ error: 'Album not found' }, 404)

  return json({
    id: page.album.id,
    slug: page.album.slug,
    title: page.album.title,
    photos: page.photos,
  })
}
