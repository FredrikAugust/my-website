'use client'

import { useEffect, useState } from 'react'

export function AdminLink() {
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch('/auth-status', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : { authenticated: false }))
      .then((data: { authenticated?: boolean }) => {
        if (!cancelled) setSignedIn(Boolean(data.authenticated))
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!signedIn) return null
  return <a href="/admin">Admin</a>
}
