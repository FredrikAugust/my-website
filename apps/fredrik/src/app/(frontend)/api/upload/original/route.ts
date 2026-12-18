import config from '@payload-config'
import { bearerAuthorized } from '@/lib/albums/auth'
import { contentTypeFor, getObject, signedDownloadUrl } from '@/lib/albums/storage'
import { getPayload } from 'payload'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user && !bearerAuthorized(request.headers.get('authorization'))) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const id = new URL(request.url).searchParams.get('id')
  if (!id) return Response.json({ error: 'Photo is required' }, { status: 400 })

  const photo = await payload
    .findByID({
      collection: 'photos',
      id,
      depth: 0,
      overrideAccess: true,
      context: { includeOriginal: true },
    })
    .catch(() => null)
  if (!photo?.originalKey) return Response.json({ error: 'Original not found' }, { status: 404 })

  const signed = await signedDownloadUrl(photo.originalKey)
  if (signed) return Response.redirect(signed, 302)

  const bytes = await getObject(photo.originalKey)
  const extension = photo.originalKey.split('.').pop() || 'jpg'
  const filename = photo.originalFilename || `original.${extension}`
  return new Response(new Uint8Array(bytes), {
    headers: {
      'content-type': contentTypeFor(extension),
      'content-disposition': `attachment; filename="${filename.replace(/["\r\n]/g, '')}"`,
      'cache-control': 'private, no-store',
    },
  })
}
