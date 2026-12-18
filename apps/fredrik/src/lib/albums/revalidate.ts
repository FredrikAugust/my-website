export async function revalidateAlbum(slug?: string) {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/posts')
    revalidatePath('/sitemap.xml')
    if (slug) revalidatePath(`/album/${slug}`)
  } catch {
    // The CLI runs outside a Next.js request and revalidates over HTTP instead.
  }
}
