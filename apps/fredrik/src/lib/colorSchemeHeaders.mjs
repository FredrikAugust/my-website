const COLOR_SCHEME_HINT = /sec-ch-prefers-color-scheme/i

/**
 * Payload's `withPayload` sends `Critical-CH: Sec-CH-Prefers-Color-Scheme` on
 * every route so the admin can render without a theme flash. On public pages
 * the theme is applied in the browser, and that critical hint makes Chromium
 * throw away the first response and request the document again.
 */
export function scopeColorSchemeHintToAdmin(config) {
  const originalHeaders = config.headers
  return {
    ...config,
    async headers() {
      const rules = (await originalHeaders?.()) ?? []
      return rules.flatMap((rule) => {
        const headers = rule.headers ?? []
        const hints = headers.filter((header) => COLOR_SCHEME_HINT.test(String(header.value ?? '')))
        if (rule.source !== '/:path*' || hints.length === 0) return [rule]
        const rest = headers.filter((header) => !hints.includes(header))
        const adminRules = [
          { source: '/admin', headers: hints },
          { source: '/admin/:path*', headers: hints },
        ]
        return rest.length > 0 ? [{ ...rule, headers: rest }, ...adminRules] : adminRules
      })
    },
  }
}
