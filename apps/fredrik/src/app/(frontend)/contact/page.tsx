import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <article className="prose">
      <h1 className="visually-hidden">Contact</h1>
      <p>If you want to talk about a photo, write to me.</p>
      <p>
        <a href="mailto:contact@fredrikmalmo.com">contact@fredrikmalmo.com</a>
      </p>
      <p>
        <a href="https://github.com/fredrikaugust/my-website">GitHub</a>
      </p>
    </article>
  )
}
