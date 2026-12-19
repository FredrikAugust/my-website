export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) return []
  const results: R[] = []
  let next = 0
  const workers = Math.max(1, Math.min(Math.floor(limit) || 1, items.length))

  async function worker() {
    while (next < items.length) {
      const index = next++
      results[index] = await fn(items[index] as T, index)
    }
  }

  await Promise.all(Array.from({ length: workers }, () => worker()))
  return results
}
