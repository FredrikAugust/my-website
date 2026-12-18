import config from '@payload-config'
import { getPayload } from 'payload'
import { bearerAuthorized } from './token'

export { bearerAuthorized }

export async function requestAuthorized(request: Request) {
  if (bearerAuthorized(request.headers.get('authorization'))) return true
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  return Boolean(user)
}
