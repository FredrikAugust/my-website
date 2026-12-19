'use client'

import { deleteTargetComment, postTargetComment } from '@/actions/comments'
import type { PublicComment } from '@/lib/comments/service'
import { formatMonthYear, isoDate } from '@/lib/format'
import { Turnstile } from '@marsidev/react-turnstile'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

type Props = {
  comments: PublicComment[]
  target: 'photo' | 'post'
  targetId: number
  turnstileSitekey: string
  heading?: string
  onChange?: (comments: PublicComment[]) => void
}

export function CommentThread({
  comments,
  target,
  targetId,
  turnstileSitekey,
  heading = 'Comments',
  onChange,
}: Props) {
  const router = useRouter()
  const [items, setItems] = useState(comments)
  const [canDelete, setCanDelete] = useState(false)
  const [ready, setReady] = useState(!turnstileSitekey)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/auth-status', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : { authenticated: false }))
      .then((data: { authenticated?: boolean }) => {
        if (!cancelled) setCanDelete(Boolean(data.authenticated))
      })
      .catch(() => {
        if (!cancelled) setCanDelete(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function update(next: PublicComment[]) {
    setItems(next)
    onChange?.(next)
  }

  return (
    <section className="comments">
      <h2 className="comments-title">{heading}</h2>
      {items.length === 0 ? (
        <p className="muted small">No comments yet.</p>
      ) : (
        <ul className="entries">
          {items.map((comment) => (
            <li key={comment.id}>
              <p>
                <span className="who">{comment.name}</span>{' '}
                <time className="muted small num" dateTime={isoDate(comment.createdAt)}>
                  {formatMonthYear(comment.createdAt)}
                </time>
                {canDelete && (
                  <form
                    action={async (formData) => {
                      const result = await deleteTargetComment(formData)
                      if (!result.ok) {
                        setError(result.error)
                        return
                      }
                      update(items.filter((item) => item.id !== comment.id))
                      router.refresh()
                    }}
                  >
                    {' '}
                    <input type="hidden" name="comment_id" value={comment.id} />
                    <button className="text-btn" type="submit">
                      Delete
                    </button>
                  </form>
                )}
              </p>
              <p className="lede">{comment.message}</p>
            </li>
          ))}
        </ul>
      )}
      <form
        className="stack comments-form"
        action={async (formData) => {
          setPending(true)
          setError('')
          try {
            const result = await postTargetComment(formData)
            if (!result.ok) {
              setError(result.error)
              return
            }
            update([...items, result.comment])
            router.refresh()
          } catch (caught) {
            setError(caught instanceof Error ? caught.message : 'Could not post the comment')
          } finally {
            setPending(false)
          }
        }}
      >
        <input type="hidden" name="target" value={target} />
        <input type="hidden" name="target_id" value={targetId} />
        <label className="field">
          <span>Name</span>
          <input name="name" autoComplete="given-name" required minLength={1} maxLength={80} />
        </label>
        <label className="field">
          <span>Comment</span>
          <textarea name="comment" required minLength={1} maxLength={500} rows={3} />
        </label>
        {turnstileSitekey && (
          <Turnstile siteKey={turnstileSitekey} onSuccess={() => setReady(true)} />
        )}
        {error && (
          <p className="small" role="alert">
            {error}
          </p>
        )}
        <p>
          <button className="text-btn" type="submit" disabled={!ready || pending}>
            {pending ? 'Posting…' : 'Post comment'}
          </button>
        </p>
      </form>
    </section>
  )
}
