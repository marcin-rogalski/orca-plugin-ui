import '../src/ui.css'
import * as library from '../src/index.ts'
import { themes, type ThemeName } from '../themes/orca-themes.ts'

declare global {
  interface Window {
    ds: typeof library
    applyTheme(name: ThemeName): void
  }
}

window.ds = library
window.applyTheme = (name) => {
  const theme = themes.find((candidate) => candidate.name === name)!
  const root = document.documentElement
  root.className = theme.colourScheme
  for (const [variable, value] of Object.entries(theme.variables)) root.style.setProperty(variable, value)
}

window.applyTheme((new URLSearchParams(location.search).get('theme') as ThemeName | null) ?? 'dark')
