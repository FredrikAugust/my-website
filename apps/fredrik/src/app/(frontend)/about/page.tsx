import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'About' }

export default function AboutPage() {
  return (
    <article className="prose">
      <h1 className="visually-hidden">About</h1>
      <p>I like a bit of everything: some travel, some street, some architecture.</p>
      <p>I live in Paris. Before that, Odense.</p>
      <p>Most of these were taken with a Fujifilm X-T5. Before that, a Sony a6000.</p>
    </article>
  )
}
