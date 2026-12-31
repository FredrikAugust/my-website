import { PrintsIndexView } from '@/components/site/PrintsIndexView'
import { getPrintDrops } from '@/lib/prints/queries'
import type { Metadata } from 'next'

export const revalidate = 86400

export const metadata: Metadata = {
  title: 'Prints',
}

export default async function PrintsIndexPage() {
  return <PrintsIndexView drops={await getPrintDrops()} />
}
