'use client'

import { postComment } from '@/actions/guestbook'
import Link from 'next/link'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'

const Turnstile = lazy(() =>
  import('@marsidev/react-turnstile').then((mod) => ({ default: mod.Turnstile })),
)

export function HomeGuestbook({ turnstileSitekey }: { turnstileSitekey: string }) {
  const rootRef = useRef<HTMLElement>(null)
  const [near, setNear] = useState(!turnstileSitekey)
  const [ready, setReady] = useState(!turnstileSitekey)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const node = rootRef.current
    if (!node || !turnstileSitekey) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNear(true)
      },
      { rootMargin: '240px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [turnstileSitekey])

  return (
    <section className="home-guestbook" ref={rootRef}>
      <h2 className="year">Guestbook</h2>
      {sent ? (
        <p>Thank you. Your note is in the guestbook.</p>
      ) : (
        <form
          className="stack"
          action={async (formData) => {
            setError('')
            try {
              await postComment(formData)
              setSent(true)
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : 'Could not post the note')
            }
          }}
        >
          <input type="hidden" name="next" value="/" />
          <label className="field">
            <span>Name</span>
            <input name="name" autoComplete="given-name" required minLength={1} maxLength={100} />
          </label>
          <label className="field">
            <span>Message</span>
            <textarea name="comment" required minLength={1} maxLength={1000} rows={3} />
          </label>
          {turnstileSitekey && near && (
            <Suspense fallback={<p className="muted small">Loading check…</p>}>
              <Turnstile siteKey={turnstileSitekey} onSuccess={() => setReady(true)} />
            </Suspense>
          )}
          {error && (
            <p className="small" role="alert">
              {error}
            </p>
          )}
          <p>
            <button className="text-btn" type="submit" disabled={!ready}>
              Post note
            </button>
          </p>
        </form>
      )}
      <p className="home-guestbook-more">
        <Link href="/guestbook">Read the guestbook</Link>
      </p>
    </section>
  )
}
