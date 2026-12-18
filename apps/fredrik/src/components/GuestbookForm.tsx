'use client'

import { postComment } from '@/actions/guestbook'
import { Turnstile } from '@marsidev/react-turnstile'
import { useState } from 'react'

export function GuestbookForm({ turnstileSitekey }: { turnstileSitekey: string }) {
  const [ready, setReady] = useState(!turnstileSitekey)

  return (
    <form action={postComment} className="stack">
      <label className="field">
        <span>Name</span>
        <input name="name" autoComplete="given-name" required minLength={1} maxLength={100} />
      </label>
      <label className="field">
        <span>Message</span>
        <textarea name="comment" required minLength={1} maxLength={1000} rows={4} />
      </label>
      {turnstileSitekey && (
        <Turnstile siteKey={turnstileSitekey} onSuccess={() => setReady(true)} />
      )}
      <p>
        <button className="text-btn" type="submit" disabled={!ready}>
          Post note
        </button>
      </p>
    </form>
  )
}
