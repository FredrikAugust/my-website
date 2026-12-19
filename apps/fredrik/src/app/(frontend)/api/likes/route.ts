import { clientKey } from '@/lib/comments/validate'
import { getLikeState, toggleLike } from '@/lib/likes/service'
import { newVisitorId, VISITOR_COOKIE } from '@/lib/likes/validate'
import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload } from 'payload'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

async function visitorId() {
  const jar = await cookies()
  const existing = jar.get(VISITOR_COOKIE)?.value
  if (existing) return { id: existing, fresh: false }
  return { id: newVisitorId(), fresh: true }
}

function withVisitor(response: Response, id: string, fresh: boolean) {
  if (!fresh) return response
  response.headers.append(
    'set-cookie',
    `${VISITOR_COOKIE}=${id}; Path=/; Max-Age=31536000; SameSite=Lax; HttpOnly`,
  )
  return response
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const visitor = await visitorId()
    const payload = await getPayload({ config })
    const state = await getLikeState(payload, {
      target: url.searchParams.get('target'),
      targetId: url.searchParams.get('id'),
      visitorId: visitor.id,
      ip: clientKey(await headers()),
    })
    return withVisitor(json(state), visitor.id, visitor.fresh)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not load likes'
    return json({ error: message }, 400)
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>
    const visitor = await visitorId()
    const payload = await getPayload({ config })
    const state = await toggleLike(payload, {
      target: body.target,
      targetId: body.id,
      visitorId: visitor.id,
      ip: clientKey(await headers()),
    })
    return withVisitor(json(state), visitor.id, visitor.fresh)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not save the like'
    return json({ error: message }, 400)
  }
}
