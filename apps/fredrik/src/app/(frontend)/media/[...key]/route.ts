import { contentTypeFor, getObject, r2Enabled } from '@/lib/albums/storage'
import { IMMUTABLE_MEDIA_CACHE } from '@/lib/r2Cache'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ key: string[] }> }) {
  if (r2Enabled()) return new Response(null, { status: 404 })
  const key = (await context.params).key.map(decodeURIComponent).join('/')
  if (!key.startsWith('album-media/') || key.includes('..'))
    return new Response(null, { status: 404 })
  try {
    const bytes = await getObject(key)
    const extension = key.split('.').pop() || ''
    return new Response(new Uint8Array(bytes), {
      headers: {
        'content-type': contentTypeFor(extension),
        'cache-control': IMMUTABLE_MEDIA_CACHE,
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
