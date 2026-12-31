import { PrintPhotoView } from '@/components/site/PrintPhotoView'
import { getPrintDropPage, getPrintDrops } from '@/lib/prints/queries'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const revalidate = 86400

type Props = { params: Promise<{ photo: string }> }

export async function generateStaticParams() {
  const drops = await getPrintDrops()
  return drops.map((drop) => ({ photo: drop.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drop = (await getPrintDropPage((await params).photo))?.drop
  if (!drop) return {}
  return {
    title: drop.title,
    description: drop.backstory || undefined,
  }
}

export default async function PrintPhotoPage({ params }: Props) {
  const page = await getPrintDropPage((await params).photo)
  if (!page) notFound()

  return (
    <PrintPhotoView
      drop={page.drop}
      previous={page.drops[page.index - 1]}
      next={page.drops[page.index + 1]}
    />
  )
}
