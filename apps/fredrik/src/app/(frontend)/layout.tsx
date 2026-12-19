import { AdminLink } from '@/components/site/AdminLink'
import { SiteHeader } from '@/components/site/SiteHeader'
import { ThemeSwitch } from '@/components/site/ThemeSwitch'
import { getSidebarGroups } from '@/lib/albums/queries'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import './globals.css'

const inter = localFont({
  src: [
    { path: '../../../public/fonts/inter-400.woff2', weight: '400', style: 'normal' },
    { path: '../../../public/fonts/inter-600.woff2', weight: '600', style: 'normal' },
  ],
  display: 'swap',
  adjustFontFallback: 'Arial',
  fallback: ['system-ui', 'sans-serif'],
  variable: '--font-inter',
})

export const revalidate = 86400

export const metadata: Metadata = {
  title: { default: 'Fredrik Madsen-Malmo', template: '%s · Fredrik Madsen-Malmo' },
  description: 'Photos and notes by Fredrik Madsen-Malmo.',
  authors: [{ name: 'Fredrik August Madsen-Malmo' }],
  openGraph: {
    type: 'website',
    siteName: 'Fredrik Madsen-Malmo',
    title: 'Fredrik Madsen-Malmo',
    description: 'Photos and notes by Fredrik Madsen-Malmo.',
  },
  twitter: {
    card: 'summary',
    title: 'Fredrik Madsen-Malmo',
    description: 'Photos and notes by Fredrik Madsen-Malmo.',
  },
  icons: {
    apple: '/apple-touch-icon.png',
    icon: [
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#161616' },
  ],
}

const themeBoot = `(function(){try{document.documentElement.classList.add('js');var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const groups = await getSidebarGroups()

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.variable}>
        <Script id="theme-boot" strategy="beforeInteractive">
          {themeBoot}
        </Script>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="page">
          <SiteHeader groups={groups} />
          <div className="content">
            <main id="main" tabIndex={-1}>
              {children}
            </main>
            <footer className="site-footer">
              <p>© Fredrik Madsen-Malmo</p>
              <div className="footer-end">
                <p className="footer-links">
                  <a href="/guestbook">Guestbook</a>
                  <a href="/feed.xml">RSS</a>
                  <AdminLink />
                </p>
                <ThemeSwitch />
              </div>
            </footer>
          </div>
        </div>
        <Analytics />
      </body>
    </html>
  )
}
