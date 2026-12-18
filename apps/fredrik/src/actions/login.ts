'use server'

import { safeNextPath } from '@/lib/albums/shared'
import config from '@payload-config'
import { login, logout } from '@payloadcms/next/auth'
import { redirect } from 'next/navigation'

export async function loginAction(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const next = safeNextPath(formData.get('next'))
  const failure = next === '/' ? '/login' : next

  if (!email || !password) {
    redirect(`${failure}?error=${encodeURIComponent('Email and password required')}`)
  }

  try {
    await login({ collection: 'users', config, email, password })
  } catch {
    redirect(`${failure}?error=${encodeURIComponent('Invalid email or password')}`)
  }

  redirect(next)
}

export async function logoutAction(formData?: FormData) {
  await logout({ config })
  redirect(formData ? safeNextPath(formData.get('next')) : '/')
}
