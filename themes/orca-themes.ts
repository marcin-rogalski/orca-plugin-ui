export type ThemeName = 'dark' | 'light'

export type OrcaTheme = {
  name: ThemeName
  /** Class Orca puts on <html>. */
  colourScheme: 'dark' | 'light'
  variables: Record<string, string>
}

const sharedVariables = {
  '--orca-radius': '0.625rem',
  '--orca-font-sans': 'system-ui, -apple-system, "Segoe UI", sans-serif',
  '--orca-font-mono': 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
}

/** Orca's dark base with the owner's VS Code Dark+ overrides on top. */
export const darkTheme: OrcaTheme = {
  name: 'dark',
  colourScheme: 'dark',
  variables: {
    ...sharedVariables,
    '--orca-background': '#1e1e1e',
    '--orca-foreground': '#d4d4d4',
    '--orca-card': '#171717',
    '--orca-card-foreground': '#f0f0f0',
    '--orca-popover': '#252526',
    '--orca-popover-foreground': '#f0f0f0',
    '--orca-primary': '#e5e5e5',
    '--orca-primary-foreground': '#171717',
    '--orca-secondary': '#262626',
    '--orca-secondary-foreground': '#f0f0f0',
    '--orca-muted': '#262626',
    '--orca-muted-foreground': '#acacac',
    '--orca-accent': '#404040',
    '--orca-accent-foreground': '#f0f0f0',
    '--orca-destructive': '#ff6568',
    '--orca-destructive-foreground': '#450a0a',
    '--orca-border': '#303031',
    '--orca-input': '#ffffff26',
    '--orca-ring': '#737373'
  }
}

/** Orca's light base. */
export const lightTheme: OrcaTheme = {
  name: 'light',
  colourScheme: 'light',
  variables: {
    ...sharedVariables,
    '--orca-background': '#ffffff',
    '--orca-foreground': '#0a0a0a',
    '--orca-card': '#ffffff',
    '--orca-card-foreground': '#0a0a0a',
    '--orca-popover': '#ffffff',
    '--orca-popover-foreground': '#0a0a0a',
    '--orca-primary': '#171717',
    '--orca-primary-foreground': '#fafafa',
    '--orca-secondary': '#f5f5f5',
    '--orca-secondary-foreground': '#171717',
    '--orca-muted': '#f5f5f5',
    '--orca-muted-foreground': '#696969',
    '--orca-accent': '#f5f5f5',
    '--orca-accent-foreground': '#171717',
    '--orca-destructive': '#e40014',
    '--orca-destructive-foreground': '#ffffff',
    '--orca-border': '#e5e5e5',
    '--orca-input': '#e5e5e5',
    '--orca-ring': '#a1a1a1'
  }
}

export const themes: OrcaTheme[] = [darkTheme, lightTheme]
