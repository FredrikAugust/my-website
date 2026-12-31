'use client'

import type { SidebarGroup } from '@/lib/albums/queries'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

export function SiteHeader({ groups }: { groups: SidebarGroup[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [openYears, setOpenYears] = useState<number[]>(() => (groups[0] ? [groups[0].year] : []))

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape' || !open) return
      if (document.querySelector('dialog.lb[open]')) return
      setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const postsCurrent = pathname === '/posts' || pathname.startsWith('/blog/')
  const printsCurrent = pathname === '/prints' || pathname.startsWith('/prints/')

  return (
    <header className="site-header">
      <div className="bar">
        <Link className="name" href="/" aria-current={pathname === '/' ? 'page' : undefined}>
          Fredrik Madsen-Malmo
        </Link>
        <button
          className="toggle"
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Menu
        </button>
      </div>
      <nav className={open ? 'menu open' : 'menu'} aria-label="Albums">
        {groups.map((group) => (
          <div className="group" key={group.year}>
            <details
              open={openYears.includes(group.year)}
              onToggle={(event) => {
                const next = event.currentTarget.open
                setOpenYears((years) => {
                  const has = years.includes(group.year)
                  if (next && !has) return [...years, group.year]
                  if (!next && has) return years.filter((year) => year !== group.year)
                  return years
                })
              }}
            >
              <summary>{group.year}</summary>
              <ul>
                {group.albums.map((album) => {
                  const href = `/album/${album.slug}`
                  return (
                    <li key={album.slug}>
                      <Link
                        href={href}
                        prefetch={false}
                        aria-current={pathname === href ? 'page' : undefined}
                      >
                        {album.title}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </details>
          </div>
        ))}
        <div className="group abouts">
          <ul>
            <li>
              <Link href="/prints" aria-current={printsCurrent ? 'page' : undefined}>
                Prints
              </Link>
            </li>
            <li>
              <Link href="/posts" aria-current={postsCurrent ? 'page' : undefined}>
                Posts
              </Link>
            </li>
            <li>
              <Link href="/guestbook" aria-current={pathname === '/guestbook' ? 'page' : undefined}>
                Guestbook
              </Link>
            </li>
            <li>
              <Link href="/contact" aria-current={pathname === '/contact' ? 'page' : undefined}>
                Contact
              </Link>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  )
}
