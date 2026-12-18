import { loginAction } from '@/actions/login'
import { UploadTool } from '@/components/site/UploadTool'
import { listAlbumOptions } from '@/lib/albums/queries'
import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { getPayload } from 'payload'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Upload',
  robots: { index: false, follow: false },
}

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  if (!user) {
    return (
      <section>
        <div className="prose">
          <h1>Upload</h1>
          <p>This page is private.</p>
          <form action={loginAction}>
            <input type="hidden" name="next" value="/upload" />
            {error && <p role="alert">{error}</p>}
            <label className="field">
              <span>Email</span>
              <input type="email" name="email" autoComplete="username" required />
            </label>
            <label className="field">
              <span>Password</span>
              <input type="password" name="password" autoComplete="current-password" required />
            </label>
            <p>
              <button className="text-btn" type="submit">
                Sign in
              </button>
            </p>
          </form>
        </div>
      </section>
    )
  }

  const albums = await listAlbumOptions()
  return <UploadTool albums={albums} />
}
