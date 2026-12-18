'use client'

import { deleteComment } from '@/actions/guestbook'
import { formatMonthYear, isoDate } from '@/lib/format'
import type { GuestbookEntry } from '@/payload-types'
import { useEffect, useState } from 'react'

type Props = {
  entries: Array<Pick<GuestbookEntry, 'id' | 'name' | 'message' | 'createdAt'>>
}

export function GuestbookEntries({ entries }: Props) {
  const [canDelete, setCanDelete] = useState(false)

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

  return (
    <ul className="entries">
      {entries.map((entry) => (
        <li key={entry.id}>
          <p>
            <span className="who">{entry.name}</span>{' '}
            <time className="muted small num" dateTime={isoDate(entry.createdAt)}>
              {formatMonthYear(entry.createdAt)}
            </time>
            {canDelete && (
              <form action={deleteComment}>
                {' '}
                <input type="hidden" name="comment_id" value={entry.id} />
                <button className="text-btn" type="submit">
                  Delete
                </button>
              </form>
            )}
          </p>
          <p className="lede">{entry.message}</p>
        </li>
      ))}
    </ul>
  )
}
