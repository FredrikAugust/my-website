import { loginAction } from '@/actions/login'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Login',
  robots: { index: false, follow: false },
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams

  return (
    <article className="prose">
      <h1 className="visually-hidden">Login</h1>
      <form action={loginAction}>
        {error && <p role="alert">{error}</p>}
        <label className="field">
          <span>Email</span>
          <input id="email" type="email" name="email" autoComplete="username" required />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            id="password"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <p>
          <button className="text-btn" type="submit">
            Sign in
          </button>
        </p>
      </form>
    </article>
  )
}
