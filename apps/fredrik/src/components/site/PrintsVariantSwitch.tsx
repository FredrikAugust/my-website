'use client'

import Link from 'next/link'

export function PrintsVariantSwitch({
  path,
  variant,
  options,
}: {
  path: string
  variant: string
  options: readonly string[]
}) {
  return (
    <p className="muted small prints-draft prints-switch">
      {path !== '/prints' && (
        <>
          <Link href="/prints">Prints</Link>
          <span aria-hidden="true">·</span>
        </>
      )}
      <span>Draft</span>
      {options.map((option) => (
        <Link
          key={option}
          href={`${path}?v=${option}`}
          aria-current={variant === option ? 'true' : undefined}
        >
          {option.toUpperCase()}
        </Link>
      ))}
    </p>
  )
}
