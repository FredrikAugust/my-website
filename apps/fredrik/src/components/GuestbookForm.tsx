'use client'

import { postComment } from '@/actions/guestbook'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

const Turnstile = dynamic(() => import('@marsidev/react-turnstile').then((mod) => mod.Turnstile), {
  ssr: false,
})

export function GuestbookForm({ turnstileSitekey }: { turnstileSitekey: string }) {
  const [ready, setReady] = useState(!turnstileSitekey)
  const [visible, setVisible] = useState(false)
  const slot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = slot.current
    if (!node || !turnstileSitekey) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        setVisible(true)
        observer.disconnect()
      },
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [turnstileSitekey])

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
        <div className="turnstile-slot" ref={slot}>
          {visible && <Turnstile siteKey={turnstileSitekey} onSuccess={() => setReady(true)} />}
        </div>
      )}
      <p>
        <button className="text-btn" type="submit" disabled={!ready}>
          Post note
        </button>
      </p>
    </form>
  )
}
