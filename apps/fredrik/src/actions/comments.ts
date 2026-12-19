'use server'

import { createComment, deleteCommentById } from '@/lib/comments/service'
import { clientKey } from '@/lib/comments/validate'
import config from '@payload-config'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

function fail(error: unknown) {
  return {
    ok: false as const,
    error: error instanceof Error ? error.message : 'Could not save the comment',
  }
}

export async function postTargetComment(formData: FormData) {
  try {
    const headerList = await headers()
    const payload = await getPayload({ config })
    const result = await createComment(payload, {
      name: formData.get('name'),
      message: formData.get('comment'),
      target: formData.get('target'),
      targetId: formData.get('target_id'),
      token: formData.get('cf-turnstile-response'),
      ip: clientKey(headerList),
    })
    return { ok: true as const, comment: result.comment }
  } catch (error) {
    return fail(error)
  }
}

export async function deleteTargetComment(formData: FormData) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    if (!user) throw new Error('Unauthorized')

    const commentId = Number(formData.get('comment_id'))
    if (!Number.isInteger(commentId) || commentId <= 0) throw new Error('Missing comment ID')

    const result = await deleteCommentById(payload, commentId)
    if (result.path) revalidatePath(result.path)
    return { ok: true as const, id: commentId }
  } catch (error) {
    return fail(error)
  }
}
