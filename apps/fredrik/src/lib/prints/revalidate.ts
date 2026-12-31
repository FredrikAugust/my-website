export async function revalidatePrints(slug?: string, previousSlug?: string) {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/prints')
    revalidatePath('/sitemap.xml')
    if (slug) revalidatePath(`/prints/${slug}`)
    if (previousSlug && previousSlug !== slug) revalidatePath(`/prints/${previousSlug}`)
  } catch {
    // Payload hooks can run outside a Next.js request, including the CLI.
  }
}
