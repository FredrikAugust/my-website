import { PrintPhotoFallback, PrintPhotoView } from '@/components/site/PrintPhotoView'
import { getPrintDropPage, getPrintDrops, requirePrintsDraft } from '@/lib/prints/queries'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

export const revalidate = 86400
export const dynamicParams = false

type Props = { params: Promise<{ photo: string }> }

export function generateStaticParams() {
  return getPrintDrops().map((drop) => ({ photo: drop.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drop = getPrintDropPage((await params).photo)?.drop
  if (!drop) return { robots: { index: false, follow: false } }
  return {
    title: drop.title,
    description: drop.backstory,
    robots: { index: false, follow: false },
  }
}

export default async function PrintPhotoPage({ params }: Props) {
  requirePrintsDraft()
  const page = getPrintDropPage((await params).photo)
  if (!page) notFound()

  const drops = getPrintDrops()
  const previous = drops[page.index - 1]
  const next = drops[page.index + 1]

  return (
    <Suspense fallback={<PrintPhotoFallback drop={page.drop} previous={previous} next={next} />}>
      <PrintPhotoView drop={page.drop} previous={previous} next={next} />
    </Suspense>
  )
}
