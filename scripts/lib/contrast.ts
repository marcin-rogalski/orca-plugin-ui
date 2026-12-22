import { calculateContrastRatio, resolveToken, toHex, type Surface, type TokenSheet } from './css-colour.ts'
import type { OrcaTheme } from '../../themes/orca-themes.ts'

export type ContrastKind = 'text' | 'icon' | 'border' | 'surface'

export type ContrastPair = {
  name: string
  kind: ContrastKind
  foreground: string
  background: string
  surface?: Surface
}

export const minimumRatios: Record<ContrastKind, number> = {
  text: 4.5,
  icon: 3,
  // A calm border is a design decision; this floor only stops it from vanishing.
  border: 1.5,
  // A Section has a fill barely off the background and no border, so the fill alone is its boundary.
  surface: 1.05
}

const fg = '--ds-color-foreground'
const muted = '--ds-color-foreground-muted'
const danger = '--ds-color-danger'
const info = '--ds-color-info'
const dangerText = '--ds-color-danger-text'

export const contrastPairs: ContrastPair[] = [
  { name: 'body text on background', kind: 'text', foreground: fg, background: '--ds-color-background' },
  { name: 'body text on hovered row or button', kind: 'text', foreground: fg, background: '--ds-color-hover' },
  { name: 'body text on pressed button', kind: 'text', foreground: fg, background: '--ds-color-pressed' },
  { name: 'meta text on background', kind: 'text', foreground: muted, background: '--ds-color-background' },
  { name: 'meta text on hovered row', kind: 'text', foreground: muted, background: '--ds-color-hover' },
  { name: 'placeholder and hint on background', kind: 'text', foreground: muted, background: '--ds-color-background' },
  { name: 'danger text on background', kind: 'text', foreground: dangerText, background: '--ds-color-background' },
  { name: 'danger text on hovered row', kind: 'text', foreground: dangerText, background: '--ds-color-hover' },
  { name: 'primary button text on accent fill', kind: 'text', foreground: '--ds-color-selected-foreground', background: '--ds-color-selected' },
  { name: 'primary button text on hovered accent fill', kind: 'text', foreground: '--ds-color-selected-foreground', background: '--ds-color-selected-hover' },
  { name: 'primary button text on pressed accent fill', kind: 'text', foreground: '--ds-color-selected-foreground', background: '--ds-color-selected-pressed' },
  { name: 'body text in dialog, notice and tooltip', kind: 'text', foreground: fg, background: '--ds-color-raised', surface: 'raised' },
  { name: 'meta text in dialog and notice', kind: 'text', foreground: muted, background: '--ds-color-raised', surface: 'raised' },
  { name: 'danger text in dialog and notice', kind: 'text', foreground: dangerText, background: '--ds-color-raised', surface: 'raised' },
  { name: 'body text on hovered control in dialog', kind: 'text', foreground: fg, background: '--ds-color-hover', surface: 'raised' },
  { name: 'hint text on its fill', kind: 'text', foreground: muted, background: '--ds-color-muted' },
  { name: 'body text in a section', kind: 'text', foreground: fg, background: '--ds-color-section', surface: 'section' },
  { name: 'meta text in a section', kind: 'text', foreground: muted, background: '--ds-color-section', surface: 'section' },
  { name: 'body text on hovered row in a section', kind: 'text', foreground: fg, background: '--ds-color-hover', surface: 'section' },
  { name: 'meta text on hovered row in a section', kind: 'text', foreground: muted, background: '--ds-color-hover', surface: 'section' },
  { name: 'danger text on hovered row in a section', kind: 'text', foreground: dangerText, background: '--ds-color-hover', surface: 'section' },
  { name: 'meta text on the tab track', kind: 'text', foreground: muted, background: '--ds-color-track' },
  { name: 'selected tab text on its segment', kind: 'text', foreground: '--ds-color-selected-foreground', background: '--ds-color-tab-selected' },
  { name: 'selected tab text on its hovered segment', kind: 'text', foreground: '--ds-color-selected-foreground', background: '--ds-color-tab-selected-hover' },
  { name: 'meta text on a tab in dialog', kind: 'text', foreground: muted, background: '--ds-color-raised', surface: 'raised' },

  { name: 'icon on background', kind: 'icon', foreground: muted, background: '--ds-color-background' },
  { name: 'hint icon on its fill', kind: 'icon', foreground: muted, background: '--ds-color-muted' },
  { name: 'chevron and icon in a section', kind: 'icon', foreground: muted, background: '--ds-color-section', surface: 'section' },
  { name: 'focus ring in a section', kind: 'icon', foreground: '--ds-color-focus-ring', background: '--ds-color-section', surface: 'section' },
  { name: 'success icon on background', kind: 'icon', foreground: '--ds-color-success', background: '--ds-color-background' },
  { name: 'success icon in a section', kind: 'icon', foreground: '--ds-color-success', background: '--ds-color-section', surface: 'section' },
  { name: 'success icon on hovered row in a section', kind: 'icon', foreground: '--ds-color-success', background: '--ds-color-hover', surface: 'section' },
  { name: 'info icon on background', kind: 'icon', foreground: info, background: '--ds-color-background' },
  { name: 'info icon in a section', kind: 'icon', foreground: info, background: '--ds-color-section', surface: 'section' },
  { name: 'info icon on hovered row in a section', kind: 'icon', foreground: info, background: '--ds-color-hover', surface: 'section' },
  { name: 'danger icon in a section', kind: 'icon', foreground: danger, background: '--ds-color-section', surface: 'section' },
  { name: 'danger icon on hovered row in a section', kind: 'icon', foreground: danger, background: '--ds-color-hover', surface: 'section' },
  { name: 'icon in dialog and notice', kind: 'icon', foreground: muted, background: '--ds-color-raised', surface: 'raised' },
  { name: 'hovered icon on hovered button', kind: 'icon', foreground: fg, background: '--ds-color-hover' },
  { name: 'danger text on hovered button', kind: 'text', foreground: dangerText, background: '--ds-color-hover' },
  { name: 'danger text on hovered button in dialog', kind: 'text', foreground: dangerText, background: '--ds-color-hover', surface: 'raised' },
  { name: 'pressed toggle icon on accent fill', kind: 'icon', foreground: '--ds-color-selected-foreground', background: '--ds-color-selected' },
  { name: 'focus ring on background', kind: 'icon', foreground: '--ds-color-focus-ring', background: '--ds-color-background' },
  { name: 'focus ring on hovered row', kind: 'icon', foreground: '--ds-color-focus-ring', background: '--ds-color-hover' },
  { name: 'focus ring in dialog', kind: 'icon', foreground: '--ds-color-focus-ring', background: '--ds-color-raised', surface: 'raised' },

  { name: 'control border on background', kind: 'border', foreground: '--ds-color-control-border', background: '--ds-color-background' },
  { name: 'control border in a section', kind: 'border', foreground: '--ds-color-control-border', background: '--ds-color-section', surface: 'section' },
  { name: 'section fill on panel background', kind: 'surface', foreground: '--ds-color-section', background: '--ds-color-background' },
  { name: 'tab track on panel background', kind: 'surface', foreground: '--ds-color-track', background: '--ds-color-background' },
  { name: 'control border in dialog', kind: 'border', foreground: '--ds-color-control-border', background: '--ds-color-raised', surface: 'raised' }
]

export type ContrastResult = {
  theme: string
  pair: ContrastPair
  foregroundHex: string
  backgroundHex: string
  ratio: number
  minimum: number
  isPassing: boolean
}

export function checkContrast(sheet: TokenSheet, themes: OrcaTheme[]): ContrastResult[] {
  return themes.flatMap((theme) =>
    contrastPairs.map((pair) => {
      const surface = pair.surface ?? 'base'
      const background = resolveToken(sheet, theme.variables, pair.background, surface, theme.colourScheme)
      const foreground = resolveToken(sheet, theme.variables, pair.foreground, surface, theme.colourScheme)
      const ratio = calculateContrastRatio(foreground, background)
      const minimum = minimumRatios[pair.kind]
      return {
        theme: theme.name,
        pair,
        foregroundHex: toHex(foreground),
        backgroundHex: toHex(background),
        ratio,
        minimum,
        isPassing: ratio >= minimum
      }
    })
  )
}
