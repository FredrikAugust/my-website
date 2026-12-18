import { bearerAuthorized } from '@/lib/albums/auth'
import { revalidateAlbum } from '@/lib/albums/revalidate'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  if (!bearerAuthorized(request.headers.get('authorization'))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const body = (await request.json().catch(() => ({}))) as { slug?: unknown }
  const slug = typeof body.slug === 'string' ? body.slug : undefined
  await revalidateAlbum(slug)
  return Response.json({ ok: true })
}
