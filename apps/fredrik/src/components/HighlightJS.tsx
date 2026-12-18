import { codeToHtml } from 'shiki'

export async function CodeBlock({ code, language }: { code: string; language?: string }) {
  const themes = { light: 'github-light', dark: 'github-dark' } as const
  let html: string
  try {
    html = await codeToHtml(code, { lang: language || 'text', themes, defaultColor: false })
  } catch {
    html = await codeToHtml(code, { lang: 'text', themes, defaultColor: false })
  }

  return <div className="code-block" dangerouslySetInnerHTML={{ __html: html }} />
}
