'use client'

import { useEffect, useState } from 'react'

const themes = ['light', 'dark', 'system'] as const
type Theme = (typeof themes)[number]

function applyTheme(theme: Theme) {
  if (theme === 'system') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', theme)
}

export function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>('system')

  useEffect(() => {
    const stored = localStorage.getItem('theme')
    const next = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
    applyTheme(next)
    setTheme(next)
  }, [])

  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      {themes.map((item) => (
        <button
          key={item}
          type="button"
          data-theme={item}
          aria-pressed={theme === item}
          onClick={() => {
            localStorage.setItem('theme', item)
            applyTheme(item)
            setTheme(item)
          }}
        >
          {item[0].toUpperCase() + item.slice(1)}
        </button>
      ))}
    </div>
  )
}
