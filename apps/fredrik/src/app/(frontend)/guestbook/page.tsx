import { GuestbookEntries } from '@/components/GuestbookEntries'
import { GuestbookForm } from '@/components/GuestbookForm'
import config from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Guestbook',
  description: 'Notes left by visitors.',
}

export default async function GuestbookPage() {
  const payload = await getPayload({ config })
  const entries = await payload.find({
    collection: 'guestbook-entry',
    sort: '-createdAt',
    limit: 200,
    pagination: false,
    select: { id: true, name: true, message: true, createdAt: true },
  })

  return (
    <article className="prose">
      <h1 className="visually-hidden">Guestbook</h1>
      <p>Leave a note.</p>
      {entries.docs.length === 0 ? (
        <p className="muted">No notes yet.</p>
      ) : (
        <GuestbookEntries entries={entries.docs} />
      )}
      <GuestbookForm turnstileSitekey={process.env.CF_TURNSTILE_SITEKEY ?? ''} />
    </article>
  )
}
