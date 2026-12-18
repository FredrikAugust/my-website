const TOKEN_COOKIE = 'payload-token'

function hasSessionCookie(cookieHeader: string | null) {
  if (!cookieHeader) return false
  return cookieHeader.split(';').some((part) => {
    const [name, ...rest] = part.trim().split('=')
    return name === TOKEN_COOKIE && rest.join('=').length > 0
  })
}

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!hasSessionCookie(request.headers.get('cookie'))) {
    return Response.json({ authenticated: false }, { headers: { 'cache-control': 'no-store' } })
  }

  const [{ default: config }, { getPayload }] = await Promise.all([
    import('@payload-config'),
    import('payload'),
  ])
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })

  return Response.json(
    { authenticated: Boolean(user) },
    { headers: { 'cache-control': 'no-store' } },
  )
}
